import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { POST as createOrder } from "../api/create-order.js";
import { POST as verify } from "../api/verify-payment.js";
import { batchCode } from "../api/_shared.js";
import { countBooked } from "../api/seats.js";

const req = body => new Request("http://x/api", { method: "POST", body: JSON.stringify(body) });
const good = { name: "Test User", email: "t@example.com", whatsapp: "9000000000", profession: "Other", language: "Telugu" };
const setKeys = () => { process.env.RAZORPAY_KEY_ID = "rzp_test_dummy"; process.env.RAZORPAY_KEY_SECRET = "dummy_secret"; };

test("rejects bad input", async () => {
  setKeys();
  for (const bad of [{ name: "" }, { email: "x" }, { whatsapp: "123" }, { profession: "?" }, { language: "?" }])
    assert.equal((await createOrder(req({ ...good, ...bad }))).status, 400);
});

test("503 when keys are missing", async () => {
  delete process.env.RAZORPAY_KEY_ID;
  assert.equal((await createOrder(req(good))).status, 503);
});

test("amount is fixed by the server", async t => {
  setKeys();
  let sent;
  t.mock.method(globalThis, "fetch", async (url, opts) => {
    if (!opts.body) return Response.json({ items: [] }); // seat count
    sent = JSON.parse(opts.body); return Response.json({ id: "order_1", amount: sent.amount, currency: "INR" });
  });
  const res = await createOrder(req({ ...good, amount: 1 }));
  assert.equal(res.status, 200);
  assert.equal(sent.amount, 9900);
  const out = await res.json();
  assert.equal(out.orderId, "order_1");
  assert.ok(!JSON.stringify(out).includes("dummy_secret"));
});

test("502 when Razorpay fails", async t => {
  setKeys();
  t.mock.method(console, "error", () => {});
  t.mock.method(globalThis, "fetch", async () => Response.json({ error: { description: "Authentication failed" } }, { status: 401 }));
  assert.equal((await createOrder(req(good))).status, 502);
});

test("signature verification", async () => {
  setKeys();
  const sig = createHmac("sha256", "dummy_secret").update("order_1|pay_1").digest("hex");
  const body = { razorpay_order_id: "order_1", razorpay_payment_id: "pay_1", razorpay_signature: sig };
  process.env.WHATSAPP_GROUP_LINK = "https://chat.whatsapp.com/test";
  const paid = await verify(req(body));
  assert.equal(paid.status, 200);
  assert.equal((await paid.json()).groupLink, "https://chat.whatsapp.com/test");
  const forged = await verify(req({ ...body, razorpay_payment_id: "pay_2" }));
  assert.equal(forged.status, 400);
  assert.ok(!(await forged.text()).includes("chat.whatsapp.com"));
  assert.equal((await verify(req({ ...body, razorpay_signature: "abc" }))).status, 400);
  assert.equal((await verify(req({}))).status, 400);
});

test("batch rolls over after Sunday 6 PM IST", () => {
  assert.equal(batchCode(new Date("2026-12-17T06:00:00Z")), "SUNDAY-3JAN-4PM");   // before the first batch
  assert.equal(batchCode(new Date("2027-01-03T12:00:00Z")), "SUNDAY-3JAN-4PM");   // 5:30 PM IST
  assert.equal(batchCode(new Date("2027-01-03T12:31:00Z")), "SUNDAY-10JAN-4PM");  // 6:01 PM IST
});

test("seats count only captured, unrefunded payments of this batch", async t => {
  const p = (o) => ({ status: "captured", amount: 9900, amount_refunded: 0, notes: { batch: "SUNDAY-3JAN-4PM" }, ...o });
  t.mock.method(globalThis, "fetch", async () => Response.json({ items: [
    p({}), p({}), p({ status: "failed" }), p({ amount_refunded: 9900 }), p({ notes: { batch: "SUNDAY-10JAN-4PM" } }), p({ amount: 100 }),
  ] }));
  assert.equal(await countBooked({ id: "a", secret: "b" }, "SUNDAY-3JAN-4PM"), 2);
});

test("no new order when the batch is full", async t => {
  setKeys();
  let ordered = false;
  const full = Array.from({ length: 100 }, () => ({ status: "captured", amount: 9900, amount_refunded: 0, notes: { batch: batchCode() } }));
  t.mock.method(globalThis, "fetch", async (url, opts) => {
    if (!opts.body) return Response.json({ items: url.includes("skip=0") ? full : [] });
    ordered = true; return Response.json({ id: "order_x", amount: 9900, currency: "INR" });
  });
  assert.equal((await createOrder(req(good))).status, 409);
  assert.equal(ordered, false);
});
