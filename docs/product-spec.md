# Product Spec — Wunschbaum (Wishing Tree)

**Version:** 1.2
**Date:** 1 December 2026
**Author:** Anika Lerch
**Status:** Confirmed
> The Tool Architect sets this to **Confirmed** when the builder confirms the Phase 10 summary. The Project Governor will not accept a spec in any other status.

---

## Section 1 — Tool Summary

**Tool name:** Wunschbaum (English UI name: Wishing Tree)

**What it does:** A public, bilingual (German/English) Christmas campaign page. The wishes of children at Friedensdorf International hang as numbered tags on an interactive Christmas tree. A visitor picks a wish, reserves it with name and email, sees exactly what to do in three steps (buy, wrap and label, bring or send) and receives a confirmation email with a personal link. Visitors who prefer to give money see the bank details and can report their donation. Optional festive piano music plays on request.

**Who uses it:** Private individuals from Anika Lerch's personal network (friends, family, colleagues, acquaintances) in Germany and the Netherlands, who open a shared link on their phone or laptop. No login, no account. Not technical.

**Why it exists:** Anika Lerch runs a **private** Christmas gift drive for the children spending Christmas at Friedensdorf International in Oberhausen (injured and ill children from war and crisis zones, brought to Europe for treatment). The tool makes every wish visible, prevents two people buying the same gift, tells each donor exactly how to label and deliver, and lets Anika see who reserved what so she can send one reminder about a week before the deadline.

> **Positioning rule — applies to every screen, email and file:** this is Anika Lerch's private initiative. It is **not** a company campaign. No company logo, no company name, no company branding anywhere on the page, in the emails or in the PDF label. (Her contact email anikalerch@greenfriend.org and the sending address wunschbaum@greenfriend.org are the only places the domain appears.) The disclaimer "* A private initiative of Anika Lerch together with Friedensdorf International. All donations go directly to Friedensdorf International." / "* Eine private Initiative von Anika Lerch gemeinsam mit dem Friedensdorf International. Alle Spenden gehen direkt an das Friedensdorf International." appears once, as a small footnote at the bottom of the money-donation panel. The organisation is always named "Friedensdorf International" (in German with article: "das Friedensdorf International", "im Friedensdorf International").

**Build status:** First build — no prior version of this standalone app. A working prototype exists as a claude.ai artifact; its final state (1 December 2026) is the **binding** visual, copy and interaction reference for this build (Section 10, `reference/`). It is not migrated: this build starts with an empty database and the real wish list. **Single campaign:** this version serves exactly one campaign (Friedensdorf International, Christmas 2026). **Timing:** go-live as soon as possible (target: live in the first days of December 2026); the prototype stays online as the fallback until this build passes its acceptance criteria.

---

## Section 2 — Classification

### Data Model

**Decision:** D3

| Label | What it means | This tool? |
|-------|--------------|-----------|
| D1 — Hardcoded | All data is written into the code by the developer. Users cannot input anything that persists. The tool displays what the developer put in. | No |
| D2 — Session | Data enters the tool during use and disappears when the tab closes. No database. Covers both uploaded files and form inputs. | No |
| D3 — Persisted | Data is written to a database and survives after the session ends. Supabase is required. | Yes |

**Reason:** A reservation made by one visitor must immediately block that wish for every other visitor, survive the session, be reachable again by the donor through a personal link, and be visible to the organiser.

**D3 is triggered if any of the following are true — check all that apply:**
- [x] Data must be retrievable after the session ends
- [x] Multiple sessions contribute to the same dataset
- [ ] An audit trail or history is needed
- [x] Data submitted by one person must be visible to another
- [x] Results must be accessible via a URL after the session ends
- [ ] Files uploaded by users must be stored and retrievable later

---

### Access Model

**Decision:** A1

| Label | What it means | This tool? |
|-------|--------------|-----------|
| A1 — Public | Anyone with the URL can use it. No login, no account required. | Yes |
| A2 — Authentication | Users must log in. All logged-in users see the same thing and have the same permissions. Admin work (creating users, maintaining lists) happens in the Supabase dashboard, not in the app; the moment one logged-in person has an admin action in the app, the tool is A3. | No |
| A3 — Authorization | Users must log in and have different roles. Different roles see different data or have different permissions. | No |

**Reason:** Donors must be able to take part from a shared link without creating an account; their only way back to their own reservation is the personal link (a secret token) — remembered in their browser, and sent by email.

> **Promotion rule:** Auth requires a database. If the access model is A2 or A3, the data model is D3 — even when all displayed content is fixed. D1/D2 combined with A2/A3 are not valid classifications; they resolve to D3.

> **Target, not state:** the access model here is what this tool is designed for. In the AILab workflow the Access Architect writes the write-only rules the moment this spec goes to D3, the database is built with RLS on every table and those rules from the first table, any screen that shows records (the first screen of an internal-only tool included) is built first as an MVP on fixture data (no database read, no actions), the Access Architect's full run then adds the named people from the real tables, and the login, the row rules and the screen's actions are built together in one pass after that, when the screen switches to real data. So a spec can say A3 while no login is on yet; that is normal. Where the build actually stands lives in PROGRESS.md, never here.

**Second screen decision:** The organiser's management screen (tracking, wish upload, editing texts, donor email list, export) is used by a **different population** (the organiser, who logs in) than this public tree (donors, never logged in). It is therefore a **separate tool on the same database** — Tool B, "Wunschbaum – Verwaltung", specced separately later. This spec is Tool A. **This tool has no organiser UI at all** (the prototype's ⚙ gear menu, wizard and manage view are not built here).

**Named first reader (for Tool B, so the database is built ready for its login):** Organiser — Anika Lerch, anikalerch@greenfriend.org.

> **Population pattern for the Access Architect:** P1 — public stays anonymous (donors never get accounts); internal reading and management happens in Tool B with a login for the organiser only. Until Tool B exists, the organiser works in the Supabase dashboard.

---

### Tier

**Tier:** 2 — a database, no login on this tool.

| Tier | D+A combination | Stack | Deployment |
|------|----------------|-------|------------|
| 1 | D1+A1 or D2+A1 | Netlify only | Netlify |
| 2 | D3+A1 | Netlify + Supabase (no auth) | Netlify |
| 3 | D3+A2 or D3+A3 | Netlify + Supabase (auth + RLS) | Netlify |

---

### Standalone or Stack

**This tool is:** Part of a stack — see Section 4. Tool A (this spec, public tree) creates the schema; Tool B (organiser management, Tier 3) reads and manages the same data later.

---

## Section 3 — Arms

### AI API Arm

**Active:** No

---

### Export Arm

**Active:** Yes

| Detail | Answer |
|--------|--------|
| Format | PDF |
| What is exported | A printable package label for the donor's own reserved wish, generated in the browser from the confirmation view (button "🖨️ Oder Aufkleber drucken" / "🖨️ Print label instead"). Nothing else is exported from this tool; the organiser's CSV export belongs to Tool B (until then: Supabase dashboard export). |
| PDF design intent | A4 portrait, one page, in the page's current language. **Top:** heading "Your Wishing Tree package label" / "Dein Wunschbaum-Paketaufkleber" and one line: "Cut out the label and tape it on the outside of the wrapped gift. That's how your gift reaches the right child." / "Schneide das Etikett aus und kleb es außen auf das eingepackte Geschenk. So kommt dein Geschenk beim richtigen Kind an." **One label box (cut-out section)** (about 170 × 82 mm, red dashed cut line `#c63d3a`, rounded corners) containing ONLY, in two clearly separated zones: **top-left** (for Friedensdorf) "Betreff: Wishing Tree 2026" / "Reference: Wishing Tree 2026" and red "Nr. / No. 007" (26 pt); a thin grey divider; **bottom-right** (for the carrier, like a shipping label) small grey "Empfänger" / "Recipient" and the address in bold 18 pt: "Friedensdorf International / Lanterstraße 21 / 46539 Dinslaken" (campaign shipTo). No gender, age, deadline or gift. **The wish itself (the gift) is never printed on the label.** Nothing below the box except the small footer line. Helvetica, no logos, no images. There is never a second "inside" label: nothing goes inside the wrapped gift. |

---

### Email Arm

**Active:** Yes

| Detail | Answer |
|--------|--------|
| Trigger event | A donor successfully reserves a wish (the reserve function has written the reservation). |
| Recipient | The donor (the email they entered). |
| Email content | In the language the donor used on the page (DE or EN). Subject: "Dein Wunsch Nr. 007 – Fußball 🎄" / "Your wish No. 007 – Football 🎄". Body: thank you; the wish (number, gift — `gift_en` in English emails — girl/boy and age); the same **three steps** as the on-screen confirmation: ① buy the gift for max. €20–30; ② gift-wrap it and write clearly on the outside "Nr. 007 · Wishing Tree 2026" / "No. 007 · Wishing Tree 2026" (never the gift); ③ the chosen delivery way with its address and "so it arrives by 22 December 2026" (direct: put the wrapped gift in a shipping box and write the number on the box as well). Then the **personal link** with one sentence: "With this link you can see your wish again, change how it gets there or release it (until 20 December 2026)." / "Mit diesem Link siehst du deinen Wunsch jederzeit wieder, kannst den Weg ändern oder ihn aufheben (bis 20. Dezember 2026)."; one sentence that Anika will send a short reminder about a week before the deadline; the organiser's contact (Anika Lerch, anikalerch@greenfriend.org, +31 6 1952 3678, WhatsApp +49 151 7005 2217); the data notice in one short paragraph. Plain, warm, text-first HTML email; no logo, no company name. |
| File attachment in transit | No. The PDF label is generated on the page; the email links to the personal page instead. |
| Function placement | Netlify Function — user-triggered (the same reserve function sends it after the reservation is written). |
| Sender | Own domain, verified in Resend: **greenfriend.org**. From: `Anika Lerch · Wunschbaum <wunschbaum@greenfriend.org>`; reply-to: anikalerch@greenfriend.org. The address wunschbaum@ needs no mailbox; it is a sending address only. The builder adds the DNS records Resend shows (DKIM, plus SPF/MX for Resend's bounce subdomain) where greenfriend.org's DNS is managed (Wix); they sit alongside the existing Gmail records and change nothing about the business mailbox. The email body carries no company name or logo. **If the domain is not verified by go-live, the tool ships without the email** (the on-screen confirmation already shows everything and the browser remembers the personal link); the arm is switched on later by adding the key — nothing else changes. |
| If the send fails | The failure is written on the reservation (`email_status = failed`, with the error text) and is visible to the organiser in the Supabase dashboard (later Tool B); no automatic retry. The donor still sees the complete confirmation on screen. |

> Resend is the email service for all tools in this framework. It is for transactional, triggered emails only — not newsletters or bulk sends. Free tier: 3,000 emails per month. Sending to anyone other than the account owner requires a verified sending domain; without one the arm cannot go live, and the tool is built without it.
>
> **Key storage follows function placement:** this arm runs as a Netlify Function, so the Resend API key is a Netlify environment variable.

> **Reminder about a week before the deadline:** sent **manually** by Anika from her own mailbox (donor emails from the Supabase dashboard export, later Tool B). Not automated in this build.

---

### Scheduled Automation Arm

**Active:** No. (No scheduled emails, no calendar reminders; the reminder is a manual step in the handover runbook.)

---

## Section 4 — Stack and Deployment

### All Tiers

| Detail | Answer |
|--------|--------|
| Frontend framework | React + Vite + Tailwind |
| Deployment target | Netlify |
| Deployment | GitHub push to main → Netlify auto-deploy. Claude Code is connected to GitHub and pushes to main; the repo is connected to a Netlify site once in the Netlify dashboard, and every push then deploys. Netlify is NOT connected to Claude: no Netlify connector or MCP is used or needed in this workflow. One-time builder steps in the Netlify dashboard: connect the repo to a site, and connect Supabase to the site with the Supabase extension (below). |
| Supabase ↔ Netlify connection (Tier 2/3) | **The Supabase extension in Netlify, never copy-paste.** Netlify dashboard → Extensions → Supabase → Install; then on the site → Connect → sign into Supabase → pick the project and the framework. The extension writes into the site's environment (variable names and key values to verify on the first live build, then recorded here): `SUPABASE_DATABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ANON_KEY`, plus the browser-side variables with the framework prefix (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` for Vite; if Vite is not listed, choose Other and set the prefix to `VITE_`). Then redeploy: Vite bakes the browser-side variables in at build time. **When:** new project — after Claude Code creates it in session 1, before the first functional deploy. **Key check, once:** the values should start with `sb_` (publishable / secret); if they start with `eyJ` the extension wrote the retiring legacy keys — the public one is replaced by hand with the publishable key, and rotating the secret one is a dated handover item. A Netlify-to-Supabase link, set once; it has nothing to do with Claude. |
| Platform owner | Anika Lerch personally (private Supabase, Netlify and Resend accounts — not a company account; no Cloudflare). |

**GitHub — pre-build requirement for all Tier 1, 2, and 3 tools:**
A new tool gets a new GitHub repo, created by the builder before the first Claude Code session; an iteration of an existing tool keeps the repo it has. The product-spec.md, CLAUDE.md, and PROGRESS.md must be at the repo root before Claude Code opens (and, for a database tool, user-stories.md and access-matrix.md; for this tool also the `reference/` folder). In its first session Claude Code moves every document into docs/ and checks that each one is there before building. Claude Code assumes the repo exists, commits changes regularly, and pushes to main. It does not create or configure the repo.

---

### CONDITIONAL: Supabase project — only complete if Tier 2 or Tier 3

**Supabase project status:** New — Claude Code will create it at the start of the build session.

**Supabase plan:** Free, for the whole campaign — a deliberate decision by the builder (the whole tool is built and run at zero cost). Accepted trade-offs and how they are handled: (1) **no automatic backups** → the organiser downloads the reservations table as CSV from the Supabase dashboard (Table Editor → Export) once a week during the campaign and after the deadline; (2) **a project without any traffic for about a week is paused** → during the campaign donors visit regularly, so this is unlikely; the organiser opens the live link every few days, and if the page ever shows its "data can't be loaded" message, restores the project with one click in the Supabase dashboard (free, data is kept). Pro (about 25 USD a month) stays an option in the handover package, not part of this build.

**If new:**

| Detail | Answer |
|--------|--------|
| Proposed project name | anika-wunschbaum |
| Confirmed project name | anika-wunschbaum (Claude Code confirms once more before creating it) |

> Claude Code will pause at the start of the session, confirm the project name, and create the Supabase project via MCP before building anything. Region: an EU region (Frankfurt, eu-central-1). The project ID will be recorded in supabase-setup.md once created.

**supabase-setup.md — all Tier 2 and Tier 3 tools:**
This file is created by Claude Code at the end of the first build session and updated every time Claude Code touches the database. It lives permanently in docs/ and records the project name, project ID, all tables and fields, RLS policies, and auth configuration. It is the schema source of truth for all future build sessions and for the Supabase QA skill.

---

### CONDITIONAL: Only complete if this tool is part of a stack

**Stack name / Supabase project name:** anika-wunschbaum

**This tool's role in the stack:** Tool A — public Wishing Tree (donor-facing; creates the schema).

**Other tools in this stack:**

| Tool | Tier | Role in the stack |
|------|------|------------------|
| Wunschbaum (this spec) | Tier 2 | Tool A — public tree: view wishes, reserve, see/change/release own reservation by personal link, report a money donation |
| Wunschbaum – Verwaltung | Tier 3 (one organiser role, login) | Tool B — organiser management: upload and edit wishes and campaign texts (DE/EN), see reservations and donors' contact details, mark gifts as received, release reservations, copy donor emails for the reminder, CSV export, see failed emails. **Deferred — specced after Tool A is live.** |

> **Build order:** the tool that creates the schema builds first (usually the public/submission side) — its spec marks the Supabase project as new. Every other tool in the stack marks the project as existing, and their build sessions must not start until the first build is complete and docs/supabase-setup.md exists. Each tool gets its own spec, its own repo, its own CLAUDE.md, and its own Netlify site — the shared Supabase project is the only thing connecting them.
>
> **Canonical database record:** the repo of the tool that created the project (the platform owner's tool) holds the canonical `docs/access-matrix.md`, `docs/user-stories.md` and `docs/supabase-setup.md`. Every other tool in the stack carries copies with a header line naming the canonical repo and the date copied; database changes are made only from the canonical repo, and the copies are refreshed before any build session in the other repo. The handover package is written once, in the canonical repo, from a stack manifest listing every tool's spec, CLAUDE.md, PROGRESS.md, repo and live URL.

**Canonical repo for this stack:** wunschbaum (this tool's repo) · **This tool's copies refreshed:** not applicable — this repo holds the canonical files.

> **Until Tool B exists:** the campaign row and the wishes are entered by Claude Code as a seed (from the organiser's wish list, see Section 15) through a committed seed script (`scripts/seed-wishes` reading `wishes.csv` with columns Nr, Wunsch, Wish (EN), Geschlecht, Alter, Hinweis — Geschlecht accepts Mädchen/Junge, m/w, girl/boy, empty). **The real list is in the repo: 41 wishes, German and English, from Friedensdorf; seed it verbatim.**, and the organiser follows reservations, marks gifts as received and exports donor emails in the Supabase dashboard (Table Editor). Tool B replaces this.

---

## Section 5 — Data Architecture

### CONDITIONAL: Only complete if Data Model is D3

**What data is collected or stored in this tool:**

| Field name | Plain language label | Data type | Who provides it | Required? |
|-----------|---------------------|-----------|----------------|-----------|
| campaign.org_name | Organisation shown on the page ("Friedensdorf International") | Text | Organiser (seed / Tool B) | Yes |
| campaign.org_url | More-info link ("https://friedensdorf.de", shown as "friedensdorf.de") | Text | Organiser | No |
| campaign.organiser_name | "Anika Lerch" | Text | Organiser | Yes |
| campaign.organiser_email | anikalerch@greenfriend.org — contact box, notice, emails | Text | Organiser | Yes |
| campaign.organiser_phone | "+31 6 1952 3678" (tel: link) | Text | Organiser | No |
| campaign.organiser_whatsapp | "+49 151 7005 2217" (wa.me link) | Text | Organiser | No |
| campaign.title_en / title_de | Campaign name ("Christmas Wish" / "Weihnachtswunsch"), browser tab title only | Text | Organiser | Yes |
| campaign.why_en / why_de | "Why I'm doing this" — the organiser's personal text (Section 8) | Long text | Organiser | Yes |
| campaign.for_whom_en / for_whom_de | Friedensdorf text; paragraphs separated by a blank line; a paragraph starting with `## ` begins with a small gold subheading (Section 8) | Long text | Organiser | Yes |
| campaign.deadline | Gifts must arrive by (2026-12-22) | Date | Organiser | Yes |
| campaign.release_until | Last day a donor may release a reservation (2026-12-20 = deadline − 2 days) | Date | Organiser | Yes |
| campaign.budget_label | "€20–30" | Text | Organiser | Yes |
| campaign.label_name_de / label_name_en | Text written on every gift: "Wishing Tree 2026" on both pages (same as the payment reference) | Text | Organiser | Yes |
| campaign.address_organiser | Option A — bring or post to Anika Lerch: "Bert Haanstrakade 132, 1087DN Amsterdam" | Long text | Organiser | Yes |
| campaign.address_direct | Option B — post directly to "Friedensdorf International / Lanterstraße 21, 46539 Dinslaken, Deutschland" | Long text | Organiser | Yes |
| campaign.bank_details | "Aktion Friedensdorf e.V. / Stadtsparkasse Oberhausen / IBAN DE59 3655 0000 0000 1024 00 / BIC WELADED1OBH" | Long text | Organiser | Yes |
| campaign.payment_reference_en / payment_reference_de | "Wishing Tree 2026" (both pages) | Text | Organiser | Yes |
| wish.code | Wish number, 3 digits ("007") | Text | Organiser | Yes |
| wish.gift | The wish in German ("Fußball") — one wish per child; shown on the German page | Text | Organiser | Yes |
| wish.gift_en | The wish in English ("Football (Soccer ball)") — shown on the English page and in English emails; falls back to `gift` if empty | Text | Organiser | Yes |
| wish.gender | girl / boy / empty — from the list column "Geschlecht"; shown "Mädchen"/"Junge" (EN "Girl"/"Boy"), "Kind"/"Child" if empty | Text | Organiser | No |
| wish.age | Child's age in years | Integer | Organiser | No |
| wish.hint | Internal note (e.g. "size 32") — **not shown on the public page** | Text | Organiser | No |
| reservation.wish_id | The reserved wish (at most one active reservation per wish) | Reference | Automatic | Yes |
| reservation.donor_name | First and last name | Text (2–80) | Donor | Yes |
| reservation.donor_email | Email | Text (≤120) | Donor | Yes |
| reservation.consent_at | Time the donor ticked the consent box (not pre-ticked) | Timestamp | Donor | Yes |
| reservation.delivery | "organiser" (Option A) or "direct" (Option B) | Text | Donor | Yes |
| reservation.lang | Language used (de / en), for the email | Text | Automatic | Yes |
| reservation.status | reserved → received; or released | Text | Donor (released, until release_until), Organiser (received, released) | Yes |
| reservation.manage_token_hash | Hash of the secret personal-link token (the raw token is only in the email, in the donor's browser storage and in the URL) | Text | Automatic | Yes |
| reservation.email_status | sent / failed / skipped (email arm off) + error text | Text | Automatic | Yes |
| release.wish_id / release.code / release.gift | The wish a donor released (written by the manage function before the reservation is removed) | Reference / Text | Automatic | Yes |
| release.donor_name / release.donor_email | Copied from the released reservation, so the organiser can follow up | Text | Automatic | Yes |
| release.delivery / release.released_at | Chosen delivery and time of release | Text / Timestamp | Automatic | Yes |
| release.seen | Organiser ticked "Noted ✓" | Boolean | Organiser | Yes |
| pledge.donor_name | Name (optional) | Text | Donor | No |
| pledge.donor_email | Email (optional) | Text | Donor | No |
| pledge.consent_at | Consent time — required only if a name or email is given | Timestamp | Donor | Conditional |
| pledge.created_at | When the donation was reported (no amount is stored) | Timestamp | Automatic | Yes |

**Tables needed:**

| Table name | What it stores | Key fields |
|-----------|---------------|-----------|
| campaign | Exactly one row: all campaign settings and texts in DE and EN | all campaign.* fields above |
| wishes | One row per child's wish (41 for this campaign, from wishes.csv) | code (unique), gift, gift_en, gender, age, hint |
| reservations | One row per reservation; at most one non-released reservation per wish (partial unique index on wish_id where status <> 'released') | wish_id, donor_name, donor_email, consent_at, delivery, lang, status, manage_token_hash, email_status |
| pledges | One row per reported money donation (no amounts) | donor_name, donor_email, consent_at, created_at |

**What the public page may see (for the Access Architect):** the campaign row (public fields — everything except nothing personal is stored there), every wish's code, gift, gift_en, gender, age, **and only whether it is taken** (never who took it, never `hint`), the number of granted wishes and the number of pledges. The public page never reads donor names, emails or tokens. All reads and writes go through the Netlify Functions in Section 8.

**Main record and its states:**

| Detail | Answer |
|--------|--------|
| Main record | One reservation (one donor granting one wish) |
| States, in order | reserved → received; side exit: released (the wish returns to the tree). Final states: received, released. **There is no "on its way" state** (removed from the prototype). |
| Login-ready columns | Seeded by the Governor on every record table from day one: `created_by` (empty until a login exists), `status`, `created_at`, `updated_by`, `updated_at`; plus `profiles` whenever Section 6 names a login target (here: the organiser, for Tool B). |

**File storage:** No. (The PDF label is generated in the browser and never stored. The piano samples are static files in the frontend, not storage.)

**Derived or calculated data:** Yes
- Wishes granted = number of wishes with a non-released reservation, shown as "3 / 12".
- Days, hours, minutes until Christmas (25 December 00:00, visitor's local time); days left until the deadline.
- Donations so far = count of pledges.

---

## Section 6 — Access and Permissions

### CONDITIONAL: Only complete if Access Model is A2 or A3

Not applicable — this tool is A1 (no login). The donor's only access to their own reservation is the personal link: a long random token (at least 128 bits) returned once by the reserve function, kept in the donor's browser storage (so tapping their own tag on the tree reopens it), and sent in the email; the database stores only its hash. Anyone holding the link can see that one reservation, change its delivery way, re-download the label, or release it (until `release_until`) — nothing else. The organiser's login lives in Tool B (named first holder: Organiser — Anika Lerch, anikalerch@greenfriend.org).

> The row-level access rules live in `access-matrix.md`, produced by the Access Architect; Claude Code builds the policies from that file. This section does not duplicate the grid.

---

## Section 7 — GDPR

**GDPR outcome:** Applies — personal data is collected through the tool's forms.

**Personal data the tool holds (every D3 tool with a login):** This tool has no login. The organiser's login for Tool B (email and name) is listed in Tool B's spec; it is the organiser's own data.

**Personal data collected:**
- Reservation: first and last name, email address, chosen delivery way, language, timestamps.
- Money-donation report: name and email (both optional).
- Wishes: only a number, girl/boy, the child's age and the wish. **No names of children are collected or stored anywhere** (Friedensdorf supplies no names).

**Lawful basis:** Consent — the public, an open link. A checkbox that is not pre-ticked, recorded with the row (`consent_at`). Derived by the architect as a starting point, confirmed by the builder, and signed off by Anika Lerch as the responsible person (private initiative; there is no separate privacy officer).

**Notice on the form or at first use:** Yes, always. **Consent checkbox:** yes (reservation always; donation report only when a name or email is entered); not pre-ticked; the tick is recorded with the row.

**Data notice text** (reachable from the consent line and in the FAQ "What happens to my data?"), DE and EN:
> **DE:** Anika Lerch (anikalerch@greenfriend.org) speichert deinen Namen und deine E-Mail-Adresse, um dein Geschenk dem richtigen Kind zuzuordnen, dir die Infos zu deinem Wunsch zu schicken und dich etwa eine Woche vor der Frist zu erinnern – auf Grundlage deiner Einwilligung. Die Daten werden bis spätestens 31. Januar 2027 gelöscht. Gespeichert werden sie bei Supabase (EU, Frankfurt); die Seite läuft über Netlify und E-Mails werden über Resend verschickt. Nur Anika sieht deine Angaben; andere Teilnehmende sehen nur, dass ein Wunsch vergeben ist. Du kannst deine Daten jederzeit einsehen, korrigieren oder löschen lassen – schreib an anikalerch@greenfriend.org. Du kannst dich außerdem bei einer Datenschutzbehörde beschweren.
>
> **EN:** Anika Lerch (anikalerch@greenfriend.org) stores your name and email to match your gift to the right child, send you the details of your wish and remind you about a week before the deadline – on the basis of your consent. The data is deleted by 31 January 2027 at the latest. It is held on Supabase (EU, Frankfurt); the page runs on Netlify, and emails are sent through Resend. Only Anika sees your details; other participants only see that a wish is taken. You can ask to see, correct or delete your data at any time by writing to anikalerch@greenfriend.org, and you can complain to a data protection authority.

Checkbox text (as in the prototype): "Ich bin einverstanden, dass meine Angaben für diesen Wunschbaum gespeichert werden und ich zu meinem Geschenk kontaktiert werden darf. Datenschutz" / "The organiser may store my name and email for this Wishing Tree, contact me about my gift and thank me. Only the organisers can see them." plus a small "Datenschutz" / "Privacy" link opening the notice.

**Retention:** Until 31 January 2027. Then all donor names and emails in reservations and pledges are deleted (rows anonymised: name and email emptied, token hash removed; status and wish link kept for the count).

**Deletion mechanism:** A donor writes to anikalerch@greenfriend.org; Anika anonymises that person's reservation and pledge rows (in the Supabase dashboard until Tool B exists) within a week. A donor who releases their reservation through the personal link has their name, email and token removed from that row immediately. The bulk anonymisation on 31 January 2027 is a manual step in the handover runbook (no scheduled job).

> The basis, the notice, the retention period and the deletion route are the standard we build to. Anika Lerch, as the person responsible for this private initiative, signs off the notice drafted here. All must be confirmed in this spec before Claude Code begins the build.

---

## Section 8 — Screen and UI Structure

> **Copy and behaviour are taken verbatim from `reference/prototype.html` and `reference/ui-text-de-en.md`.** This section describes them so nothing is missed; where a wording here differs from the prototype, the prototype's wording wins. Only the differences listed in reference/README.md are allowed.

**Global:** one-page app plus the personal page `/r/<token>`. Dark night-green background with gently falling snow (respect `prefers-reduced-motion`). Every UI text exists in **German and English** — the exact wording is the prototype's (`reference/prototype.html`, `reference/copy-de-en.md`); a small **EN | DE** switch sits top right; the choice is remembered in the browser; first visit follows the browser language (German if it starts with "de", otherwise English). The organiser's texts come from the `_de` / `_en` fields. Dates: "22. Dezember 2026" / "22 December 2026". Every heading block uses a small gold uppercase eyebrow line with ~7 px space above the heading. **Order of sections from top to bottom (binding):** top bar → hero → tree → How it works → Background (Why – and who it's for) → money donation → wrapping tips → FAQ → contact box. **There is no footer.**

### Top bar
- **What is visible:** Left: small tree icon, "Wunschbaum" / "Wishing Tree", and beneath it in small text "für das **Friedensdorf International**" / "for **Friedensdorf International**" (no heart). Right: EN | DE switch; countdown boxes "24 TAGE · 08 STD. · 36 MIN. bis Weihnachten" / "DAYS · HRS · MIN until Christmas" (target: 25 December 00:00).
- **User actions:** Switch language → all texts switch instantly without reload.

### Hero
- **What is visible:** Headline "Jeder Anhänger – ein *Kinderwunsch*." / "Every tag – a *child's wish*." (italic gold part). One line: "Suche dir einen Wunschanhänger aus, besorg das Geschenk und schick es auf die Reise – für einen kleinen Glücksmoment im Friedensdorf International." / "Pick a wish, buy the gift and send it – to bring a smile to a child at Friedensdorf International." followed by the link "So funktioniert's ↓" / "How it works ↓" (gold, underlined) that smooth-scrolls to the How-it-works section. No eyebrow, no organiser line. When every wish is granted the headline becomes "Alle Wünsche sind *erfüllt*. Danke!" / "Every wish has been *granted*. Thank you!".

### Tree / List
- **Laptop (> 1000 px):** the tree in the centre; **left** of the tree, at the top, the switch "🎄 Baum | ☰ Liste"; **right**, at the same height, the progress box: "3 / 12" large, "WÜNSCHE ERFÜLLT" / "WISHES GRANTED", a gold bar (no percentage), a thin divider and the legend (□ Frei – antippen & reservieren / ■ Schon vergeben / ■ Geldspende), gold border and soft glow. **All wishes** hang on the tree: few wishes in roomy rows, many wishes (e.g. 40) in interleaved rows that use the whole green; tags stay readable (≥ ~66 px wide).
- **Phone (≤ 600 px):** the switch and the progress box (legend in one row) sit centred above the tree. **Exactly 12 wishes + the red donation tag** hang from the branch tips (fixed slots). Order: the donor's own reservations first, then open wishes **alternating girl / boy** (each gender in number order, so the 12 are balanced, e.g. 6 girls + 6 boys), then granted ones if room is left. If more wishes exist, a note below the tree: "37 warten noch – neue Anhänger rücken nach, sobald einer vergeben ist. Alle Wünsche ansehen →" (link switches to the list).
- **Each tag:** paper tag with hole and string, "Nr. 007" (red) at the top, the wish centred in the middle (serif), "Junge · 10 Jahre" / "Boy · 10 years" at the bottom (years written out). Granted tags turn gold with a "VERGEBEN" / "GRANTED" stamp; the donor's own tag shows "DEINER" / "YOURS". One **red donation tag** ("♥ SPENDE" with a heart). Tags swing gently.
- **List view:** progress box (legend in one row) on top, no steps; cards in a grid with the red donation card first.
- **User actions:** tap a tag or card. Open wish → Wish modal. Granted wish → "Dieser Wunsch ✨ wird schon erfüllt – jemand anderes hat ihn reserviert. Am Baum warten noch mehr Wünsche auf dich." + "Anderen Wunsch aussuchen". Own wish (token in this browser) → Confirmation view. Red tag → Donation modal.
- **All wishes granted:** below the tree a gold-bordered box: "🎉 Alle Wünsche wurden erfüllt!" + "Ganz herzlichen Dank an alle, die mitgemacht haben. Du kannst das Friedensdorf International trotzdem mit einer Spende unterstützen." + red button "♥ An das Friedensdorf International spenden" (opens the Donation modal).

### Wish modal (tag-shaped card, ~540 px wide; fits inside the window, scrolls internally)
- **What is visible:** "WUNSCH NR. 007" (large, red, bold), the wish large; chips "👦 Junge, 10 Jahre" / "👧 Mädchen, 7 Jahre" (or "Kind") and "💶 €20–30". **No "Ich wünsche mir …" line, no hint chip.** "Deine Angaben": two **empty** fields (never pre-filled, browser autofill off) with placeholders "Dein Vor- und Nachname *" / "Your first and last name *" and "Deine E-Mail-Adresse *" / "Your email address *"; consent checkbox (Section 7); an invisible honeypot field. "Wie kommt dein Geschenk an? *" — two radio cards: "Zu Anika Lerch bringen" + "Bert Haanstrakade 132, 1087DN Amsterdam"; "Direkt an Friedensdorf International schicken" + the Friedensdorf address. Red button "🎁 Diesen Wunsch erfüllen" / "🎁 Grant this wish". Directly under the button, a soft gold box: "Nach dem Reservieren siehst du sofort alle Details. Etwa eine Woche vor der Frist schickt dir Anika eine kurze Erinnerung per E-Mail." Then small text: "Mit dem Reservieren sagst du zu, dass das Geschenk bis 22. Dezember 2026 ankommt. Bis zum 20. Dezember 2026 kannst du die Reservierung wieder aufheben."
- **What happens next:** inline validation in the current language. On success: confetti, the tag turns gold for everyone, the Confirmation view opens, the token is stored in the browser. If someone was faster: "Da war jemand schneller – dieser Wunsch ist gerade vergeben worden. Suche dir gern einen anderen aus!"

### Confirmation view (same tag-shaped card; after reserving, by tapping one's own tag, or at `/r/<token>`)
- **What is visible:** "RESERVIERT 🎉" + "Danke – du zauberst einem Kind ein Lächeln ins Gesicht!" (or, when returning, "DEIN WUNSCH" + "Du erfüllst diesen Wunsch"); "Nr. 007 · Fußball"; directly under it, small: "Doch keine Zeit? **Reservierung aufheben** (bis 20. Dezember 2026)" (link; hidden after release_until). **Three** numbered white step cards:
  1. **Geschenk kaufen** — "Für max. €20–30."
  2. **Als Geschenk einpacken & beschriften mit:** — a white label box with a **solid** red border: "Nr. 007" (large red serif) and below "Wishing Tree 2026" (EN: "No. 007" / "Wishing Tree 2026") (no copy button); below the box "🖨️ Oder Aufkleber drucken" (PDF, Section 3). **The gift is not written on the label.**
  3. **Vorbeibringen** (organiser) — "Bring das eingepackte Geschenk bis **22. Dezember 2026** zu Anika Lerch:" + drop-off address. (Option A is hand-over only; posting goes directly to Friedensdorf, Option B.) In the step-3 fold-out each option shows its full address under its description. Wish pop-up: under the chips the small line "Zum Schutz der Kinder ohne Namen – nur mit Nummer."; the reminder note sits above the reserve button; details, delivery choice and reminder note share ONE beige box, separated by thin lines; the details heading is just "Deine Angaben" / "Your details".
  - Soft gold box: "Du kannst diese Details jederzeit wieder öffnen, indem du am Baum auf deinen gelben Anhänger **Nr. 007** tippst. Etwa eine Woche vor der Frist schickt dir Anika außerdem eine kurze Erinnerung per E-Mail." (plus, in the built tool, one line that the link was also emailed — only when the email arm is on).
  - Buttons: dark "Zurück zum Baum"; outline "Reservierung aufheben" (hidden after release_until).
- **Releasing (button at the bottom, no extra line below it; the deadline 20 Dec is in the PDF and FAQ):** opens an inline confirmation box (light red): "**Bist du sicher?** Wunsch Nr. 007 hängt dann wieder am Baum und jemand anderes kann ihn übernehmen." with "Ja, aufheben" (red) and "Nein, behalten". Only "Ja" releases.
- **Removed (do not build):** step 4 "Ist unterwegs", "Erinnere mich" calendar links, tracking numbers, the 📦/📍 icons, any instruction to put something inside the gift.

### How it works (directly below the tree; no box)
- Centred eyebrow "SO FUNKTIONIERT'S" / "HOW IT WORKS" and heading "Drei Schritte zu einem Lächeln" / "Three steps to a smile". Three illustrated steps (tag with check mark; red wrapped present with a "No. 7" label; shipping box with a label), each with a red number badge:
  1. "**Wunsch aussuchen & reservieren.** Suche dir einen Wunsch aus, den du gern erfüllen möchtest, und reserviere ihn, damit ihn niemand anderes nimmt." + "🎄 Zum Baum ↑" (scrolls to the tree)
  2. "**Geschenk kaufen & einpacken.** Besorge das Geschenk für max. €20–30, packe es in eine Geschenktüte und schreibe die Wunschnummer gut sichtbar darauf. Wenn du magst, schreib dem Kind noch ein paar Weihnachtsgrüße dazu." (EN: "Buy & wrap the gift. Spend max. €20–30 on the gift, put it in a gift bag and write the wish number clearly on it. If you like, add a few Christmas greetings for the child.")
  3. "**Schicken oder bringen.** Gib das eingepackte Geschenk persönlich bei Anika ab – oder schick es direkt an das Friedensdorf: packe es in einen Versandkarton und schreibe „Wishing Tree 2026“ auf das Paket. Es muss bis **22. Dezember** ankommen (noch 23 Tage)." (days in gold) + fold-out "Zwei Wege zum Ziel ▾" (Option A to Anika Lerch, Option B directly to Friedensdorf, with addresses).
- Laptop: three columns, centred. Phone: compact rows (small illustration left, text right).

### Background — "Warum – und für wen" / "Why – and who it's for"
- Clear space above (≈ 96 px). Eyebrow "HINTERGRUND" / "BACKGROUND", heading "Warum – und für wen". Two panels side by side (stacked on phone):
  - **Left (first on phone):** eyebrow "FÜR WEN WIR SAMMELN", heading "Friedensdorf International", the `for_whom` text rendered as paragraphs with gold uppercase subheadings ("WEIHNACHTEN IM FRIEDENSDORF", "NOCH MEHR HELFEN?"), then (≈ 24 px space) "Wenn du mehr wissen möchtest: friedensdorf.de" (link, new tab). **No chip with child count/ages.**
  - **Right (second on phone):** eyebrow "PERSÖNLICH" / "PERSONAL", heading "Warum ich das mache" / "Why I'm doing this", the `why` text, then (≈ 34 px space) "Danke für Eure Teilnahme, Anika" / "Thank you for taking part, Anika" in italic gold serif.

### Language links (added 1 Dec 2026)
- `?lang=de` / `?lang=en` in the URL opens the page in that language and remembers it (overrides the browser language). Shared links: https://wishing-tree-2026.netlify.app/?lang=de and https://wishing-tree-2026.netlify.app/?lang=en. Without the parameter: saved choice, else browser language (de* → DE, else EN).

### Gift bag instead of wrapping (added 2 Dec 2026)
- Friedensdorf International checks every gift before handing it over, so gifts are NOT wrapped in paper but put into a gift bag, closed loosely (no tape). All copy says "in eine Geschenktüte einpacken" (soft wording, never "stecken") / "gift bag" / "gift bag": rail step 2 "Kaufen & in die Tüte / Nummer an die Tüte"; How-it-works step 2 "Geschenk kaufen & in eine Geschenktüte einpacken. … pack es in eine Geschenktüte ein (nicht zukleben – das Friedensdorf prüft jedes Geschenk) …"; step 3 reverted to plain "Gib das Geschenk persönlich … ab – oder schick es im Paket … mit dem Paketlabel außen drauf" (changed back from "Geschenktüte" 2 Dec 2026, per the builder); tips section eyebrow "Tipps zur Geschenktüte", title "Mit Liebe verschenkt – für das Kind und den Planeten"; tips 1–3 "Geschenktüte statt Papier", "Tüte wiederverwenden", "Gut beschriften" (on the gift bag or a tied tag); confirmation step 2 "In eine Geschenktüte einpacken & beschriften mit:"; PDF row "Geschenktüte"; FAQ "Wie packe und beschrifte ich das Geschenk?". Exact wording in the prototype.

### Confirmation PDF labels (updated 2 Dec 2026)
- Every confirmation PDF carries a label, and the small page-logo tree (star, green triangle, trunk) sits top right.
- Hand-over to Anika ("organiser"): small bag label "Betreff: Wishing Tree 2026 · Nr. 007 · Übergabe an Anika Lerch für Friedensdorf International", cut out and stuck on the gift bag. Row "Geschenktüte": "… und den Aufkleber unten auf die Tüte kleben."
- Post ("direct"): parcel label with the recipient "Friedensdorf International / Lanterstraße 21 / 46539 Dinslaken / Deutschland", stuck on the OUTSIDE of the parcel. Row "Verpacken": "Geschenk in eine Geschenktüte einpacken (nicht zukleben …), in ein Paket legen und den Aufkleber unten außen auf das Paket kleben."
- The button reads "Bestätigung & Aufkleber herunterladen" for both delivery options. reference/confirmation-*.pdf are authoritative.

### All wishes granted (updated 2 Dec 2026)
- When no wish is open, the box "🎉 Alle Wünsche wurden erfüllt! Ganz herzlichen Dank an alle, die mitgemacht haben. Du kannst das Friedensdorf trotzdem mit einer Spende unterstützen. [♥ An das Friedensdorf International spenden]" sits ABOVE the tree (before the Baum/Liste toggle and the progress box), so it is the first thing visitors see. The phone note "… warten noch" is hidden then.

### FAQ wording (updated 2 Dec 2026)
- "Warum geht das Paket nach Dinslaken …?": "In Dinslaken ist die Zentrale von Friedensdorf International. Dort kommen alle Pakete an und werden rechtzeitig in den nahegelegenen Heimbereich nach Oberhausen gebracht. …" (EN: "Dinslaken is the headquarters of Friedensdorf International. All parcels arrive there and are brought in good time to the nearby children's home in Oberhausen. …")
- "Wie packe und beschrifte ich das Geschenk?": "Du musst dein Geschenk NICHT zwingend einpacken, im Idealfall nutzt du eine Weihnachtstüte. Die Mitarbeitenden vom Friedensdorf müssen vor der Vergabe nämlich prüfen, ob das richtige Geschenk auch das richtige Kind erreicht. Wichtig ist, außen gut sichtbar die Wunschnummer und „Wishing Tree 2026“ draufzuschreiben – zum Beispiel „Nr. 007 · Wishing Tree 2026“. Bitte nicht draufschreiben, was drin ist." (EN analogous; exact wording in the prototype)
- Step 1 no longer mentions "links are just inspiration"; step 2 is the short form "Max. €20–30, lose in eine Geschenktüte gepackt (das Friedensdorf prüft jedes Geschenk), …" (exact wording in the prototype).

### FAQ: getting back to a reservation (added 2 Dec 2026)
- New FAQ before the release question: "Wie komme ich wieder an meine Reservierung?" / "How do I get back to my reservation?" (own device: tap the yellow tag; other device: email in "Ist das dein Wunsch?"; others only see "vergeben"). The release FAQ now starts "Öffne deine Reservierung wie oben beschrieben und tippe … auf „Reservierung aufheben“". Exact wording in the prototype.

### Open your reservation with your email (added 2 Dec 2026)
- Tapping a reserved (yellow) wish on a device that is not the reserving one shows, under "wird schon erfüllt …", a box "Ist das dein Wunsch?" / "Is this your wish?" with one email field and the button "Öffnen" / "Open".
- Access ONLY if wish number (the tapped tag) AND email match the reservation (trimmed, case-insensitive). Then the donor sees the same view as on their own device: details, PDF download, release button ("Bist du sicher?").
- Wrong email: "Diese E-Mail-Adresse passt nicht zu der Reservierung." After 5 wrong attempts per wish and browser: "Zu viele Versuche – bitte schreib an anikalerch@greenfriend.org."
- Build: the check runs ONLY on the server (`manage` function: wish_id + email → compares with reservations.donor_email, case-insensitive; on match returns the reservation details and a fresh release token for that browser). Rate limit 5 attempts per wish per IP per hour. The email is never sent to other visitors; the public `tree` response contains no email or hash. The existing personal-link token keeps working.
- Other visitors still see only: wish number, gift, girl/boy + age, "schon vergeben" – no name, no email, no delivery, no release.

### Gift idea links (added 1 Dec 2026)
- Every wish has an optional `link` (inspiration only; column "Link (Inspiration)" in wishes.csv; tracking parameters removed). In the wish pop-up and in the confirmation the gift title is a link (underlined, small red ↗) that opens the page in a NEW TAB (`target="_blank" rel="noopener noreferrer"`), the wishing tree stays open. Step 1 adds: "Ein Tipp auf den Wunsch zeigt eine Geschenkidee – die Links sind nur Inspiration." / "Tap the wish for a gift idea – the links are just inspiration." Wishes without a link show the plain title.

### Confirmation PDF instead of a confirmation email (decision 1 Dec 2026)
- No email is sent at reservation for the 2026 launch (Resend code may stay, switched off). Thank-you and reminder emails are sent by hand by the organiser (CSV export from `reservations`, BCC).
- The confirmation shows, right under the green thank-you line, the line "Wichtig: Lade deine Reservierung herunter, damit du alle Details für die nächsten Schritte zur Hand hast." / "Important: download your reservation so you have all the details ready for the next steps." and below it a large red button "📄 Bestätigung & Aufkleber herunterladen" / "📄 Download confirmation & label". It is also shown when a donor re-opens their own yellow tag. File name `wunschbaum-nr-013.pdf`.
- The PDF (one A4 page, page language) exists in 4 versions — DE/EN × hand-over/post: top "DEINE RESERVIERUNG / YOUR RESERVATION", "Wunsch Nr. 013 / Wish No. 013" (red), gift, line "Mädchen, 5 Jahre · Budget €20–30 · Reserviert von <name>"; rows Abgabe (chosen way + address), Frist, Doch keine Zeit? (release until 20 Dec or write to anikalerch@greenfriend.org), Einpacken. **Post (direct):** the Einpacken row points to the label, and the cut-out label follows (Betreff + Nr. top-left, recipient Dinslaken bottom-right); button "Bestätigung & Aufkleber herunterladen". **Hand-over to Anika (organiser):** NO label; the Einpacken row says to write „Nr. 013 · Wishing Tree 2026“ on the wrapping; button "Bestätigung herunterladen" / "Download confirmation". Reference: docs/reference/confirmation-{DE,EN}-{organiser,direct}.pdf.
- Texts: note under the confirmation (ONLY for postal delivery; none for hand-over to Anika) "Lade deine Bestätigung inkl. Aufkleber herunter. Die Details öffnest du jederzeit wieder über deinen gelben Anhänger Nr. 013 – auf demselben Gerät wie beim Reservieren." / "Download your confirmation incl. label. You can reopen the details any time by tapping your yellow tag No. 013 – on the same device you used to reserve."; note in the wish pop-up "Nach dem Reservieren siehst du sofort alle Details und kannst sie als PDF herunterladen – inklusive Aufkleber für dein Geschenk."

### Confirmation look (both languages)
- Same look as the wish pop-up: red "WUNSCH NR. 001" / "WISH NO. 001", gift as large serif title, chips (girl/boy + age, budget), then a green line "🎉 Reserved – thank you, you're putting a smile on a child's face!" / "🎉 Reserviert – danke, du zauberst einem Kind ein Lächeln ins Gesicht!"; the three steps in ONE light box separated by thin lines; reminder note as plain centred text.

### Release flag for the organiser
- When a donor releases their own reservation, the system writes a release record (wish number, gift, donor id → name/email via contacts, delivery, time, seen=false) before the reservation is removed. The organiser view shows a red box at the top: "⚠️ N reservation(s) released by the donor" with number · gift – name <email> – date and a "Noted ✓" button (sets seen=true). In the build, the release record is written by the manage function and the organiser additionally gets a short email (Resend) "Wunsch Nr. 007 wurde wieder freigegeben".

### Footer and privacy short info
- Below the contact box, small centred footer: "Wunschbaum – eine private Initiative von Anika Lerch · Kontakt: anikalerch@greenfriend.org · Datenschutz" (EN: "Wishing Tree – a private initiative by Anika Lerch · Contact: … · Privacy").
- "Datenschutz" / "Privacy" (footer, and a link at the end of the consent line in every form) opens an overlay above any open pop-up (the form is kept) with: Verantwortlich (Anika Lerch, Privatperson, Amsterdam, contact email); Was gespeichert wird (reservation: name, email, wish number, delivery; donation report: only that a donation was made); Wofür (match gift, one reminder, thank-you; not passed on, no advertising, only Anika sees it); Bankverbindung (the IBAN belongs to Friedensdorf; the page never sees bank details); Wie lange (deleted at the latest on 31 January 2027); Auf deinem Gerät (personal link in browser storage; no tracking, no advertising cookies); Deine Rechte (access, correction, deletion, withdrawal by email). Exact wording in the prototype.

### Money donation panel
- Eyebrow "LIEBER GELD SPENDEN?", heading "Keine Zeit zum Geschenke kaufen?", text "Du kannst auch direkt an Friedensdorf International spenden. Jeder Betrag hilft.*"; counter "💛 2 Spenden bisher (laut Angaben der Spender:innen)". Right: bank details with "IBAN kopieren"; "Verwendungszweck" with "Kopieren" — **"Wishing Tree 2026" on the German page, "Wishing Tree 2026" on the English page**; outline button "✓ Ich habe gespendet". Bottom, full width, under a thin divider: the "* Eine private Initiative …" disclaimer (Section 1).
- "Ich habe gespendet" and the red tree tag open the **Donation modal** ("♥ GELDSPENDE", "Lieber Geld spenden?", bank box with copy buttons, "✓ Ich habe gespendet" → optional name and email, consent required as soon as either is filled, invisible honeypot field, "Spende melden"). The counter goes up. Repeated donations count each time. No amount is asked.

### Gift-wrapping tips
- "TIPPS ZUM EINPACKEN" / "Mit Liebe verpackt – für das Kind und den Planeten"; six tips with emoji (collapsed: title + first line with "…" and a gold "+"; tap expands the full text, "–" collapses; tiles keep their own height): Nimm, was da ist; Papier statt Plastik; **Gut beschriften** ("Wunschnummer und „Wishing Tree 2026" gut sichtbar außen auf das eingepackte Geschenk – aber nicht verraten, was drin ist. So findet jedes Geschenk das richtige Kind."); Sicher für die Kleinen; Startklar; Clever verschicken.

### FAQ
- "FRAGEN & ANTWORTEN" / "Gut zu wissen"; eleven expandable questions (exact wording in the prototype), incl. "Warum geht das Paket nach Dinslaken und nicht nach Oberhausen?" (Dinslaken = collection point of Friedensdorf International; gifts are brought to Friedensdorf in time; that is why reference + wish number on the package matter): who receives the gifts; why no names; how much (max. €20–30); how to wrap and label (number + "Wishing Tree 2026" outside, e.g. "Nr. 007 · Wishing Tree 2026"; do not write what's inside; nothing inside the wrapped gift); when and where; "I'm not nearby"; donating money instead (payment reference per language); granting more than one wish; "I can't grant my wish after all" (release until 20 December via the tag / personal link); what happens to my data (the notice).

### Contact box (last element on the page)
- Centred box: "Hast du offene Fragen? Melde dich gern bei mir unter anikalerch@greenfriend.org, telefonisch unter +31 6 1952 3678 oder per WhatsApp unter +49 151 7005 2217." / "Do you have any questions? Feel free to get in touch by email anikalerch@greenfriend.org, by phone +31 6 1952 3678 or via WhatsApp +49 151 7005 2217." — mailto:, tel:+31619523678 and https://wa.me/4915170052217 links in gold.

### Music (button bottom right, fixed)
- Round button with a gold "♪"; on laptop also the word "Musik" / "Music". Nothing plays until tapped. Playing state: gold button with three animated bars. Plays a sampled grand piano (24 mp3 samples, `reference/piano/`, FluidR3 GM, MIT licence) through Web Audio: **Jingle Bells → Deck the Halls → Stille Nacht → a short walk-up back into Jingle Bells**, looping; soft, warm, with reverb and a gentle swing — exact arrangement, tempi and sound settings as in the prototype's music code (may be reused).

### Personal page `/r/<token>`
- Opens the tree page with the Confirmation view for that reservation already open (and stores the token in the browser). A wrong or released token shows a friendly card "Dieser Link ist nicht (mehr) gültig." with "Zum Baum".

### Server functions (Netlify Functions) behind these views
- **tree:** read-only; returns the public projection only (campaign public fields, each wish's code, gift, gender, age and a computed `taken` flag, the granted and pledge counts). Never donor names, emails, token hashes or `hint`. The browser has no direct table access; the page polls `tree` (every 20 seconds and after every own action).
- **reserve:** refuses the request if the honeypot field is filled or the form was sent less than 3 seconds after it opened (silent: answer like a success but write nothing); refuses bodies over 10 KB; validates every field (name 2–80 chars, valid email ≤120, consent true, delivery one of the two, wish exists, deadline not passed); writes the reservation atomically (database uniqueness, not check-then-write); creates the token and stores its hash; sends the email (if `RESEND_API_KEY` is set, else `email_status = skipped`); returns the token.
- **manage:** takes the token; returns that reservation and its wish; allows: change delivery (until the deadline), release (only while today ≤ `release_until`, Europe/Berlin). Release empties name, email and token hash and sets status `released`. Nothing else, no other row.
- **pledge:** same honeypot and fill-time check; size limit; validates optional name/email and consent; inserts.
- A donor may reserve several wishes (each its own reservation and link; the browser keeps all tokens). Re-submitting for an already reserved wish is refused (a wish has one reservation).

---

## Section 9 — Logic and Calculations

**What is calculated or scored:** Progress, countdowns, release cut-off, tree layout.

**Inputs:** wishes, active reservations, pledges, campaign.deadline, campaign.release_until, the current date and time, the viewport width.

**Formula or rules:**
- Granted = count of wishes whose reservation status is reserved or received. Total = count of wishes. Display "Granted / Total" and a bar at Granted ÷ Total (no percentage shown).
- Christmas countdown: time until 25 December 00:00 local time of the current year; after 26 December, of the next year. Days, hours, minutes, two digits each; refresh every 30 seconds.
- Deadline days left = ceiling((deadline 23:59:59 − now) ÷ 1 day); shown in step 3 only if ≥ 0: "(noch x Tage)" / "(x days left)"; "1 Tag" / "1 day".
- Release allowed while today ≤ release_until (20 December 2026) in Europe/Berlin; enforced in the manage function, mirrored in the UI.
- Label text = "Nr. {code} · {label_name_de}" on the German page, "No. {code} · {label_name_en}" on the English page — never the gift.
- Payment reference = payment_reference_de on the German page, payment_reference_en on the English page.
- Donations so far = count of pledges.
- Phone tree: 13 slots = 12 wishes + donation tag; order own → open (alternating girl/boy) → granted.
- Phone tree (≤600 px): the tree bleeds 14 px into the side margins; up to 14 tags at fixed slots spread to the branch tips (x 130–870 of 1000), tag width 16.2 % of the tree; exact slots in the prototype (positions()).
- Phone list view: one column of cards, max. 300 px wide and centred; card content centred; wish number 14 px (laptop 12 px).

**Output:** Numbers, labels and layout on screen.

**Edge cases:** No wishes yet → friendly empty state "Der Baum wird gerade vorbereitet. Schau bald wieder vorbei." All wishes granted → hero changes and the "all granted" box appears; the donation panel stays. Deadline passed → reserving is closed ("Die Aktion ist abgeschlossen – danke!"); the personal link still opens the reservation (read-only except delivery). After release_until → release link/button hidden, the manage function refuses release. Two people submit the same wish at the same moment → exactly one succeeds; the other sees the "someone was faster" message. Many wishes (≥ 40) → laptop interleaved layout; phone shows 12 + note + list.

---

## Section 10 — Brand and Visual Direction

**Brand reference:** No brand file — described below. **No company branding** (see Section 1).

- **Primary colour:** night green `#0a1c17` / `#0f2a22`, pine greens `#1b4a37`, `#2b7352`, `#18402f` (tree gradients as in the prototype)
- **Secondary colour:** gold `#e6b450`, red `#c63d3a` (actions, wish numbers), donation red `#b8323f`; paper `#fbf6ec`, cream `#f8f1e4`, ink `#1d1a16`
- **Font:** Fraunces (serif, headings, wish names, thank-you line) + Inter / DM Sans as in the prototype (body), Google Fonts
- **Logo:** none — a small drawn tree icon next to "Wunschbaum" only

**Visual feel:** Warm, festive and calm — a night-time Christmas scene with falling snow, a glowing star and swinging paper tags; generous spacing; modals shaped like large paper gift tags.

**Reference — binding:** the `reference/` folder uploaded with this spec (moved to `docs/reference/` in session 1) is the visual, copy and interaction source of truth. **The built tool must look and behave exactly like the prototype — the organiser's explicit requirement: copy and functionality exactly as in the prototype.** No rewording, no added or removed elements, no reordering, screen by screen, in both languages, on laptop and phone:
- `reference/prototype.html` — the final prototype (1 Dec 2026), runs locally on sample data. Match layout, spacing, colours, fonts, tree SVG, tag shapes and the phone slot positions, step illustrations, animations (snow, swinging tags, confetti, gold "pop" on reserve), tag-shaped modals, the music and every DE/EN text. Its CSS custom properties, SVG artwork, music code and copy may be reused directly; its JavaScript data layer (`window.claude…`, demo data, organiser gear menu, wizard, manage view) may not.
- `reference/piano/` — the 24 piano samples used by the music.
- `reference/copy-de-en.md` — the campaign texts (why, for-whom, payment references, addresses, contact) exactly as they go into the seed.
- `reference/screenshots/de/` and `/en/` — laptop (1360 px) and phone (390 px) captures of every screen and state (full page, first screen, list, wish modal, both confirmations, release confirmation, taken wish, donation modal, all granted).
- `reference/ui-text-de-en.md` — every UI string as rendered in the prototype, DE and EN. **Copy must match verbatim.**
- `reference/README.md` — the few places where this spec deliberately differs from the prototype. Where the prototype and this spec differ, **the spec wins**; everywhere else, **the prototype wins** over Claude Code's own design choices.

---

## Section 11 — API and Credentials

| Service | What it does in this tool | Key required | Where key is stored |
|---------|--------------------------|-------------|-------------------|
| Supabase | Database | **Publishable key** (`sb_publishable_…`; public, browser-safe, protected by RLS) + **Secret key** (`sb_secret_…`; server-side only, bypasses RLS, refuses to work from a browser). These replace the older anon and service_role keys, which are a separate key system being retired by the end of 2026; a project can carry both, and this tool uses the new ones. | Netlify environment variables, written by the Supabase extension; value checked once (starts with `sb_`) |
| Public-tool protections (A1 only) | Every public write goes through the functions (reserve, manage, pledge); reserve and pledge check a hidden honeypot field and a minimum fill time of 3 seconds; all refuse an oversized body and validate every field; a wish has exactly one active reservation. No rate limit. **No CAPTCHA and no Cloudflare — the organiser's decision (no extra accounts).** Accepted risk: a bot that gets past the honeypot could reserve wishes; the organiser sees every reservation with name and email and releases fake ones in the Supabase dashboard; the link is shared privately. A CAPTCHA can be added later without changing anything else. | none | — |
| Resend | Email arm — confirmation email to the donor | API key + verified sending domain (greenfriend.org) | Netlify env var (user-triggered) |
| Google Fonts | Fraunces, Inter / DM Sans | None | — |

> **Security rule — no exceptions:** No API key, token, password, or credential may appear in any HTML file, any JavaScript file, or any file committed to GitHub. Key storage follows function placement: keys used by Netlify Functions and the frontend are stored as **Netlify environment variables**; keys used by Supabase Edge Functions (database-triggered arms) are stored as **Supabase Edge Function secrets** — Edge Functions cannot read Netlify environment variables. Claude Code must enforce this regardless of tier or context.

**Environment variable contract — the exact names Claude Code reads, never a value:**

| Variable name (exact) | Read by | Set where | Public or secret |
|-----------------------|---------|-----------|------------------|
| `VITE_SUPABASE_URL` | the browser (Vite bakes it in at build) — not used for table access (all data through functions), kept for the extension's standard setup | Netlify env, written by the Supabase extension | public |
| `VITE_SUPABASE_ANON_KEY` | the browser (unused for table access; see above) | Netlify env, written by the Supabase extension | public; its value is the **publishable** key (`sb_publishable_…`) |
| `SUPABASE_URL` or `SUPABASE_DATABASE_URL` (as written by the extension; verify) | Netlify Functions | Netlify env, written by the Supabase extension | secret |
| `SUPABASE_SERVICE_ROLE_KEY` | Netlify Functions only (tree, reserve, manage, pledge) | Netlify env, written by the Supabase extension | **secret**; its value is the **secret** key (`sb_secret_…`); never `VITE_`-prefixed, never in client code |
| `RESEND_API_KEY` | the reserve function (optional: if missing, no email is sent and `email_status = skipped`) | Netlify env, added by hand | secret |
| `EMAIL_FROM` | the reserve function (`Anika Lerch · Wunschbaum <wunschbaum@greenfriend.org>`) | Netlify env, added by hand | public (not a credential) |
| `EMAIL_REPLY_TO` | the reserve function (anikalerch@greenfriend.org) | Netlify env, added by hand | public (not a credential) |
| `PUBLIC_SITE_URL` | the reserve function, to build the personal link | Netlify env, added by hand | public |

> The Supabase variable names and values above are recorded from the extension's documentation and are **verified on the first live build**; if the extension writes different names or legacy values, this table, the Governor's template and supabase-setup.md are corrected in the same session. The variable names are historical and stay as the extension writes them; what matters is the value: `sb_` is right; `eyJ` means the legacy keys were written, and then the publishable key is pasted in by hand (it is public) while rotating the secret key is a dated handover item. The Project Governor derives its environment-variable list from this table and from nothing else.

**Credentials readiness:**

| Credential | Status | Where to get it |
|-----------|--------|----------------|
| Supabase URL, publishable (anon) key, secret (service role) key | Written into Netlify by the Supabase extension when the site is connected | Netlify → site → Connect (Supabase extension) |
| Resend API key + verified sending domain | Needs creating — domain greenfriend.org (DNS at Wix). Not blocking: the tool goes live without the email if the domain is not verified yet | Resend dashboard (free plan) |

> Any credential marked "Needs creating" is a pre-build task for the builder — create the account before opening Claude Code. The Project Governor reads the contract above and writes the exact environment variable names and setup instructions into CLAUDE.md so Claude Code prompts for them at session start. The Resend key is entered by hand as Netlify environment variables — never typed into any project file. Supabase keys are never copy-pasted at all.

---

## Section 12 — Out of Scope — Phase 2

| Deferred feature | Reason it is deferred |
|-----------------|----------------------|
| Organiser management screen (tracking, received status, wish upload, editing texts, donor email list, CSV export) | Separate tool (Tool B, Tier 3) on the same database — its own spec; until then the Supabase dashboard |
| Any organiser UI in this tool (⚙ gear, wizard, manage view) | Tool B |
| Trees for other organisers / organisations | Only one private campaign this year |
| "Gift is on its way" status, tracking numbers, calendar reminders | Removed by the organiser — she sends one manual reminder |
| Automatic reminder emails / emails to the organiser per reservation | Manual reminder; organiser follows in the dashboard |
| Symbolic gifts with fixed amounts | Only the general red donation tag |
| Online payment / collecting money in the tool | Money goes directly to Friedensdorf's bank account; the tool only counts reports |
| Donor accounts / login | Personal link is enough |
| Notes or labels inside the wrapped gift; the gift's name on the label | Explicitly unwanted |
| Second-hand gifts option | Removed by the organiser |
| Company branding of any kind | Private initiative |
| CAPTCHA (Cloudflare Turnstile) | Organiser's decision: no extra accounts; honeypot + fill-time check instead; can be added later |

---

## Section 13 — Acceptance Criteria

| # | What to verify | Expected result | Done? |
|---|---------------|-----------------|-------|
| 1 | Page structure | At 1360 px and 390 px the sections appear in the order of Section 8 (top bar, hero, tree, How it works, Background, donation, tips, FAQ, contact box), no footer, no company name or logo anywhere | [ ] |
| 2 | Language switch | EN ↔ DE switches every UI text, the organiser's texts, dates, payment reference and FAQ without reload; remembered on reload; first visit follows browser language | [ ] |
| 3 | Tree layout | Laptop: all wishes on the tree, switch left, progress box with legend right; phone: switch and progress above, exactly 12 wishes + donation tag on the tips, "x warten noch …" note when more exist; tags show "Nr.", centred wish, "Junge · 10 Jahre" | [ ] |
| 4 | Reserve a wish | Valid name, email, consent and delivery create a reservation; the tag turns gold for a second browser within ~20 s; the confirmation shows three steps, the label "Nr. 007 / Wishing Tree 2026" (no gift), the chosen address | [ ] |
| 5 | Empty form fields | Name and email are never pre-filled; placeholders "Dein Vor- und Nachname *" / "Deine E-Mail-Adresse *" | [ ] |
| 6 | Validation | Missing name/email, invalid email or unticked consent are refused inline in the current language; nothing is written | [ ] |
| 7 | Double reservation is impossible | Two simultaneous reserve calls for the same wish: exactly one succeeds, the other gets the "someone was faster" message | [ ] |
| 8 | Public protections | reserve and pledge write nothing when the honeypot is filled or the form was sent within 3 seconds, and refuse a body over 10 KB and invalid fields; the browser cannot read or write any table directly | [ ] |
| 9 | Public reads leak nothing | Through the public endpoints, donor names, emails, token hashes and wish hints cannot be read; only "taken" and counts | [ ] |
| 10 | Confirmation email | With RESEND_API_KEY set: the donor receives the email in the page language (three steps, label line without the gift, address, deadline, release-until date, working personal link); a failed send is stored as `failed`; without the key `skipped` and the reservation still works | [ ] |
| 11 | Personal link and own tag | `/r/<token>` and tapping one's own gold "DEINER" tag open the confirmation; the delivery way can be switched ("Doch lieber …?" (EN "Would you rather …?")) on the same row; a wrong token shows the friendly "not valid" card | [ ] |
| 12 | Release with confirmation | Both the top link and the bottom button ask "Bist du sicher?"; "Nein" changes nothing; "Ja" returns the wish to the tree and removes name, email and token; after 20 December the controls are hidden and the function refuses | [ ] |
| 13 | PDF label | "Oder Aufkleber drucken" downloads a one-page A4 PDF as in Section 3 — number + the label name of the page language, no gift, solid red border, current language | [ ] |
| 14 | Donation | Red tag / "Ich habe gespendet" → modal → report increases the counter (also repeatedly); name/email optional, consent required only if one is filled; payment reference DE "Wishing Tree 2026", EN "Wishing Tree 2026"; IBAN copy works | [ ] |
| 15 | GDPR | Consent checkbox not pre-ticked and blocks submission; the notice (DE/EN) reachable next to it and in the FAQ; consent_at stored | [ ] |
| 16 | Countdown and progress | Countdown to 25 December, "x / y Wünsche erfüllt" with bar (no percentage), "(noch x Tage)" in step 3 are correct | [ ] |
| 17 | All granted / deadline passed | All reserved → new headline + thank-you box with donate button; after 22 December reserving is closed with a friendly message; personal links still open | [ ] |
| 18 | Wording rules | No text says to put anything inside the gift; nowhere is the gift written on the label; budget "max. €20–30" everywhere; no "Ist unterwegs", no calendar reminder, no tracking field | [ ] |
| 19 | Contact box and links | Email, phone (tel:) and WhatsApp (wa.me) links work on a phone; friedensdorf.de opens in a new tab | [ ] |
| 20 | Music | Nothing plays on load; tapping ♪ plays Jingle Bells first, then Deck the Halls, Stille Nacht, walk-up, loop; tapping again stops; samples load from the site | [ ] |
| 21 | Visual match with the prototype | Each screen in `docs/reference/screenshots` is reproduced at the same viewport (1360 px and 390 px): layout, colours, fonts, illustrations, tag and modal shapes, texts; differences only where reference/README.md lists them. Claude Code screenshots its build at those widths and compares side by side before marking any screen done | [ ] |
| 22 | Copy matches verbatim | Every visible string on every screen and state (DE and EN) matches `docs/reference/ui-text-de-en.md` and the prototype, except the differences in reference/README.md; Claude Code diffs its rendered text against the file | [ ] |
| 23 | Every `no` in access-matrix.md | Each refusal is tested and the result pasted into PROGRESS.md before the first public deploy | [ ] |
| 24 | Release notice | A donor release writes one releases row (seen=false); the organiser sees it in Supabase (email only if RESEND_API_KEY is set later) "Wunsch Nr. 007 wurde wieder freigegeben" |
| 25 | Package label | The PDF shows only "Betreff: Wishing Tree 2026", "Nr. 007" top-left and the recipient address (Friedensdorf International, Lanterstraße 21, 46539 Dinslaken, Deutschland) bottom-right, separated by a line; matches docs/reference/label-example-DE.pdf |
| 27 | Confirmation PDF | After reserving, the button downloads wunschbaum-nr-{code}.pdf with reservation details + label, matching docs/reference/confirmation-*.pdf; no email is sent |
| 26 | Privacy short info | Footer link and consent-line link open the overlay with the prototype text; an open form keeps its input |

---

## Section 14 — Build Path

**This tool's tier:** Tier 2

### Pre-build steps — complete these before opening Claude Code

- [x] Tool Architect skill — interview complete, this spec is written and confirmed by the builder (v1.2)
- [ ] Tier 2/3: Access Architect, short run — access-matrix.md and user-stories.md updated to spec v1.2
- [ ] Project Governor skill — CLAUDE.md and PROGRESS.md produced from this spec and the matrix
- [ ] GitHub repo created by the builder (new tool): suggested name `wunschbaum`
- [ ] product-spec.md, CLAUDE.md, PROGRESS.md, access-matrix.md, user-stories.md uploaded to the repo root
- [ ] The `reference/` folder (prototype.html, piano/, screenshots, ui-text-de-en.md, copy-de-en.md, README.md) uploaded to the repo root (Claude Code moves it to docs/reference/)
- [ ] The real wish list as `wishes.csv` (Nr, Wunsch, Geschlecht, Alter, Hinweis) uploaded to the repo root — or fixtures are used until it arrives
- [ ] Netlify site connected to the GitHub repo (one-time, in the Netlify dashboard)
- [ ] Resend account created (free), greenfriend.org added; DNS records added at Wix (verification may take up to a day — not blocking)

> Claude Code moves these files into the correct folder structure (docs/, .claude/skills/) at the start of the first session and checks that every required document is there before it builds anything.

### Tier 2 — build session

- [ ] Open Claude Code in the project folder
- [ ] Claude Code runs First Session Setup: creates docs/, moves reference files
- [ ] Claude Code reads product-spec.md, CLAUDE.md, PROGRESS.md, access-matrix.md and opens docs/reference/prototype.html
- [ ] **Supabase — new project:** Claude Code proposes anika-wunschbaum (EU Frankfurt), waits for confirmation, creates it via Supabase MCP
- [ ] Claude Code builds all tables via Supabase MCP (every change as a named migration saved in the repo) with **RLS enabled on every table from creation**, the login-ready columns, and the rules from docs/access-matrix.md (no anon policy, no anon grant; all public access through the four functions)
- [ ] Claude Code seeds the campaign row from docs/reference/copy-de-en.md and the wishes from wishes.csv (or clearly marked fixtures)
- [ ] Claude Code creates docs/supabase-setup.md
- [ ] Claude Code builds the frontend from `docs/reference/prototype.html` (visual match, criterion 21) and the tree, reserve, manage and pledge functions
- [ ] Test locally before deploying
- [ ] NEW project: connect Supabase to the Netlify site with the Supabase extension; add the site and (if ready) Resend variables by hand; check the key values start with `sb_`; redeploy
- [ ] Every acceptance criterion in Section 13 checked; refusal tests pasted into PROGRESS.md
- [ ] Handover runbook includes: weekly CSV export, checking the live link every few days, restoring a paused project, the manual reminder (~15 December, donor emails from the reservations export), marking gifts as received in the dashboard, the bulk anonymisation on 31 January 2027, switching the email on later by adding RESEND_API_KEY
- [ ] Push to main → Netlify auto-deploys; share the live link; the prototype stays as fallback until the live build passes
- [ ] Optional post-build: run Supabase QA skill
- [ ] Later: Tool Architect for Tool B (organiser management), marking the Supabase project as existing

---

## Section 15 — Open Questions

| Question | Who answers it | Blocking? |
|----------|---------------|-----------|
| Confirm with Friedensdorf that parcels labelled "Wishing Tree 2026" are accepted at Lanterstraße 21, 46539 Dinslaken, Deutschland until 22 December, and the recipient "Aktion Friedensdorf e.V." and bank details. (Address confirmed by the builder on 1 Dec 2026.) | Builder (with Friedensdorf) | No |
| greenfriend.org verified in Resend in time? If not, go live without the email and add the key later. | Builder | No |

---

## Section 16 — Tool Version History

| Version | Date | What changed in the tool |
|---------|------|--------------------------|
| v1.0 | 16 November 2026 | Initial build spec (standalone rebuild of the claude.ai prototype: public bilingual tree, reservations with personal link and email, PDF label, money-donation reports) |
| v1.2 | 1 December 2026 | One label name and payment reference for both languages: "Wishing Tree 2026". Privacy short info (footer link + link in the consent line), footer with organiser and contact. Phone tree alternates girl/boy; phone list narrow and centred; option A is hand-over only, both options show their address; step 2 = wrapping (+ optional Christmas greetings), step 3 = hand over or ship in a box labelled "Wishing Tree 2026"; privacy note in the wish pop-up; boxes order: who we're collecting for first. Later the same day: Dinslaken collection address (Friedensdorf International, Lanterstraße 21, 46539 Dinslaken, Deutschland) everywhere + FAQ why Dinslaken; label redesigned (Betreff + number top-left, recipient bottom-right); release record + organiser notice; confirmation styled like the wish tag; one form box; shorter consent; FAQ answers revised (handover 26–29 Dec, send by 22 Dec, use donation details above, contact Anika to fill a gap, only Anika sees the data). |
| v1.1 | 30 November 2026 | Spec revised before the first build to the final prototype: new section order and layout (switch and progress beside the tree, all wishes on laptop, 12 + donation on phone); three-step confirmation (no "on its way" status, no calendar reminder); label and PDF without the gift; release until 20 December with "Are you sure?"; empty form fields; manual reminder; all-granted box; personal and Friedensdorf texts with subheadings and more-info link; payment reference per language; contact box with phone and WhatsApp; no footer; piano music in scope; wish hint no longer public; real list of 41 wishes in DE/EN (gift_en); label name per language (DE Wishing Tree 2026 / EN Wishing Tree 2026); optional few warm words attached outside the gift; no CAPTCHA/Cloudflare (honeypot + fill-time check instead, organiser's decision) |

---

*This spec is written for Claude Code. It assumes zero prior context. Every decision, rule, and requirement must be explicit enough that the builder can hand this document to Claude Code without a single verbal explanation.*
