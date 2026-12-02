# Wunschbaum (Wishing Tree) — Tool A

## Identity
Public, bilingual (DE/EN) Christmas wish-tree page for Anika Lerch's private campaign for Friedensdorf International: visitors pick a child's wish from a tree, reserve it with name and email, get three steps and a personal link; others report a money donation. No login.
Tier: 2 — public page, no login, data persists to Supabase, all access through server functions (D3+A1)
Spec version governed: v1.2 — the version of docs/product-spec.md these rules were derived from.
Position: Tool 1 of 2 in the anika-wunschbaum stack — creates the schema and holds the canonical docs/access-matrix.md, docs/user-stories.md and docs/supabase-setup.md (Tool B, the organiser's management tool, comes later).

## Session Protocol
At the start of every session:
1. Pull the latest from main before reading anything else.
2. If docs/product-spec.md is newer than v1.2, STOP and tell the builder: "The spec has changed since this CLAUDE.md was written — re-run the Project Governor on the revised spec before building."
3. Read PROGRESS.md (root). If missing, recreate it with the structure below, then continue.
4. Increment the session number and update the date in PROGRESS.md.
5. If "Notes for next session" has content: repeat it to the builder, treat it as this session's priority, then clear it.
6. Session 1: run First Session Setup before any build work.

Save point — after any module, feature, fix or schema change:
1. Update PROGRESS.md (current state, remaining work, build decisions, known issues).
2. If the database was touched, update docs/supabase-setup.md and commit the migration file in supabase/migrations/ with it; tell the builder Tool B's repo must refresh its copies once it exists.
3. Commit and push to main; tell the builder: "Save point committed: [what changed]." Never start new work before the push; an ending session is a save point.

First Session Setup (session 1 only):
1. Create docs/; move product-spec.md, access-matrix.md, user-stories.md and the reference/ folder into it (docs/reference/). Check each is there; if one is missing, stop: "I cannot find [file]; upload it to the repo root and I will move it." Keep wishes.csv at the root for the seed if present.
2. Announce what moved, commit and push before building.

PROGRESS.md structure: status header (Session / Last updated / Live URL / Stage / Supabase project), Current state, Last session, Remaining work, Build decisions, Known issues, Backlog, Notes for next session.

## Commands
`npm install` · `npm run dev` · `npm run build` · `npx netlify dev` (functions locally)

## Tech Stack
React · Vite · Tailwind CSS · Netlify (Functions) · Supabase · Resend
Deployment: push save points to `dev` (session 3, supersedes pushing straight to `main`); GitHub push to `main` → Netlify auto-deploys to production, so `main` only gets a save point's work once the builder has reviewed it on a `dev` preview and said to merge. After every `dev` push, tell the builder to check the Netlify Previews tab — if it's empty, Branch deploys likely isn't enabled for `dev` yet (Project configuration → Build & deploy → Deploy contexts). You do NOT connect to Netlify; no Netlify connector or MCP, so you cannot see or confirm a preview URL yourself. The builder connects the repo to a Netlify site once, and connects Supabase to it with the Supabase extension once the project exists (it writes the Supabase variables); the Resend key and the plain settings are added by hand; then a redeploy. A missing Supabase variable is fixed by the extension connection, never by pasting a value.

## The prototype is binding
docs/reference/prototype.html, ui-text-de-en.md, copy-de-en.md and screenshots/ define look, copy and behaviour. Copy and functionality must be EXACTLY as in the prototype: never reword, shorten, add, remove or reorder anything. Reuse its CSS, SVG, tree layout function, music code and strings. Do not reuse its data layer (window.claude storage, demo data, ⚙ organiser menu, wizard, manage views). The only allowed differences are listed in docs/reference/README.md. Before marking any screen done, screenshot the build at 1360 px and 390 px in DE and EN and compare side by side with docs/reference/screenshots, and diff the rendered text against ui-text-de-en.md.

## Arms
Email — SWITCHED OFF for the 2026 launch (decision 1 Dec 2026): no confirmation email; the donor downloads the confirmation PDF instead (spec "Confirmation PDF instead of a confirmation email"). The Resend code path may stay behind RESEND_API_KEY. netlify/functions/manage — after a donor releases → the organiser, one short line "Wunsch Nr. {code} wurde wieder freigegeben" with name/email. If RESEND_API_KEY is absent: send nothing, email_status = 'skipped'.
Export — browser only — one-page A4 confirmation PDF (reservation details on top, docs/reference/confirmation-*.pdf); only for postal delivery the cut-out label below: top-left "Betreff/Reference: Wishing Tree 2026" + "Nr./No. {code}", thin divider, bottom-right "Empfänger/Recipient" + Friedensdorf address (campaign address_direct); never the gift (spec Section 3, docs/reference/label-example-DE.pdf).

## Environment Variables
VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY — written by the Supabase extension — browser — public (value = publishable key `sb_publishable_…`); not used for table access.
SUPABASE_URL or SUPABASE_DATABASE_URL (as the extension writes it) and SUPABASE_SERVICE_ROLE_KEY — written by the extension — Netlify Functions only — SECRET (value = secret key `sb_secret_…`), never VITE_-prefixed.
RESEND_API_KEY — Resend dashboard — reserve function — Netlify env, by hand — secret (optional until greenfriend.org is verified).
EMAIL_FROM (`Anika Lerch · Wunschbaum <wunschbaum@greenfriend.org>`), EMAIL_REPLY_TO (anikalerch@greenfriend.org), PUBLIC_SITE_URL — Netlify env, by hand — public.
Verify the extension's names and values on the first live build and record them in docs/supabase-setup.md §8. Values must start with `sb_`; `eyJ` = legacy keys: the builder pastes the publishable key by hand, rotating the secret one goes on the Backlog. Prompt the builder for any missing variable; no value ever appears in code or a commit.

## Supabase
Project: "anika-wunschbaum". Session 1, if PROGRESS.md shows it is not created: confirm the name with the builder, then create it via Supabase MCP before building anything; region EU (Frankfurt); plan Free for the whole campaign (no backups — weekly CSV export by the organiser; pauses after ~1 week idle — restore in the dashboard). Record the ref in PROGRESS.md and docs/supabase-setup.md.
Every schema, policy, trigger and function change goes through `apply_migration` with a descriptive name AND is saved as supabase/migrations/[timestamp]_[name].sql, committed with the save point. `execute_sql` is for reads and data fixes only.

Build this schema — authoritative until docs/supabase-setup.md exists (every table also gets created_by → profiles.id nullable, created_at, updated_by, updated_at):
campaign (one row): org_name, org_url, organiser_name, organiser_email, organiser_phone, organiser_whatsapp, title_en, title_de, label_name_de, label_name_en, why_en, why_de, for_whom_en, for_whom_de, deadline, release_until, budget_label, address_organiser, address_direct, bank_details, payment_reference_en, payment_reference_de, status
wishes: code (unique, 3 digits), gift (DE), gift_en (EN), gender (girl/boy/null), age, hint, link (nullable, inspiration URL, opens in a new tab), status
reservations: wish_id (FK wishes), donor_name, donor_email, consent_at, delivery ('organiser'/'direct'), lang ('de'/'en'), status ('reserved'/'received'/'released', default 'reserved'), manage_token_hash (unique), email_status ('sent'/'failed'/'skipped') + email_error; partial unique index on wish_id where status <> 'released'
pledges: donor_name, donor_email, consent_at, status
releases: wish_id (FK wishes), code, gift, donor_name, donor_email, delivery, released_at, seen (default false) — written by `manage` before a donor's release clears the reservation
profiles: id (own uuid), auth_user_id (unique, empty), email (unique), full_name, function, role, is_admin (default false), active (default true) — seeded with the organiser (Anika Lerch, anikalerch@greenfriend.org) for Tool B; no Auth yet
Seed campaign verbatim from docs/reference/copy-de-en.md and the 41 real wishes verbatim from wishes.csv (columns Nr, Wunsch, Wish (EN), Geschlecht, Alter, Hinweis) via a committed script. The EN page and EN emails show gift_en, the DE page gift.

RLS — enable on EVERY table the moment it is created; never disable it. Rules lifted from docs/access-matrix.md, each built with the mechanism its policy plan names. Population pattern: P1 public, stays anonymous. `anon` has no policy and no table grant on any table (revoke anon's grants after each table is created). The browser never reads or writes a table:
campaign, wishes: anon no access; `tree` returns the public projection only (wish code, gift, gift_en, gender, age, computed taken; campaign public fields; counts) — never hint, donor fields or token hashes.
reservations: anon create only through `reserve`; no read except the one row whose token hash matches, through `manage`; `manage` changes only delivery (until the deadline) and release (only while today ≤ release_until, Europe/Berlin; clears donor_name, donor_email, manage_token_hash). `received` is set by the organiser only. No delete.
pledges: anon create only through `pledge`; no read (count only via `tree`); no update, no delete.
releases: anon no access; written only by `manage` on a donor release; read and `seen` set by the organiser in the Supabase dashboard (Tool B later).
Each Netlify function (tree, reserve, manage, pledge) holds the secret key, so it is the rule for its path: RLS does not apply to it; it validates every input, does exactly its one job and returns only the fields named.

After setup, write docs/supabase-setup.md and update it at every save point that touches the database, in this order: (1) header — name, ref, URL, region, plan, population pattern, key system; (2) tables with fields, types, constraints, defaults; (3) rules per table with mechanism and matrix line; (4) triggers; (5) functions — security, callable by, checks first, does; (6) buckets (none); (7) Auth (none yet); (8) environment variable names (never values); (9) notes and flags; (10) change log — one line per migration file and date.

## Hard Rules
- The organisation is always called "Friedensdorf International" (never "Friedensdorf Oberhausen"), in both languages and in all PDFs.
- API keys never in any frontend file or commit; Netlify Functions read Netlify env vars. Always called server-side.
- Netlify Identity: never (no auth in this tool). RLS: on every table from creation, never disabled. If a query fails, fix the query or the function — never loosen a table. `anon` holds no policy and no grant on any table.
- Migrations: every schema, policy, trigger and function change via `apply_migration` with a name, saved in supabase/migrations/; `execute_sql` for reads and data fixes only.
- Function contract: database functions are SECURITY INVOKER unless they must write a protected column; definer exceptions use `SET search_path = ''`, schema-qualified names, and check the caller first. REVOKE EXECUTE FROM public, anon on every RPC; none is callable by anon. A Netlify function holding the secret key validates every input and returns only the fields the spec names.
- Every access rule comes from docs/access-matrix.md with the mechanism it names. If something needs a rule the matrix does not state, stop and tell the builder to revise the matrix; never invent one.
- Public endpoint protections: every public write goes through reserve, manage or pledge; the browser never writes to a table. reserve and pledge write nothing (and answer as if successful) when the hidden honeypot field is filled or the form was sent within 3 seconds of opening; every function rejects bodies over 10 KB and validates every field. No CAPTCHA and no Cloudflare (organiser's decision). There is no rate limit; do not build one.
- Reservation is atomic: the partial unique index decides, never check-then-write; the loser gets "someone was faster".
- The visitor's IP is never stored or logged. Personal-link token: ≥128 bits random, returned once and kept in the donor's browser storage; only its SHA-256 hash is stored.
- Email sends from greenfriend.org via Resend. A failed send is written on the row (email_status 'failed' + email_error); no retries.
- GDPR: basis consent. Consent checkbox (prototype wording), not pre-ticked, consent_at stored; the full notice (spec Section 7) one tap away via "Datenschutz"/"Privacy". Personal data: donor name, email, delivery, language; optional name/email on pledges. Retention until 31 January 2027, then anonymised (manual runbook step). Deletion requests to anikalerch@greenfriend.org, actioned as anonymisation (name, email, token hash emptied; row and status kept). Supabase region EU (Frankfurt). No children's names anywhere.
- This repo holds the canonical access-matrix.md, user-stories.md and supabase-setup.md; after any database change, tell the builder Tool B's repo must refresh its copies (once Tool B exists).
- Complexity: build no rate limit, queue, retry, scan, monitor or test suite. If asked, put it on the Backlog as "not in place; what it would take".

## Brand
No brand skill. The prototype's CSS custom properties are the brand: night green #0a1c17/#0f2a22, pine #1b4a37/#2b7352/#18402f, gold #e6b450, red #c63d3a, donation red #b8323f, paper #fbf6ec, cream #f8f1e4, ink #1d1a16; Fraunces for headings and wish names, the prototype's sans for body. No company name, logo or branding anywhere (private initiative).

## Business Rules
- Section order: top bar → hero → tree → How it works → Warum – und für wen (Friedensdorf box left/first, personal box right/second) → donation → wrapping tips → FAQ → contact box → small footer ("private initiative by Anika Lerch · contact · Datenschutz/Privacy").
- Laptop (>1000 px): Baum/Liste switch left of the tree, progress box with legend right, all wishes on the tree. Phone (≤600 px): switch and progress above the tree, exactly 12 wishes + donation tag on the branch tips; order own → open alternating girl/boy → granted; "x warten noch …" note when more exist. Mobile starts in tree view.
- Granted = wishes with a reservation in status reserved or received; shown "x / y" with a bar, no percentage.
- Countdown to 25 Dec 00:00 local time (next year after 26 Dec); step 3 shows "(noch x Tage)" until the deadline 22 Dec 2026.
- Budget "max. €20–30" everywhere. Label text in the confirmation "Nr. {code}" / "No. {code}" + "Wishing Tree 2026", no copy button — the gift is never on a label, in the PDF or in the copy text.
- Confirmation has exactly three steps; no "on its way", no calendar reminder, no tracking field, nothing inside the gift.
- Release: button at the bottom opens "Bist du sicher?"; a donor on another device opens their reservation with wish + email (server-side check in `manage`, 5 tries, never expose emails); allowed while today ≤ release_until (20 Dec 2026), hidden afterwards; the function refuses too.
- Delivery: "organiser" = hand-over in person to Anika (Bert Haanstrakade 132, 1087DN Amsterdam) or "direct" = post to Friedensdorf International, Lanterstraße 21, 46539 Dinslaken, Deutschland (collection point); "Doch lieber …?" / "Would you rather …?" switches it on the same row.
- Privacy: short notice overlay (spec "Footer and privacy short info") opened from the footer and from the link in every consent line; the open form stays intact. Wish pop-up shows "Zum Schutz der Kinder ohne Namen – nur mit Nummer."
- Payment reference and label name: "Wishing Tree 2026" on both the DE and EN page. Donation reports carry no amount; repeats count.
- Deadline passed: reserving closed, personal links still open. All granted: new headline + thank-you box with donate button. Music only after a tap: Jingle Bells → Deck the Halls → Stille Nacht → walk-up → loop, samples from /piano.

Out of scope — do not build: organiser UI of any kind (Tool B); other campaigns or organisers; on-its-way status, tracking numbers, calendar reminders; automatic reminder emails (the reminder is sent by hand) and any organiser email other than the release notice; symbolic gifts with amounts; online payment; donor accounts; labels inside the gift or the gift on the label; second-hand option; company branding; CAPTCHA/Cloudflare.

## Reference Docs
- docs/product-spec.md — full screens, copy, logic, arms, acceptance criteria
- docs/reference/ — prototype.html, ui-text-de-en.md, copy-de-en.md, screenshots, piano/, README.md (allowed differences)
- docs/supabase-setup.md — schema source of truth (created in session 1)
- docs/access-matrix.md — read before writing any RLS or function access logic (short form: anon rules only)
- docs/user-stories.md — read before changing a screen; every acceptance line is a test
PROGRESS.md in the root is read at every session start.
