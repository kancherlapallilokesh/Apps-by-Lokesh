import { json, keys, readJson, validSignature } from "./_shared.js";
import { paidBooking } from "./_db.js";
import { confirmation } from "./_mail.js";

// Called by the Gmail script. Gives the confirmation message only for a payment with a valid Razorpay signature.
export async function POST(request) {
  const body = await readJson(request);
  const k = keys();
  if (!k) return json({ error: "not configured" }, 503);
  const orderId = body?.razorpay_order_id, paymentId = body?.razorpay_payment_id, signature = body?.razorpay_signature;
  if (!orderId || !paymentId || !signature || !validSignature(orderId, paymentId, signature, k.secret)) return json({ error: "invalid" }, 400);
  try {
    const booking = await paidBooking(orderId, paymentId);
    if (!booking?.email) return json({ error: "not found" }, 404);
    return json({ to: booking.email, ...confirmation(booking, process.env.WHATSAPP_GROUP_LINK || "") });
  } catch (err) {
    console.error("booking-email:", err.message);
    return json({ error: "unavailable" }, 502);
  }
}
