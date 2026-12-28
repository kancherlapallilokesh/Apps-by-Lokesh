import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { confirmation, sendConfirmation } from "../api/_mail.js";
import { markPaid } from "../api/_db.js";
import { POST as bookingEmail } from "../api/booking-email.js";

const b = { name: "<b>Ravi K", email: "r@example.com", batch_date: "2027-01-03", payment_id: "pay_1" };
const req = body => new Request("http://x/api", { method: "POST", body: JSON.stringify(body) });
const signature = createHmac("sha256", "dummy_secret").update("order_1|pay_1").digest("hex");
const proof = { razorpay_order_id: "order_1", razorpay_payment_id: "pay_1", razorpay_signature: signature };
const env = () => Object.assign(process.env, { RAZORPAY_KEY_ID: "rzp_test_dummy", RAZORPAY_KEY_SECRET: "dummy_secret",
  SUPABASE_URL: "https://db.example", SUPABASE_SERVICE_ROLE_KEY: "sb_secret_x", WHATSAPP_GROUP_LINK: "https://chat.whatsapp.com/x" });

test("email has the date, group link and no raw HTML from the name", () => {
  const m = confirmation(b, "https://chat.whatsapp.com/x");
  assert.match(m.subject, /3 January,? 2027/);
  assert.ok(m.text.includes("https://chat.whatsapp.com/x"));
  assert.ok(!m.html.includes("<b>Ravi"));
});

test("message is given only for a genuine paid booking", async t => {
  env();
  let rows = [b];
  t.mock.method(globalThis, "fetch", async () => Response.json(rows));
  const ok = await bookingEmail(req(proof));
  assert.equal(ok.status, 200);
  assert.equal((await ok.json()).to, "r@example.com");
  assert.equal((await bookingEmail(req({ ...proof, razorpay_signature: "x" }))).status, 400);
  assert.equal((await bookingEmail(req({}))).status, 400);
  rows = [];
  assert.equal((await bookingEmail(req(proof))).status, 404);
});

test("does nothing until set up, and a failure does not throw", async t => {
  t.mock.method(console, "error", () => {});
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () => { calls++; throw new Error("down"); });
  delete process.env.GMAIL_SCRIPT_URL;
  await sendConfirmation(proof);
  assert.equal(calls, 0);
  process.env.GMAIL_SCRIPT_URL = "https://script.example";
  await sendConfirmation(proof);
  assert.equal(calls, 1);
  delete process.env.GMAIL_SCRIPT_URL;
});

test("a repeated verification does not return the booking again", async t => {
  env();
  t.mock.method(console, "error", () => {});
  let first = true;
  t.mock.method(globalThis, "fetch", async (u, o) => {
    if (o.method === "POST") return new Response("duplicate", { status: 409 });
    const r = first ? [b] : []; first = false; return Response.json(r);
  });
  const load = async () => ({ amount: 9900, notes: {} });
  assert.equal((await markPaid("o", "p", load)).email, b.email);
  assert.equal(await markPaid("o", "p", load), null);
});
