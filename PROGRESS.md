# PROGRESS — Wunschbaum (Tool A)

> Claude Code: read this file at the start of every session, before touching
> anything. Update it at every save point. Replace content — do not append.
> History lives in git.

**Session:** 0 — build not started
**Last updated:** 1 December 2026 — by Project Governor, pre-build (spec v1.2)
**Live URL:** none yet [Rule: fill in after the first successful deploy]
**Stage:** business logic and database [Rule: one of — business logic and database / second screen and access design / login and access rules together / deploy and maintain. Advance it when that stage's items are absorbed into Current state; decided by what exists.]
**Supabase project:** not yet created — confirm "anika-wunschbaum" and create in session 1 [Rule: the only place project existence is recorded]

## Current state
Nothing built. Repo contains CLAUDE.md, PROGRESS.md, product-spec.md, access-matrix.md, user-stories.md, reference/ (prototype, copy, screenshots, piano samples), wishes.csv (41 real wishes, DE/EN). The claude.ai prototype is live and stays the fallback until this build passes.
[Rule: what exists and works right now — never what is planned. Completed items are absorbed here in compressed form.]

## Last session
None — the first build session has not happened yet.
[Rule: 3–5 lines maximum. Replace each session.]

## Remaining work
- [ ] Builder: create the GitHub repo `wunschbaum` and upload all files flat to the root
- [ ] Builder: create a free Resend account, add greenfriend.org, add the DNS records at Wix (not blocking — the site goes live without the email if not verified yet)
- [ ] First Session Setup: create docs/, move the spec, the two access files and reference/ into it and check each is there; commit (CLAUDE.md Session Protocol)
- [ ] Create Supabase project "anika-wunschbaum" (EU Frankfurt, Free) via MCP — confirm the name with the builder first; record the ref above
- [ ] Build all tables (named migrations saved in supabase/migrations/) with RLS on every table from creation, the login-ready columns, profiles seeded with the organiser, anon's table grants revoked, the partial unique index on reservations, and the rules from docs/access-matrix.md (no anon policy; all access through the four functions) — no Auth; then write docs/supabase-setup.md
- [ ] Seed script: campaign verbatim from docs/reference/copy-de-en.md; the 41 wishes verbatim from wishes.csv (gift + gift_en)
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
- [ ] Confirmation PDF button ("Bestätigung & Aufkleber herunterladen") on the confirmation and on re-opening one's own tag; no confirmation email (decision 1 Dec 2026)
- [ ] Footer + privacy short-info overlay (footer link and consent-line link; form stays intact)
- [ ] Public endpoint protections before the first public deploy: forms post to the functions only; honeypot and fill-time check; 10 KB limit; every field validated. No CAPTCHA (organiser's decision), no rate limit
- [ ] GDPR: consent checkbox (prototype wording, not pre-ticked, consent_at stored) and the full notice behind "Datenschutz"/"Privacy" (spec Section 7)
- [ ] Visual and copy match: screenshots at 1360 px and 390 px, DE and EN, side by side with docs/reference/screenshots; rendered text diffed against ui-text-de-en.md
- [ ] Refusal tests: every `no` in access-matrix.md tried through the public endpoints and direct REST with the publishable key; results pasted under Build decisions
- [ ] Local test pass — full walkthrough of every view in both languages
- [ ] Acceptance criteria pass — verify every criterion in spec Section "Acceptance Criteria" before deploy
- [ ] Builder: connect Supabase to the Netlify site with the Supabase extension (after session 1 created the project); check the key values start with `sb_` (if `eyJ`: paste the publishable key by hand, add "rotate the secret key" to the Backlog); add PUBLIC_SITE_URL, EMAIL_FROM, EMAIL_REPLY_TO and (when ready) RESEND_API_KEY by hand; redeploy
- [ ] Push to main → Netlify auto-deploys; share the live link
[Rule: completed items leave this list and are absorbed into Current state. This list only shrinks.]

## Build decisions
None yet.
[Rule: one line per decision not in the spec — formats, naming, library picks.]

## Known issues
None.
[Rule: bugs, edge cases, deferred fixes. One line each. Remove when resolved.]

## Backlog
- Tool B, organiser management (tracking, received status, wish upload, text editing, donor email list, CSV export) — separate tool, specced after Tool A is live
- Other campaigns/organisers; symbolic gifts with amounts; online payment; donor accounts — out of scope v1.1
- On-its-way status, tracking numbers, calendar reminders, automatic reminder/organiser emails — removed by the organiser
- Not in place: CAPTCHA — what it would take: a Cloudflare Turnstile widget (free account) and a token check in reserve and pledge
- Handover: weekly CSV export (Free plan has no backups); check the live link every few days and restore a paused project; manual reminder ~15 December from the reservations export; mark gifts received in the dashboard; bulk anonymisation on 31 January 2027; switch the email on by adding RESEND_API_KEY; where the keys live; Supabase and Netlify accounts held by Anika Lerch personally; how to retire the tool
[Rule: deferred and approved items live here, nowhere else. Review at each new stage or spec revision; promote deliberately with a Build decisions line.]

## Notes for next session
None.
[Rule: the builder writes here between sessions. Claude Code reads these aloud at session start, acts on them, then clears this section.]
