# Visual, copy and interaction reference — Wunschbaum (final prototype, 1 Dec 2026)

This folder is the **source of truth** for how the tool looks, what every text says and how every interaction behaves (product-spec.md, Section 10). Claude Code moves it to `docs/reference/` in the first session.

> **Rule from the organiser:** copy and functionality must be **exactly like the prototype**. Do not reword, shorten, "improve" or translate differently. Do not add, remove or reorder elements. The only allowed differences are listed at the bottom of this file.

| File | What it is | How to use it |
|---|---|---|
| `prototype.html` | The final prototype as one HTML file, with the real campaign texts and the real 41 wishes (DE/EN; three shown as taken for the screenshots). Opens in any browser (serve the folder, e.g. `npx serve`, so the piano samples load). Nothing is saved. | **Primary reference.** Match layout, spacing, colours, fonts, tree SVG, the phone slot positions, tag shapes, illustrations, animations (snow, swinging tags, confetti, gold pop), modals, release confirmation, music and every DE/EN text. CSS, SVG artwork, the tree layout function (`positions()`), the music code and all strings may be reused directly. The data layer (`window.claude…` storage, demo data, organiser ⚙ menu, wizard, manage/admin views) is **not** reused — it is rebuilt per the spec (Supabase + Netlify Functions). |
| `ui-text-de-en.md` | Every UI string as rendered, DE and EN: the whole page (FAQ and folds open), wish modal, both confirmation variants, release confirmation, taken wish, donation modal, privacy short info, all-granted state. | Copy must match verbatim. Sample wish names, "Max Mustermann", counts and the countdown numbers are sample data. |
| `copy-de-en.md` | The organiser's campaign texts and settings (why, Friedensdorf text with `## ` subheadings, payment references per language, addresses, bank, contact, disclaimer). | Seed data, verbatim. |
| `piano/*.mp3` | 24 grand-piano samples (FluidR3 GM, MIT licence) used by the music. | Ship as static assets. |
| `screenshots/de/*.png`, `screenshots/en/*.png` | Laptop (1360 px) and phone (390 px) at 2×: `00` full page, `01` first screen, `02` list view, `03` wish modal, `04` confirmation (to Anika), `05` confirmation (direct), `06` release "Are you sure?", `07` wish already taken, `08` donation modal, `09` all wishes granted, `10` privacy short info. |
| `confirmation-{DE,EN}-{organiser,direct}.pdf` | The 4 confirmation PDFs (hand-over: no label; post: with label). | Match the layout. |
| `label-example-DE.pdf` | The package label PDF for wish 007 (DE). | Match the layout: Betreff + number top-left, divider, recipient address bottom-right. | Side-by-side comparison for the visual-match acceptance criterion. |

**Behaviour to reproduce exactly (summary — the prototype is the detail):**
- Section order: top bar → hero (+ "So funktioniert's ↓") → tree → How it works (no box) → Warum – und für wen → donation (with * disclaimer at the bottom) → tips → FAQ → contact box → small footer with "Datenschutz"/"Privacy". Background boxes: Friedensdorf first/left, personal second/right.
- Laptop: Baum/Liste switch left of the tree, progress box with legend right; all wishes on the tree. Phone: switch + progress above the tree, 12 wishes + donation tag on the branch tips, "x warten noch …" note, own reservations first, then open wishes alternating girl/boy.
- Wish modal: privacy line under the chips, ONE light box with details, delivery cards (A = bring to Anika, B = post to Friedensdorf, Dinslaken) and reminder note, "Bis zum 20. Dezember 2026 kannst du die Reservierung wieder aufheben."
- Confirmation: header like the wish tag (WISH NO., gift, chips, green thank-you line); three steps in one box; label "Nr. 007 / Wishing Tree 2026" (EN "No. 007 / Wishing Tree 2026"; no gift, solid red border), print label (no copy button); "Doch lieber …?" switches the delivery way; release button at the bottom with the "Bist du sicher?" box and the small "until 20 December" line below it (no release link under the title); hidden after 20 December.
- Tapping one's own gold tag reopens the confirmation; a taken tag opens the "wird schon erfüllt" card; the red tag opens the donation modal; reporting a donation can be repeated.
- All wishes granted: headline changes and the thank-you box with donate button appears.
- Music: ♪ button, nothing autoplays; Jingle Bells → Deck the Halls → Stille Nacht → walk-up → loop.

**Deliberate differences — the spec wins here, nowhere else:**
1. **No organiser UI** in this tool: the ⚙ gear in the top bar, the admin menu, wizard and manage views are not built (Tool B later). Without the gear the top bar is otherwise identical.
2. **Personal link** `/r/<token>` and the **confirmation email** exist in the build (the prototype used a claude.ai identity instead). No confirmation email for the 2026 launch: the confirmation has the download button and says "Lade dir deine Bestätigung herunter …".
3. An invisible **honeypot field** and a 3-second fill-time check in the wish and donation forms (no CAPTCHA, no Cloudflare — the organiser's decision). Nothing visible changes.
4. **Data notice:** build the privacy short-info overlay exactly as in the prototype (footer link + link in the consent line). When the services are set up, add one sentence naming the processors (Netlify, Supabase EU Frankfurt, Resend) — confirm with the organiser first.
6. **Release notice:** the build also writes a `releases` row and emails the organiser when a donor releases (the prototype shows this as a red box in its organiser view, which is not built here).
5. **Wish hint** is not sent to the public page (no wish has one).
