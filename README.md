# appsbylokesh — Sunday Workshop Website

Booking website for the live Sunday workshop **"Build your own Android app with AI in 2 hours"**.
Every Sunday, 4:00 PM – 6:00 PM IST · ₹199 incl. GST · Telugu & English.

Brand colours: navy `#0B1220` + lime `#9BE931`. Fonts: Space Grotesk (headings), Inter (body), JetBrains Mono (code).

---

## Folder contents

```
appsbylokesh-website/
├── index.html              ← THE WEBSITE. One file with all images built in. The main page.
├── README.md               ← this file
├── api/                    ← Razorpay server functions
├── terms / privacy / refund / contact .html
├── dev-server.js, test/    ← local testing
├── source/
│   ├── src.html            ← editable source (images are placeholders like __IC_igdown__)
│   ├── build.py            ← rebuilds ../index.html from src.html + assets
│   └── assets/
│       ├── lokesh-photo.webp
│       ├── icons/          ← 8 app icons (igdown, expense, cycle, thermix, bharat, gta, flipdocs, shado)
│       └── screenshots/    ← real Play Store screens used in "Real apps. Built by us."
└── logo/                   ← full logo kit (PNG + SVG): stacked, horizontal, app icon, avatar, mark
```

---

## Before going live (must do)

Open `index.html` (or `source/src.html`) and find the **SETTINGS** block near the bottom:

```js
const CONFIG = {
  PAYMENT_LINK: "",          // your Razorpay payment link, e.g. "https://rzp.io/l/xxxx"
  WHATSAPP: "918790758588",
  TOTAL_SEATS: 100,
  SEATS_BOOKED: 0,           // update with the REAL number of paid seats
  RECENT: []                 // real attendees who agreed, e.g. ["Ravi K. · Student"]
};
```

1. **Razorpay**: set up online checkout (see "Razorpay setup" below). `PAYMENT_LINK` is only a backup.
2. **SEATS_BOOKED**: update it each week with the real number of paid seats. The "seats left" panel, progress bar and sticky bar update from it.
3. **RECENT**: optional. Only add real attendees who agreed to be shown.
4. **Bharat Yatra link**: in the `APPS` list, replace the Play Store *search* link with the real app link once you have it.

Read `terms.html`, `privacy.html`, `refund.html` and `contact.html` and change anything that is not how you operate.

---

## How to edit

**Quick text change:** edit `index.html` directly in VS Code and save.

**Changing images or bigger edits:**
1. Edit `source/src.html`.
2. To change an app icon or screenshot, replace the file in `source/assets/` with the **same file name** (WebP format).
3. Run:
   ```
   cd source
   python build.py
   ```
   This rewrites `../index.html` with everything embedded.

Where things live in the code:

| What | Where in src.html |
|---|---|
| Hero phones (IG Down, ExpenseFlow, Cycle Care) | `<div class="stage">` |
| 8 app cards + mentor app grid + footer apps | `const APPS = [...]` in the script |
| AI timeline (2018–2026) | `const era = [...]` |
| 8-step roadmap | `const steps = [...]` |
| 4–6 PM agenda | `const agenda = [...]` |
| FAQ | `const faqs = [...]` |
| Earnings estimator rates (₹ per 1,000 ad views) | `const cats = [...]` |
| Mentor text, stats, social links | `<section id="mentor">` |
| Colours | `:root{...}` at the top of `<style>` |

The countdowns (top strip, booking card, sticky bar) work out the **next Sunday 4:00 PM IST** on their own. Nothing to change each week.

---

## Razorpay setup

The checkout needs a small server part (`api/`) that holds your secret key.

1. In the Razorpay Dashboard, switch to **Test Mode** and generate API keys.
2. Copy `.env.example` to `.env` and paste the keys. Never share the secret.
3. Run `node dev-server.js` and open http://localhost:3000. Pay with a Razorpay test method.
4. Deploy (below), adding `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in Vercel -> Settings -> Environment Variables.
5. After KYC is approved, replace the test keys with **live** keys in Vercel and redeploy.
6. In the Razorpay Dashboard, keep payment capture set to **automatic**.

Registrations: Razorpay Dashboard -> Transactions -> Payments. Name, email, WhatsApp, profession, language and batch are in each payment's **Notes**. Only count payments marked **Captured**.

Seats are not limited automatically: update `SEATS_BOOKED` yourself.

Tests: `node --test`

---

## Deploy

Use **Vercel** (static drag-and-drop hosts and GitHub Pages will not run `api/`). From this folder:

```
npx vercel          # preview
npx vercel --prod   # live
```

Add your domain under Settings -> Domains.

---

## Contact details used on the site

- WhatsApp: +91 87907 58588
- Email: appsbylokesh@gmail.com
- Instagram: instagram.com/apps_by_lokesh
- YouTube: youtube.com/@apps_by_lokesh
- LinkedIn: linkedin.com/in/kancherlapallilokesh
- GitHub: github.com/kancherlapallilokesh

© 2026 Apps By Lokesh · Guntur, Andhra Pradesh, India
