// Runs in appsbylokesh@gmail.com and sends the webinar confirmation email.
// It only sends what the website returns for a payment with a valid Razorpay signature, once per payment.
const SITE = "https://appsbylokesh.vercel.app/api/booking-email";

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const p = JSON.parse(e.postData.contents);
    const id = String(p.razorpay_payment_id);
    const sent = PropertiesService.getScriptProperties();
    if (sent.getProperty(id)) return reply("already sent");
    const res = UrlFetchApp.fetch(SITE, {
      method: "post", contentType: "application/json", muteHttpExceptions: true,
      payload: JSON.stringify({
        razorpay_order_id: p.razorpay_order_id, razorpay_payment_id: id, razorpay_signature: p.razorpay_signature,
      }),
    });
    if (res.getResponseCode() !== 200) return reply("refused " + res.getResponseCode());
    const m = JSON.parse(res.getContentText());
    MailApp.sendEmail({ to: m.to, subject: m.subject, body: m.text, htmlBody: m.html, name: "Apps By Lokesh" });
    sent.setProperty(id, new Date().toISOString());
    return reply("sent");
  } catch (err) {
    return reply("error " + err.message);
  } finally {
    lock.releaseLock();
  }
}

function reply(text) {
  return ContentService.createTextOutput(text);
}

// Run this once from the editor: it asks for permission and sends one test email to yourself.
function testEmail() {
  UrlFetchApp.fetch("https://appsbylokesh.vercel.app/api/seats", { muteHttpExceptions: true });
  MailApp.sendEmail({ to: "appsbylokesh@gmail.com", subject: "Test: confirmation emails are ready",
    body: "Your website can now send emails from this address.", name: "Apps By Lokesh" });
}
