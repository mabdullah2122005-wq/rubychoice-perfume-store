import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";

export function jsonError(message: string, status = 400): NextResponse {
  return NextResponse.json({ error: message }, { status });
}

/** What each form field is called when a message has to name it. */
const FIELD_NAMES: Record<string, string> = {
  name: "Name",
  email: "Email address",
  phone: "Phone number",
  addressLine1: "Address",
  addressLine2: "Address line 2",
  city: "City",
  province: "Province",
  postalCode: "Postal code",
  country: "Country",
  note: "Delivery instructions",
  subject: "Subject",
  message: "Message",
  title: "Title",
  body: "Text",
  rating: "Star rating",
  orderNumber: "Order number",
  contact: "Email or phone number",
};

/**
 * One validation problem in words a shopper understands. Messages written in
 * validation.ts are whole sentences and shown as they are; zod's own wording
 * ("Too small: expected string to have >=2 characters") is put plainly.
 */
export function issueMessage(issue: ZodError["issues"][number] | undefined): string {
  if (!issue) return "Please check the details and try again.";
  if (issue.path[0] === "customer") return `${issue.path.join(".")}: ${issue.message}`; // checkout
  const key = [...issue.path].reverse().find((p) => typeof p === "string") as string | undefined;
  const label = key ? FIELD_NAMES[key] : undefined;
  if (!/^(Too (small|big)|Invalid|Unrecognized|Required|Expected)\b/.test(issue.message)) {
    // Unnamed fields are back-office ones: keep saying which one it is.
    return label || !issue.path.length ? issue.message : `${issue.path.join(".")}: ${issue.message}`;
  }
  if (!label) return `${issue.path.join(".") || "input"}: ${issue.message}`;
  if (issue.code === "too_small") {
    const min = Number(issue.minimum);
    return min > 1 ? `${label} is too short: please write at least ${min} characters.` : `${label} is missing.`;
  }
  if (issue.code === "too_big") return `${label} is too long.`;
  return `Please check: ${label.toLowerCase()}.`;
}

export function zodErrorResponse(error: ZodError): NextResponse {
  return jsonError(issueMessage(error.issues[0]), 400);
}

/**
 * CSRF defense-in-depth for state-changing endpoints, on top of
 * SameSite=Lax session cookies: browsers attach an Origin header to all
 * cross-origin (and same-origin non-GET) requests, so a mismatched Origin
 * is rejected. Requests without an Origin header (curl, server-to-server)
 * carry no ambient cookies from a victim's browser, so they pass through.
 */
export function isSameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export function csrfGuard(request: NextRequest): NextResponse | null {
  if (!isSameOrigin(request)) {
    return jsonError("Cross-origin request rejected.", 403);
  }
  return null;
}

/** Best-effort client IP for rate limiting (first hop of x-forwarded-for). */
export function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return "local";
}

/** Parse a JSON body without throwing, with a size sanity check. */
export async function readJson(request: NextRequest): Promise<unknown | null> {
  const length = Number(request.headers.get("content-length") ?? "0");
  if (length > 100_000) return null;
  try {
    return await request.json();
  } catch {
    return null;
  }
}
