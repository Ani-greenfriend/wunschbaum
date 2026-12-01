# PROGRESS — Wunschbaum (Tool A)

> Claude Code: read this file at the start of every session, before touching
> anything. Update it at every save point. Replace content — do not append.
> History lives in git.

**Session:** 1
**Last updated:** 1 December 2026 — session 1 (spec v1.2)
**Live URL:** none yet (Netlify project wishing-tree-2026, https://wishing-tree-2026.netlify.app — visitor access on, nothing built yet) [Rule: fill in after the first successful deploy]
**Stage:** business logic and database [Rule: one of — business logic and database / second screen and access design / login and access rules together / deploy and maintain. Advance it when that stage's items are absorbed into Current state; decided by what exists.]
**Supabase project:** created — "anika-wunschbaum", ref rnguyidrbajqpmqyosgt, EU Frankfurt (eu-central-1), Free, org "Ani-greenfriend's Org" (1 Dec 2026) [Rule: the only place project existence is recorded]

## Current state
Supabase project anika-wunschbaum: six tables (campaign, wishes, reservations, pledges, releases, profiles) with RLS on, no anon policy or grant, partial unique index on reservations, updated_at triggers; seeded with the campaign row (copy-de-en.md), 41 wishes (wishes.csv) and the organiser profile. docs/supabase-setup.md written. No frontend or functions yet. First Session Setup done: docs/ holds product-spec.md, access-matrix.md, user-stories.md and reference/ (prototype, ui-text, copy, screenshots DE/EN, piano samples, label example); wishes.csv (41 real wishes, DE/EN) stays at the root for the seed. The claude.ai prototype is live and stays the fallback until this build passes.
[Rule: what exists and works right now — never what is planned. Completed items are absorbed here in compressed form.]

## Last session
Session 1: First Session Setup (docs/ created); paused the DMA Supabase project at the builder's request; created anika-wunschbaum (ref rnguyidrbajqpmqyosgt); built the schema (migration create_core_schema) and seeded campaign + 41 wishes via scripts/seed.mjs; wrote docs/supabase-setup.md. Builder confirmed: save points go straight to main.
[Rule: 3–5 lines maximum. Replace each session.]

## Remaining work
- [ ] Builder: create a free Resend account, add greenfriend.org, add the DNS records at Wix (not blocking — the site goes live without the email if not verified yet)
- [ ] Netlify functions: tree (public projection only), reserve (honeypot + 3 s check, 10 KB limit, validation, atomic insert, token hash), manage (token → own row; delivery change; release until 20 Dec), pledge
- [ ] Build top bar and hero — language switch, countdown, "So funktioniert's ↓"
- [ ] Build tree and list view — laptop layout (all wishes, switch left, progress right), phone layout (12 + donation tag on the tips, note), tag states (open, VERGEBEN, DEINER), polling every 20 s
- [ ] Build wish modal — empty fields, consent + notice link, delivery cards, notes, "someone was faster"
- [ ] Build confirmation view and /r/<token> — wish-tag header (number, gift, chips, green thank-you line), three steps in one box, label box (no copy button), "Doch lieber …?", release link + button with "Bist du sicher?", token kept in browser storage
- [ ] Build How it works, Background (why + Friedensdorf with subheadings and link), donation panel and donation modal (payment reference per language, report repeats, disclaimer), wrapping tips, FAQ, contact box, all-granted box
- [ ] Build music button (♪, after tap only; Jingle Bells → Deck the Halls → Stille Nacht → walk-up) with samples from docs/reference/piano/ as static assets
- [ ] Wire email arm: confirmation email from reserve, sending from greenfriend.org via Resend; 'skipped' when RESEND_API_KEY is absent; 'failed' + error on a failed send
- [ ] Wire export: PDF label in the browser — Betreff + number top-left, divider, recipient address bottom-right; no gift (spec Section 3, docs/reference/label-example-DE.pdf)
- [ ] Release record: `manage` writes a releases row before clearing a donor's reservation and emails the organiser ("Wunsch Nr. … wurde wieder freigegeben")
- [ ] Footer + privacy short-info overlay (footer link and consent-line link; form stays intact)
- [ ] Public endpoint protections before the first public deploy: forms post to the functions only; honeypot and fill-time check; 10 KB limit; every field validated. No CAPTCHA (organiser's decision), no rate limit
- [ ] GDPR: consent checkbox (prototype wording, not pre-ticked, consent_at stored) and the full notice behind "Datenschutz"/"Privacy" (spec Section 7)
- [ ] Visual and copy match: screenshots at 1360 px and 390 px, DE and EN, side by side with docs/reference/screenshots; rendered text diffed against ui-text-de-en.md
- [ ] Refusal tests: every `no` in access-matrix.md tried through the public endpoints and direct REST with the publishable key; results pasted under Build decisions
- [ ] Local test pass — full walkthrough of every view in both languages
- [ ] Acceptance criteria pass — verify every criterion in spec Section "Acceptance Criteria" before deploy
- [ ] Builder: add RESEND_API_KEY in Netlify when Resend is ready (secret)
- [ ] Builder: turn off Netlify "Visitor access" (password lock) on wishing-tree-2026 before going public
- [ ] Push to main → Netlify auto-deploys; share the live link
[Rule: completed items leave this list and are absorbed into Current state. This list only shrinks.]

## Build decisions
- Supabase extension connected with no prefix: the browser gets no Supabase variable at all; functions use SUPABASE_DATABASE_URL + SUPABASE_SERVICE_ROLE_KEY.
- Save points are pushed straight to main (builder confirmed in session 1).
- campaign is forced to one row by a `singleton` column (unique, check true).
- Phone and WhatsApp are stored as display text; tel:/wa.me links are built from the digits.
- address_direct and bank_details store their lines separated by newlines (as in the prototype).
- Organiser profile seeded with role 'organiser', is_admin left at default false.
- Seed is SQL generated by scripts/seed.mjs (idempotent upsert) and run via execute_sql; no keys needed in the container.
[Rule: one line per decision not in the spec — formats, naming, library picks.]

## Known issues
None.
[Rule: bugs, edge cases, deferred fixes. One line each. Remove when resolved.]

## Backlog
- Rotate the secret key: the Netlify Supabase extension wrote legacy JWT keys (`eyJ…`). What it would take: in Supabase → Project Settings → API Keys create a secret key (`sb_secret_…`), put it into SUPABASE_SERVICE_ROLE_KEY in Netlify, redeploy, then disable the legacy keys.
- Tool B, organiser management (tracking, received status, wish upload, text editing, donor email list, CSV export) — separate tool, specced after Tool A is live
- Other campaigns/organisers; symbolic gifts with amounts; online payment; donor accounts — out of scope v1.1
- On-its-way status, tracking numbers, calendar reminders, automatic reminder/organiser emails — removed by the organiser
- Not in place: CAPTCHA — what it would take: a Cloudflare Turnstile widget (free account) and a token check in reserve and pledge
- Handover: weekly CSV export (Free plan has no backups); check the live link every few days and restore a paused project; manual reminder ~15 December from the reservations export; mark gifts received in the dashboard; bulk anonymisation on 31 January 2027; switch the email on by adding RESEND_API_KEY; where the keys live; Supabase and Netlify accounts held by Anika Lerch personally; how to retire the tool
[Rule: deferred and approved items live here, nowhere else. Review at each new stage or spec revision; promote deliberately with a Build decisions line.]

## Notes for next session
None.
[Rule: the builder writes here between sessions. Claude Code reads these aloud at session start, acts on them, then clears this section.]
