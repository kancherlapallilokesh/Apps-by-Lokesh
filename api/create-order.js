import { PRICE_PAISE, PROFESSIONS, LANGUAGES, json, keys, readJson, razorpay, batchCode } from "./_shared.js";
import { savePending } from "./_db.js";
import { countBooked, TOTAL_SEATS } from "./seats.js";

export async function POST(request) {
  const body = await readJson(request);
  if (!body) return json({ error: "Invalid request." }, 400);

  const str = v => (typeof v === "string" ? v.trim() : "");
  const name = str(body.name), email = str(body.email), whatsapp = str(body.whatsapp);
  const profession = str(body.profession), language = str(body.language);
  if (name.length < 2 || name.length > 100) return json({ error: "Please enter your name." }, 400);
  if (email.length > 150 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "Enter a valid email." }, 400);
  if (!/^[6-9]\d{9}$/.test(whatsapp)) return json({ error: "Enter a valid 10-digit number." }, 400);
  if (!PROFESSIONS.includes(profession)) return json({ error: "Please choose a profession." }, 400);
  if (!LANGUAGES.includes(language)) return json({ error: "Please choose a language." }, 400);

  const k = keys();
  if (!k) return json({ error: "Online payment is not set up yet." }, 503);

  const batch = batchCode();
  // Stop new bookings once the batch is full. If Razorpay can't be reached for the count, still allow booking.
  try {
    if (await countBooked(k, batch) >= TOTAL_SEATS) return json({ error: "Sorry, this Sunday's batch is full. Please message us on WhatsApp for the next batch.", full: true }, 409);
  } catch (err) { console.error("seat count:", err.message); }
  const notes = { name, email, whatsapp: "+91" + whatsapp, profession, language, batch };
  try {
    const order = await razorpay("/orders", k, {
      amount: PRICE_PAISE,
      currency: "INR",
      receipt: `ws_${Date.now()}_${whatsapp.slice(-4)}`,
      notes,
    });
    await savePending(order, notes);
    return json({ keyId: k.id, orderId: order.id, amount: order.amount, currency: order.currency, notes });
  } catch (err) {
    console.error("create-order:", err.message);
    return json({ error: "Could not start the payment. Please try again." }, 502);
  }
}
