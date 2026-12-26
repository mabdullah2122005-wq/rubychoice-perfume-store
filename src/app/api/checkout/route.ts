import { NextRequest, NextResponse, after } from "next/server";
import Stripe from "stripe";
import { db } from "@/lib/db";
import { dispatchOrderEmails } from "@/lib/email";
import { getCurrentUser } from "@/lib/auth";
import { site, shippingCentsFor, bankEnabled } from "@/lib/site";
import { payfastConfigured, createPayfastRedirect } from "@/lib/payfast";
import { checkoutSchema } from "@/lib/validation";
import { csrfGuard, getClientIp, jsonError, readJson, zodErrorResponse } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { redeemCoupon, CouponExhaustedError } from "@/lib/coupons";
import { priceDiscounts } from "@/lib/pricing";
import { getStoreSettings, storefrontClosed } from "@/lib/settings";
import { isValidVariant, isVariantSoldOut, imageFor, variantLabel } from "@/lib/catalog";
import { availableFor, takeStock, OutOfStockError, type StockLine } from "@/lib/inventory";
import { skuFor } from "@/lib/sku";
import { requestOrderConfirmation } from "@/lib/whatsapp";

class UnavailableLineError extends Error {}

export async function POST(request: NextRequest) {
  try {
    const csrf = csrfGuard(request);
    if (csrf) return csrf;

    if (!rateLimit(`checkout:${getClientIp(request)}`, 10, 60 * 60 * 1000)) {
      return jsonError("Too many checkout attempts — try again later.", 429);
    }

    const body = await readJson(request);
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) return zodErrorResponse(parsed.error);
    const { items, customer, paymentMethod } = parsed.data;

    // While the store shows a cover page, only admins may place (test) orders.
    const user = await getCurrentUser();
    const settings = await getStoreSettings();
    if (storefrontClosed(settings) && user?.role !== "ADMIN") {
      return jsonError("The store isn't taking orders right now — please check back soon.", 503);
    }

    // Merge duplicate lines (same product + size + colour), cap quantity per line.
    const lineMap = new Map<string, { id: string; size: string; color: string; quantity: number }>();
    for (const item of items) {
      const key = `${item.id}:${item.size}:${item.color}`;
      const prev = lineMap.get(key);
      lineMap.set(key, {
        id: item.id,
        size: item.size,
        color: item.color,
        quantity: Math.min(10, (prev?.quantity ?? 0) + item.quantity),
      });
    }
    const lines = [...lineMap.values()];

    // Prices ALWAYS come from the database — the client only sends ids/variants.
    const productIds = [...new Set(lines.map((l) => l.id))];
    const products = await db.product.findMany({
      where: { id: { in: productIds }, published: true },
    });
    const productById = new Map(products.map((p) => [p.id, p]));
    if (products.length !== productIds.length) {
      return jsonError("Some items are no longer available. Please refresh your cart.", 409);
    }

    // Check each line's size/colour against the product's real options and
    // price it from the DB; total stock per product.
    const perProductQty = new Map<string, number>();
    const priced = lines.map((line) => {
      const product = productById.get(line.id)!;
      if (!isValidVariant(product, line.size, line.color)) throw new UnavailableLineError();
      perProductQty.set(line.id, (perProductQty.get(line.id) ?? 0) + line.quantity);
      const variant = variantLabel(line.color, line.size);
      // Staff marked this size/colour sold out after it went into the bag.
      if (isVariantSoldOut(product, line.size, line.color)) {
        throw new UnavailableLineError(variant ? `${product.name} (${variant})` : product.name);
      }
      return {
        product,
        size: line.size,
        color: line.color,
        label: variant ? `${product.name} (${variant})` : product.name,
        image: imageFor(product, line.color),
        quantity: line.quantity,
        unitPrice: product.priceCents,
      };
    });

    // Stock per size/colour (or one total for products without it).
    const available = await availableFor(
      db,
      priced.map((l) => ({ productId: l.product.id, size: l.size, color: l.color }))
    );
    for (const [i, l] of priced.entries()) {
      const left = available[i];
      if (left !== null && left < l.quantity) {
        return jsonError(
          left <= 0
            ? `${l.label} is sold out. Please remove it from your bag or choose another size.`
            : `Only ${left} of ${l.label} left. Please adjust your bag.`,
          409
        );
      }
    }
    for (const [productId, qty] of perProductQty) {
      const product = productById.get(productId)!;
      if (product.stock < qty) {
        return jsonError(
          `Only ${product.stock} of ${product.name} left. Please adjust your cart.`,
          409
        );
      }
    }
    const stockLines: StockLine[] = priced.map((l) => ({
      productId: l.product.id,
      size: l.size,
      color: l.color,
      quantity: l.quantity,
      label: l.label,
    }));

    const subtotalCents = priced.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);
    // Prepaid methods ship free; COD is judged on the pre-discount subtotal
    // so applying a code never *adds* a fee the cart already promised away.
    const shippingCents = shippingCentsFor(paymentMethod, subtotalCents);

    // Best automatic discount + optional code (whichever saves more when they
    // don't combine). A code that's beaten by the automatic discount is simply
    // dropped; an invalid code stops checkout so the shopper can fix it.
    const quantity = lines.reduce((sum, l) => sum + l.quantity, 0);
    const discounts = await priceDiscounts({ subtotalCents, quantity, couponCode: parsed.data.couponCode || null });
    if (parsed.data.couponCode && !discounts.coupon && !discounts.couponBeaten) {
      return jsonError(discounts.couponError ?? "That discount code is not valid.", 409);
    }
    const coupon = discounts.coupon;
    const discountCents = discounts.discountCents;
    const totalCents = subtotalCents - discountCents + shippingCents;

    const attribution = parsed.data.attribution ?? {};
    const note = customer.note?.trim() ?? "";
    // Stock codes of the pieces bought, kept on the order lines.
    const skus = await skuFor(
      db,
      priced.map((l) => ({ productId: l.product.id, size: l.size, color: l.color }))
    );

    const orderData = {
      paymentMethod,
      email: customer.email,
      phone: customer.phone,
      totalCents,
      shippingCents,
      discountCents,
      couponCode: coupon?.code ?? null,
      autoDiscountName: discounts.auto?.rule.name ?? null,
      autoDiscountCents: discounts.auto?.cents ?? 0,
      customerNote: note,
      // Card/PayFast orders take their stock once paid (webhook / return route).
      stockHeld: false,
      utmSource: attribution.source || null,
      utmMedium: attribution.medium || null,
      utmCampaign: attribution.campaign || null,
      utmContent: attribution.content || null,
      referrer: attribution.referrer || null,
      landingPage: attribution.landing || null,
      currency: site.currency,
      shippingName: customer.name,
      addressLine1: customer.addressLine1,
      addressLine2: customer.addressLine2 || null,
      city: customer.city,
      province: customer.province || null,
      postalCode: customer.postalCode || "",
      country: customer.country || "Pakistan",
      userId: user?.id ?? null,
      items: {
        create: priced.map((l, i) => ({
          name: l.label,
          priceCents: l.unitPrice,
          quantity: l.quantity,
          image: l.image,
          size: l.size,
          color: l.color,
          sku: skus[i] ?? "",
          productId: l.product.id,
        })),
      },
      events: {
        create: {
          kind: "CREATED",
          message: `Order placed (${paymentMethod})${note ? ` with a note: "${note}"` : ""}`,
          actor: "customer",
        },
      },
    };

    // The shopper finished: take their saved draft off the abandoned list.
    const draftToken = parsed.data.draftToken;
    const markDraftRecovered = (orderId: string) => {
      if (!draftToken) return;
      after(() =>
        db.checkoutDraft
          .updateMany({ where: { token: draftToken, recoveredAt: null }, data: { recoveredAt: new Date(), orderId } })
          .catch((e) => console.error("draft recover mark failed:", e))
      );
    };

    // COD and bank transfer: reserve stock now, no payment provider involved.
    // Both start PENDING: a COD order until the customer confirms it on
    // WhatsApp (or staff confirm it by phone), a bank-transfer order until an
    // admin marks it PAID. The pieces are held for them meanwhile.
    if (paymentMethod === "BANK" && !bankEnabled()) {
      return jsonError("Bank transfer isn't available yet. Please choose Cash on Delivery.", 400);
    }
    if (paymentMethod === "COD" || paymentMethod === "BANK") {
      try {
        const order = await db.$transaction(async (tx) => {
          // Stock first: it locks the product rows before anything else touches them.
          await takeStock(tx, stockLines, { strict: true });
          const created = await tx.order.create({
            data: {
              ...orderData,
              status: "PENDING",
              stockHeld: true,
            },
          });
          if (coupon) await redeemCoupon(tx, coupon);
          return created;
        });
        // Full order email (COD) / transfer details (BANK) + owner alert, then
        // for COD the WhatsApp "Confirm / Cancel" message (when it's set up).
        after(async () => {
          await dispatchOrderEmails(order.id, "placed", { alertAdmin: true });
          if (paymentMethod === "COD") await requestOrderConfirmation(order.id);
        });
        markDraftRecovered(order.id);
        return NextResponse.json({ orderId: order.id, method: paymentMethod });
      } catch (error) {
        if (error instanceof OutOfStockError) {
          return jsonError(
            error.available > 0
              ? `Only ${error.available} of ${error.label} left. Please adjust your bag.`
              : `${error.label} sold out while you were checking out. Please remove it from your bag.`,
            409
          );
        }
        if (error instanceof CouponExhaustedError) {
          return jsonError("That discount code just ran out — remove it and try again.", 409);
        }
        throw error;
      }
    }

    // Shared by the dev-only demo modes of CARD and PAYFAST: complete the
    // payment immediately so the full flow can be exercised without a gateway.
    async function completeDemoPayment(orderId: string): Promise<NextResponse | null> {
      try {
        await db.$transaction(async (tx) => {
          await takeStock(tx, stockLines, { strict: false });
          if (coupon) await redeemCoupon(tx, coupon);
          await tx.order.update({
            where: { id: orderId },
            data: { status: "PAID", stockHeld: true },
          });
        });
        // DEMO paid order (dev only) — send the "payment received" email.
        after(() => dispatchOrderEmails(orderId, "paid", { alertAdmin: true }));
        return null;
      } catch (error) {
        if (error instanceof CouponExhaustedError) {
          await db.order.update({ where: { id: orderId }, data: { status: "CANCELLED" } });
          return jsonError("That discount code just ran out — remove it and try again.", 409);
        }
        throw error;
      }
    }

    // PAYFAST — redirect to PayFast's hosted payment page. The order is
    // created PENDING; our return route marks it PAID after verification.
    if (paymentMethod === "PAYFAST") {
      const order = await db.order.create({
        data: { ...orderData, status: "PENDING" },
      });
      markDraftRecovered(order.id);

      if (!payfastConfigured()) {
        if (process.env.NODE_ENV === "production") {
          await db.order.update({
            where: { id: order.id },
            data: { status: "CANCELLED" },
          });
          return jsonError("Online payment is not available right now — please choose Cash on Delivery or bank transfer.", 503);
        }
        // DEMO MODE (development only).
        const demoError = await completeDemoPayment(order.id);
        if (demoError) return demoError;
        return NextResponse.json({ demo: true, orderId: order.id, method: "PAYFAST" });
      }

      try {
        const redirect = await createPayfastRedirect({
          id: order.id,
          totalCents,
          email: customer.email,
          phone: customer.phone,
        });
        return NextResponse.json({ payfast: redirect, orderId: order.id });
      } catch (error) {
        console.error("payfast redirect failed:", error);
        await db.order.update({
          where: { id: order.id },
          data: { status: "CANCELLED" },
        });
        return jsonError("Could not reach PayFast — please try another payment method.", 502);
      }
    }

    // CARD — Stripe-hosted checkout.
    const order = await db.order.create({
      data: { ...orderData, status: "PENDING" },
    });
    markDraftRecovered(order.id);

    const stripeKey = process.env.STRIPE_SECRET_KEY;
    if (!stripeKey && process.env.NODE_ENV === "production") {
      // Never silently complete unpaid card orders in production.
      await db.order.update({
        where: { id: order.id },
        data: { status: "CANCELLED" },
      });
      return jsonError("Card payments are not available right now — please choose Cash on Delivery or bank transfer.", 503);
    }
    if (!stripeKey) {
      // DEMO MODE (development only) — card payments without a configured
      // provider complete immediately so the whole flow can be exercised.
      const demoError = await completeDemoPayment(order.id);
      if (demoError) return demoError;
      return NextResponse.json({ demo: true, orderId: order.id, method: "CARD" });
    }

    const stripe = new Stripe(stripeKey);
    const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = priced.map((l) => ({
      quantity: l.quantity,
      price_data: {
        currency: site.currency,
        unit_amount: l.unitPrice,
        product_data: {
          name: l.label,
          description: l.product.tagline,
        },
      },
    }));
    if (shippingCents > 0) {
      lineItems.push({
        quantity: 1,
        price_data: {
          currency: site.currency,
          unit_amount: shippingCents,
          product_data: { name: "Shipping" },
        },
      });
    }

    // Apply the discount as a one-off Stripe coupon so the charged amount
    // matches totalCents; our usedCount is incremented by the paid webhook.
    const stripeDiscounts: Stripe.Checkout.SessionCreateParams.Discount[] = [];
    if (discountCents > 0) {
      const stripeCoupon = await stripe.coupons.create({
        amount_off: discountCents,
        currency: site.currency,
        duration: "once",
        name: [discounts.auto?.rule.name, coupon?.code].filter(Boolean).join(" + ").slice(0, 40) || "Discount",
      });
      stripeDiscounts.push({ coupon: stripeCoupon.id });
    }

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: lineItems,
      discounts: stripeDiscounts.length > 0 ? stripeDiscounts : undefined,
      customer_email: customer.email,
      metadata: { orderId: order.id },
      success_url: `${site.url}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${site.url}/cart`,
      expires_at: Math.floor(Date.now() / 1000) + 60 * 60, // 1 hour
    });

    await db.order.update({
      where: { id: order.id },
      data: { stripeSessionId: session.id },
    });

    return NextResponse.json({ url: session.url });
  } catch (error) {
    if (error instanceof UnavailableLineError) {
      return jsonError(
        error.message
          ? `${error.message} is sold out. Please remove it from your bag or choose another size.`
          : "Some items are no longer available in the selected size or colour. Please refresh your cart.",
        409
      );
    }
    console.error("checkout failed:", error);
    return jsonError("Checkout failed — please try again.", 500);
  }
}
