// Saves webinar registrations in Supabase. A database problem must never stop a payment, so nothing here throws.
// Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Vercel, never in the code.
import { batchDate } from "./_shared.js";

async function db(method, query, body, prefer) {
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  const headers = { apikey: key, "Content-Type": "application/json", Prefer: prefer };
  if (key.startsWith("eyJ")) headers.Authorization = "Bearer " + key; // older service_role keys need this too
  const res = await fetch(`${url}/rest/v1/registrations${query}`, {
    method, headers, body: JSON.stringify(body), signal: AbortSignal.timeout(4000),
  });
  if (!res.ok) throw new Error(`Supabase ${res.status}`);
  return prefer.includes("representation") ? res.json() : [];
}

const row = (orderId, amountPaise, n = {}) => ({
  order_id: orderId, amount_inr: amountPaise / 100, batch: n.batch || "", batch_date: batchDate(),
  name: n.name || "", email: n.email || "", whatsapp: n.whatsapp || "",
  profession: n.profession || "", language: n.language || "",
});

export async function savePending(order, notes) {
  try {
    await db("POST", "", row(order.id, order.amount, notes), "return=minimal");
  } catch (err) { console.error("save registration:", err.message); }
}

// Returns the booking the first time it becomes paid, otherwise null, so a repeated call never emails twice.
// loadOrder is only called when the pending row is missing, to rebuild it from Razorpay.
export async function markPaid(orderId, paymentId, loadOrder) {
  try {
    const paid = { status: "paid", payment_id: paymentId, paid_at: new Date().toISOString() };
    const rows = await db("PATCH", `?order_id=eq.${encodeURIComponent(orderId)}&status=eq.pending`, paid, "return=representation");
    if (!rows) return null;
    if (rows.length) return rows[0];
    const order = await loadOrder();
    const booking = { ...row(orderId, order.amount, order.notes), ...paid };
    await db("POST", "", booking, "return=minimal"); // refused if this order is already saved
    return booking;
  } catch (err) { console.error("mark paid:", err.message); return null; }
}

export async function paidBooking(orderId, paymentId) {
  const rows = await db("GET", `?order_id=eq.${encodeURIComponent(orderId)}&payment_id=eq.${encodeURIComponent(paymentId)}&status=eq.paid`,
    undefined, "return=representation");
  return rows?.[0] || null;
}
