import test from "node:test";
import assert from "node:assert/strict";
import { confirmation, sendConfirmation } from "../api/_mail.js";
import { markPaid } from "../api/_db.js";

const b = { name: "Ravi <b>K", email: "r@example.com", batch_date: "2027-01-03", payment_id: "pay_1" };

test("email has the date, group link and no raw HTML from the name", () => {
  const m = confirmation({ ...b, name: "<b>Ravi" }, "https://chat.whatsapp.com/x");
  assert.match(m.subject, /3 January,? 2027/);
  assert.ok(m.text.includes("https://chat.whatsapp.com/x"));
  assert.ok(!m.html.includes("<b>Ravi"));
});

test("sends once configured, to the person who paid", async () => {
  const sent = []; const fake = { sendMail: async m => sent.push(m) };
  delete process.env.GMAIL_APP_PASSWORD;
  await sendConfirmation(b, "", fake);
  assert.equal(sent.length, 0);
  process.env.GMAIL_APP_PASSWORD = "abcd efgh";
  await sendConfirmation(null, "", fake);
  await sendConfirmation(b, "", fake);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to.address, "r@example.com");
});

test("a mail failure does not throw", async t => {
  t.mock.method(console, "error", () => {});
  process.env.GMAIL_APP_PASSWORD = "x";
  await sendConfirmation(b, "", { sendMail: async () => { throw new Error("down"); } });
});

test("a repeated verification does not return the booking again", async t => {
  Object.assign(process.env, { SUPABASE_URL: "https://db.example", SUPABASE_SERVICE_ROLE_KEY: "sb_secret_x" });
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
