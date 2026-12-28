// Shared by the API functions. Files starting with "_" are not exposed as routes on Vercel.
import { createHmac, timingSafeEqual } from "node:crypto";

export const PRICE_PAISE = 9900; // ₹99. The server decides the amount, never the browser.
export const PROFESSIONS = ["College student", "Working professional", "Business owner", "Freelancer", "Other"];
export const LANGUAGES = ["Telugu", "English"];

export const json = (data, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });

export function keys() {
  const id = process.env.RAZORPAY_KEY_ID, secret = process.env.RAZORPAY_KEY_SECRET;
  return id && secret ? { id, secret } : null;
}

export async function readJson(request) {
  try {
    const body = await request.json();
    return body && typeof body === "object" ? body : null;
  } catch { return null; }
}

export async function razorpay(path, { id, secret }, body) {
  const res = await fetch("https://api.razorpay.com/v1" + path, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: "Basic " + Buffer.from(`${id}:${secret}`).toString("base64"),
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(10000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Razorpay ${res.status}: ${data.error?.description || "request failed"}`);
  return data;
}

export function validSignature(orderId, paymentId, signature, secret) {
  const expected = Buffer.from(createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest("hex"));
  const given = Buffer.from(String(signature));
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export const FIRST_BATCH = "2027-01-03"; // a Sunday. Keep the same as CONFIG.FIRST_BATCH on the website.

// FIRST_BATCH, then the next Sunday batch (IST). Stays on today's batch until 6 PM, same rule as the website.
function batchDay(now) {
  const ist = new Date(now.getTime() + 330 * 60000);
  const d = new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate()));
  let add = (7 - ist.getUTCDay()) % 7;
  if (add === 0 && ist.getUTCHours() >= 18) add = 7;
  d.setUTCDate(d.getUTCDate() + add);
  const first = new Date(FIRST_BATCH + "T00:00:00Z");
  if (d < first) d.setTime(first.getTime());
  return d;
}

export const batchDate = (now = new Date()) => batchDay(now).toISOString().slice(0, 10); // e.g. 2027-01-03

export function batchCode(now = new Date()) {
  const d = batchDay(now);
  const mon = ["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"][d.getUTCMonth()];
  return `SUNDAY-${d.getUTCDate()}${mon}-4PM`;
}
