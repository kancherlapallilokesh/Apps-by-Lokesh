import { PRICE_PAISE, keys, razorpay, batchCode } from "./_shared.js";

export const TOTAL_SEATS = 100; // keep the same as CONFIG.TOTAL_SEATS on the website

// Counts captured, unrefunded ₹99 payments for the current Sunday batch straight from Razorpay.
export async function countBooked(k, batch = batchCode(), now = Date.now()) {
  const from = Math.floor(now / 1000) - 60 * 86400; // last 60 days is enough for one batch
  let booked = 0;
  for (let skip = 0; skip < 2000; skip += 100) {
    const page = await razorpay(`/payments?from=${from}&count=100&skip=${skip}`, k);
    const items = page.items || [];
    for (const p of items)
      if (p.status === "captured" && p.amount >= PRICE_PAISE && !p.amount_refunded && p.notes?.batch === batch) booked++;
    if (items.length < 100) break;
  }
  return booked;
}

export async function GET() {
  const k = keys();
  if (!k) return Response.json({ error: "not configured" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  try {
    const batch = batchCode();
    const booked = Math.min(TOTAL_SEATS, await countBooked(k, batch));
    return Response.json({ batch, total: TOTAL_SEATS, booked, left: TOTAL_SEATS - booked },
      { headers: { "Cache-Control": "public, s-maxage=20, stale-while-revalidate=60" } });
  } catch (err) {
    console.error("seats:", err.message);
    return Response.json({ error: "unavailable" }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
