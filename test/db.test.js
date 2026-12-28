import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { POST as createOrder } from "../api/create-order.js";
import { batchDate } from "../api/_shared.js";
import { POST as verify } from "../api/verify-payment.js";

const req = body => new Request("http://x/api", { method: "POST", body: JSON.stringify(body) });
const good = { name: "Test User", email: "t@example.com", whatsapp: "9000000000", profession: "Other", language: "Telugu" };
const sig = createHmac("sha256", "dummy_secret").update("order_1|pay_1").digest("hex");
const paid = { razorpay_order_id: "order_1", razorpay_payment_id: "pay_1", razorpay_signature: sig };

function setup(t, supabase) {
  Object.assign(process.env, { RAZORPAY_KEY_ID: "rzp_test_dummy", RAZORPAY_KEY_SECRET: "dummy_secret",
    SUPABASE_URL: "https://db.example", SUPABASE_SERVICE_ROLE_KEY: "sb_secret_dummy" });
  const calls = [];
  t.mock.method(console, "error", () => {});
  t.mock.method(globalThis, "fetch", async (url, o) => {
    if (url.startsWith("https://db.example")) { calls.push({ url, ...o, body: JSON.parse(o.body) }); return supabase(o); }
    if (url.includes("/payments?")) return Response.json({ items: [] });
    return Response.json({ id: "order_1", amount: 9900, currency: "INR", notes: { name: "Test User", batch: "B" } });
  });
  return calls;
}

test("saves a pending registration", async t => {
  const calls = setup(t, () => new Response(null, { status: 201 }));
  const res = await createOrder(req(good));
  assert.equal(res.status, 200);
  assert.equal(calls[0].body.order_id, "order_1");
  assert.equal(calls[0].body.amount_inr, 99);
  assert.equal(calls[0].body.batch_date, batchDate());
  assert.equal(calls[0].body.whatsapp, "+919000000000");
  assert.ok(!(await res.text()).includes("sb_secret"));
});

test("batch date matches the batch", () => {
  assert.equal(batchDate(new Date("2026-12-28T12:00:00Z")), "2027-01-03");
  assert.equal(batchDate(new Date("2027-01-03T12:31:00Z")), "2027-01-10");
});

test("marks the registration paid", async t => {
  const calls = setup(t, () => Response.json([{ id: 1 }]));
  assert.equal((await verify(req(paid))).status, 200);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].body.status, "paid");
});

test("rebuilds a missing registration after payment", async t => {
  const calls = setup(t, o => o.method === "PATCH" ? Response.json([]) : new Response(null, { status: 201 }));
  await verify(req(paid));
  assert.equal(calls[1].body.name, "Test User");
  assert.equal(calls[1].body.status, "paid");
});

test("a forged payment never reaches the database", async t => {
  const calls = setup(t, () => Response.json([]));
  assert.equal((await verify(req({ ...paid, razorpay_signature: "x" }))).status, 400);
  assert.equal(calls.length, 0);
});

test("payments still work when the database is down", async t => {
  setup(t, () => new Response("down", { status: 500 }));
  assert.equal((await createOrder(req(good))).status, 200);
  assert.equal((await verify(req(paid))).status, 200);
});
