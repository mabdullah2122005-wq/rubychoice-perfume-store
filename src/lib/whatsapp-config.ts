// Is the WhatsApp Cloud API set up? (env only, no imports, so email.ts and
// pages can ask without pulling in the sender.) See docs/WHATSAPP_SETUP.md.
export function whatsappConfigured(): boolean {
  return Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID);
}

export const WHATSAPP_TEMPLATES = {
  confirm: process.env.WHATSAPP_TEMPLATE_CONFIRM || "order_confirmation",
  shipped: process.env.WHATSAPP_TEMPLATE_SHIPPED || "order_shipped",
  language: process.env.WHATSAPP_TEMPLATE_LANGUAGE || "en",
};
