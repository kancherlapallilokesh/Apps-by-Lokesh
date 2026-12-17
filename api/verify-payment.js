import { json, keys, readJson, validSignature } from "./_shared.js";

export async function POST(request) {
  const body = await readJson(request);
  const k = keys();
  if (!k) return json({ error: "Online payment is not set up yet." }, 503);
  const orderId = body?.razorpay_order_id, paymentId = body?.razorpay_payment_id, signature = body?.razorpay_signature;
  if (!orderId || !paymentId || !signature) return json({ verified: false }, 400);
  if (!validSignature(orderId, paymentId, signature, k.secret)) return json({ verified: false }, 400);
  console.log("Payment verified:", orderId, paymentId);
  // The group link is only ever sent after a verified payment. Set WHATSAPP_GROUP_LINK in Vercel, never in the code.
  return json({ verified: true, paymentId, groupLink: process.env.WHATSAPP_GROUP_LINK || "" });
}
