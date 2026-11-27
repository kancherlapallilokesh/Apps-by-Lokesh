# appsbylokesh — Sunday Workshop Website

Booking website for the live Sunday workshop **"Build your own Android app with AI in 2 hours"**.
Every Sunday, 4:00 PM – 6:00 PM IST · ₹199 incl. GST · Telugu & English.

Brand colours: navy `#0B1220` + lime `#9BE931`. Fonts: Space Grotesk (headings), Inter (body), JetBrains Mono (code).

---

## Folder contents

```
appsbylokesh-website/
├── index.html              ← THE WEBSITE. One file with all images built in. Upload only this to go live.
├── README.md               ← this file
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

1. **PAYMENT_LINK**: create a Payment Link (or Payment Page) in the Razorpay dashboard for ₹199 and paste it here.
   Until you do, "Pay & Join" sends the student's details to your WhatsApp instead.
2. **SEATS_BOOKED**: update it each week with the real number of paid seats. The "seats left" panel, progress bar and sticky bar update from it.
3. **RECENT**: optional. Only add real attendees who agreed to be shown.
4. **Bharat Yatra link**: in the `APPS` list, replace the Play Store *search* link with the real app link once you have it.

Razorpay usually asks for **Privacy Policy, Terms & Conditions and Refund Policy** pages before activating payments. Add them before launch.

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

## Deploy (free)

**Vercel:** vercel.com → Add New → Project → drag-drop a folder containing only `index.html` → Deploy. Add your domain (for example appsbylokesh.in) under Settings → Domains.

**Netlify:** app.netlify.com/drop → drag the folder with `index.html`.

**GitHub Pages:** push `index.html` to a repo → Settings → Pages → Deploy from branch.

---

## Contact details used on the site

- WhatsApp: +91 87907 58588
- Email: appsbylokesh@gmail.com
- Instagram: instagram.com/apps_by_lokesh
- YouTube: youtube.com/@apps_by_lokesh
- LinkedIn: linkedin.com/in/kancherlapallilokesh
- GitHub: github.com/kancherlapallilokesh

© 2026 Apps By Lokesh · Guntur, Andhra Pradesh, India
