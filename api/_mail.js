// Sends the booking confirmation from Gmail. An email problem must never affect a payment, so nothing here throws.
// Set GMAIL_APP_PASSWORD in Vercel (a Google "App password", not the normal password), never in the code.
import nodemailer from "nodemailer";

const FROM = "appsbylokesh@gmail.com";
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

export function confirmation({ name, batch_date, payment_id }, groupLink = "") {
  const day = new Date(batch_date + "T00:00:00Z").toLocaleDateString("en-IN",
    { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const first = String(name).trim().split(/\s+/)[0];
  const next = groupLink
    ? "Please join our WhatsApp group now. The joining link and all updates will be shared there."
    : "Your joining link will come on WhatsApp, to the number you registered with.";
  const text = `Hi ${first},

Thank you for booking. Your seat for the Android AI webinar is confirmed.

Date: ${day}
Time: 4:00 PM to 6:00 PM IST
Language: Telugu & English
Paid: ₹99
Payment ID: ${payment_id}

${next}${groupLink ? "\n" + groupLink : ""}

Any questions? Reply to this email or WhatsApp me on 87907 58588.

See you on Sunday,
Lokesh
Apps By Lokesh`;
  const line = (k, v) => `<tr><td style="padding:6px 16px 6px 0;color:#5b6475">${k}</td><td style="padding:6px 0"><b>${esc(v)}</b></td></tr>`;
  const html = `<div style="background:#f3f5f8;padding:24px 12px;font-family:Arial,sans-serif;color:#0B1220;font-size:16px;line-height:1.5">
<div style="max-width:520px;margin:auto;background:#fff;border-radius:12px;overflow:hidden">
<div style="background:#0B1220;color:#fff;padding:20px 24px;font-size:20px"><b>apps <span style="color:#9BE931">by</span> lokesh</b></div>
<div style="padding:24px">
<p style="margin-top:0">Hi ${esc(first)},</p>
<p>Thank you for booking. Your seat for the <b>Android AI webinar</b> is confirmed.</p>
<table style="border-collapse:collapse;font-size:15px">${line("Date", day)}${line("Time", "4:00 PM to 6:00 PM IST")}${line("Language", "Telugu & English")}${line("Paid", "₹99")}${line("Payment ID", payment_id)}</table>
<p>${next}</p>
${groupLink ? `<p><a href="${esc(groupLink)}" style="display:inline-block;background:#9BE931;color:#0B1220;padding:12px 22px;border-radius:8px;text-decoration:none"><b>Join the WhatsApp group</b></a></p>` : ""}
<p>Any questions? Reply to this email or WhatsApp me on <a href="https://wa.me/918790758588" style="color:#0B1220">87907 58588</a>.</p>
<p style="margin-bottom:0">See you on Sunday,<br><b>Lokesh</b><br>Apps By Lokesh</p>
</div></div></div>`;
  return { subject: `Your webinar seat is confirmed: ${day}, 4 PM`, text, html };
}

export async function sendConfirmation(booking, groupLink, transport) {
  const pass = (process.env.GMAIL_APP_PASSWORD || "").replace(/\s/g, "");
  if (!pass || !booking?.email) return;
  try {
    transport ??= nodemailer.createTransport({ service: "gmail", auth: { user: FROM, pass },
      connectionTimeout: 5000, greetingTimeout: 5000, socketTimeout: 8000 });
    await transport.sendMail({ from: { name: "Apps By Lokesh", address: FROM },
      to: { name: "", address: booking.email }, ...confirmation(booking, groupLink) });
    console.log("Confirmation email sent:", booking.payment_id);
  } catch (err) { console.error("confirmation email:", err.message); }
}
