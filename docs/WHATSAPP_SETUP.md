# WhatsApp order messages — setup

The store already works without this: customers confirm Cash on Delivery orders
from the link in their email, and every waiting order in the admin has a
one-tap WhatsApp button for staff. Setting up the WhatsApp Business **Cloud API**
makes it fully automatic, and the thank-you page then tells the customer to
look for the message from RUBY CHOICE:

| When | What the customer gets on WhatsApp |
|---|---|
| COD order placed | Order details + **Confirm order** / **Cancel order** buttons |
| Taps Confirm | Order becomes *Confirmed* on its own, thank-you reply, "confirmed" email |
| Taps Cancel | "Are you sure?" → *Yes, cancel it* puts the pieces back in stock |
| No answer by the next 8 am | One reminder (never more) |
| You add a courier + tracking number | Courier, tracking number, amount to pay, **Track order** button |

All messages and their ticks (sent / delivered / read) show on each order page in
the admin, under **WhatsApp**.

**Cost:** Meta charges per *template* message (the confirmation, reminder and
tracking messages). Pakistan's utility rate is roughly US$0.01 per message; check
the current price at https://developers.facebook.com/docs/whatsapp/pricing.
Replies inside a chat the customer has just written in are free.

---

## 1. Business account and number (about 20 minutes)

1. Go to **business.facebook.com** and create (or open) your business portfolio
   for Ruby Choice.
2. Go to **developers.facebook.com → My Apps → Create app**, choose **Business**,
   and add the **WhatsApp** product.
3. In **WhatsApp → API Setup → Add phone number**, add the store's number,
   **0314 2746439** (the one on the website, `site.whatsapp` in src/lib/site.ts).
   If that number is already in the WhatsApp Business app on your phone, Meta
   may offer to connect it as it is, so you keep chatting in the app too. Choose
   that. If it doesn't offer this, the number has to be removed from the app
   first (or use a second number for the automatic messages and keep this one
   for chats). Customers who write "I confirm my order RC-…" themselves are
   confirmed automatically only when 0314 2746439 is the number connected here;
   otherwise you confirm those by hand.
4. Set the **display name** (the name customers see at the top of the chat):
   `RUBY CHOICE`, as the logo on the website writes it. Meta allows all capitals
   only when the brand is written that way, so if it is refused, use
   `Ruby Choice`. The messages below still start with a bold RUBY CHOICE
   heading either way.
5. Copy the **Phone number ID** (not the phone number itself).
6. In **WhatsApp Manager → Payment methods**, add a card.

## 2. A token that doesn't expire

1. **business.facebook.com → Settings → Users → System users → Add**, role
   *Admin*.
2. **Assign assets**: the app (full control) and the WhatsApp account (full
   control).
3. **Generate token** → choose the app → tick `whatsapp_business_messaging` and
   `whatsapp_business_management` → expiry **Never**. Copy the token.
4. In the app: **App settings → Basic → App secret → Show**. Copy it.

## 3. The two message templates

**WhatsApp Manager → Message templates → Create template**. Category **Utility**,
language **English** (code `en`). Type the texts exactly; `{{1}}` etc. are filled
in by the store.

### `order_confirmation`

Header → **Text**: `RUBY CHOICE`

Body:

```
Assalam o Alaikum {{1}}, thank you for shopping with Ruby Choice!

Please confirm your order {{2}}:
🛍️ {{3}}
💵 Total: {{4}}
📍 Deliver to: {{5}}

Tap "Confirm order" and we'll pack it straight away. If you no longer need it, tap "Cancel order".
```

Footer: `Cash on Delivery · rubychoice.com`

Buttons → **Quick reply**: `Confirm order`, then a second quick reply:
`Cancel order` (in this order).

(`node wa-connect.mjs meta` in ruby-choice-backups\whatsapp-connect creates
both templates exactly like this, so they don't have to be typed by hand.)

Samples for the review: `Ayesha`, `RC-413377`, `Lace Balconette Bra (Black · Band 34 · Cup B) x1`,
`Rs 2,450 (Cash on Delivery)`, `House 12, Street 4, Lahore`.

### `order_shipped`

Header → **Text**: `RUBY CHOICE`

Body:

```
Hi {{1}}, your Ruby Choice order {{2}} is on its way!

Courier: {{3}}
Tracking number: {{4}}
Amount to pay: {{5}}

The rider will call you before delivery. Tap below to track your parcel.
```

Button → **Visit website**, text `Track order`, URL type **Dynamic**:
`https://rubychoice.com/order/{{1}}`
(sample: `https://rubychoice.com/order/413377-AbCdEfGhIjKlMnOp`).

Samples: `Ayesha`, `RC-413377`, `TCS`, `779412345678`, `Rs 2,450 (Cash on Delivery)`.

Approval usually takes from a few minutes up to a day. If you change a name or
language, set the matching variable from the list below.

## 4. Keys in Vercel

**vercel.com → the project → Settings → Environment Variables** (Production):

| Name | Value |
|---|---|
| `WHATSAPP_TOKEN` | the system-user token (step 2) |
| `WHATSAPP_PHONE_NUMBER_ID` | the Phone number ID (step 1) |
| `WHATSAPP_APP_SECRET` | the App secret (step 2) |
| `WHATSAPP_VERIFY_TOKEN` | any long random word you make up, e.g. `rc-7f3k9q2m` |
| `WHATSAPP_TEMPLATE_CONFIRM` | only if not `order_confirmation` |
| `WHATSAPP_TEMPLATE_SHIPPED` | only if not `order_shipped` |
| `WHATSAPP_TEMPLATE_LANGUAGE` | only if not `en` |

Then **Deployments → ⋯ → Redeploy** so the keys take effect.

## 5. Replies (webhook)

In the app: **WhatsApp → Configuration → Webhook → Edit**

- Callback URL: `https://rubychoice.com/api/webhooks/whatsapp`
- Verify token: the same word as `WHATSAPP_VERIFY_TOKEN`

Press **Verify and save**, then under **Webhook fields** subscribe to
**messages**. Switch the app to **Live** at the top of the app dashboard (Meta
asks for the privacy page: `https://rubychoice.com/privacy`).

## 6. Test

1. Admin → **Settings** → *Order messages*: all three dots should be green.
2. Place a Cash on Delivery order with your own mobile number.
3. You should get the WhatsApp within a minute; tap **Confirm order**.
4. The order turns *Confirmed* in the admin, with the messages under **WhatsApp**.
5. Mark it shipped with a courier and tracking number: the tracking message and
   email arrive. Then cancel the test order (its pieces go back in stock).

If a message fails, the order's timeline says why (wrong number, template not
approved, no payment method…). The customer still gets the emails either way.
