# Access Matrix — Wunschbaum (Tool A, public Wishing Tree)

**Written against:** product-spec.md v1.2 · supabase-setup.md as of not yet created — short run (updated)
**Population pattern:** P1 public, stays anonymous
**Date:** 1 December 2026 (v1.1: 30 November 2026; v1.0: 16 November 2026)
**Author:** Anika Lerch
**Status:** Confirmed
**Companion file:** user-stories.md

> The source of truth for who may do what. The Project Governor lifts Section 7 into
> CLAUDE.md. Claude Code builds every line of Section 6 with the mechanism that line names
> (an RLS policy, a trigger, a narrow function, a bucket policy, a server function, or the
> screen). The handover ships this file unchanged. Section 6 of product-spec.md points here
> and holds no grid of its own.
>
> Every cell names a real table and one of the seven actions. A screen or route is never a
> cell; screen refusals live in user-stories.md and are enforced through the tables behind
> the screen. Export never exceeds read.

---

## 1. The matrix

Legend: `yes` = all rows · `own` = rows the role owns (definition in Section 2) · `no` =
refused, in the database, not only in the screen · `—` = not applicable to this table.

> **Short form.** Written before the database exists; nobody logs in to this tool, ever
> (P1). The only column is `anon`, the public visitor with no login. **No anon policy and
> no anon table grant exists on any table.** Every public action goes through one of four
> server functions (Netlify Functions in this repo, holding the secret key): `tree` (read
> the public projection), `reserve` (create a reservation), `manage` (the token holder's
> narrow changes to their one reservation) and `pledge` (create a donation report). A
> function holding the secret key bypasses RLS, so for its path **the function is the
> rule**: it validates every input and does exactly the one thing named below.
>
> **This tool deviates from the plain write-only pattern in two named ways, both through
> functions, never through table access:** (1) the page must show the wishes and whether
> each is taken, so `tree` returns a fixed public projection; (2) a donor changes their own
> reservation through the personal link, so `manage` performs a fixed set of transitions on
> the one row whose token hash matches. Nothing else is reachable.
>
> The organiser (Tool B, later) is added by the full run as columns beside `anon`. Until
> Tool B exists, the organiser works in the Supabase dashboard as platform owner.

Actions are always these seven, in this order: create, read, update, change state, delete,
export, maintain lists.

### reservations

| Action | anon (no login) |
|---|---|
| create | yes — **through `reserve` only**: honeypot empty and fill time ≥ 3 s (no CAPTCHA — organiser's decision), body ≤ 10 KB, every field validated, one row, status `reserved`; refused if the wish already has an active reservation (database uniqueness) or the deadline has passed |
| read | no — not the table. `tree` exposes only "taken: yes/no" per wish and the count; `manage` returns the one row whose token hash matches, to the token holder |
| update (while not final) | own-by-token — **through `manage` only**: `delivery` (until the deadline); nothing else |
| update (final) | no |
| change state → released | own-by-token — **through `manage` only**, and only while today ≤ `campaign.release_until` (20 Dec 2026, Europe/Berlin); clears `donor_name`, `donor_email`, `manage_token_hash` in the same step |
| change state → received (final) | no (organiser only: dashboard now, Tool B later) |
| anonymise | no (organiser only) |
| delete | no |
| export | no |

### wishes

| Action | anon (no login) |
|---|---|
| create | no |
| read | no — not the table. `tree` returns the public projection: `code`, `gift`, `gift_en`, `gender`, `age`, and a computed `taken` flag (`hint` is never returned) |
| update / change state | no |
| delete | no |
| export | no |
| maintain lists | no |

### campaign

| Action | anon (no login) |
|---|---|
| create / update | no |
| read | no — not the table. `tree` returns the public fields: org name, organiser name, contact email, titles, phone, WhatsApp, org URL, texts (DE/EN), deadline, release_until, budget label, label name, both addresses, bank details, payment references (DE/EN) |
| delete | no |

### pledges

| Action | anon (no login) |
|---|---|
| create | yes — **through `pledge` only**: honeypot empty and fill time ≥ 3 s, body ≤ 10 KB, optional name/email validated, consent required if either is given, one row |
| read | no — `tree` exposes only the count |
| update / change state | no |
| delete | no |
| export | no |

### releases

| Action | anon (no login) |
|---|---|
| create | only as a side effect of a donor release **through `manage`** (one row: wish, code, gift, donor name/email copied from the reservation, delivery, released_at, seen = false) |
| read / update / delete / export | no — the organiser reads it and ticks `seen` in the Supabase dashboard (Tool B later) |

### profiles

Not created by this short run beyond what the Governor seeds as login-ready (the spec names
a login target for Tool B). anon: no access of any kind.

### storage buckets

None. The tool stores no files (the PDF label is generated in the browser).

---

## 2. Ownership

- **reservations**: a row belongs to whoever holds its personal-link token; the database
  stores only the token's hash, and `manage` acts on the single row whose hash matches.
  Ownership never changes. `created_by` stays empty (no login). After release the token
  hash is cleared and the row belongs to nobody.
- **wishes, campaign**: belong to the organiser; set up by the platform owner (seed now,
  Tool B later).
- **pledges**: belong to nobody once submitted; not readable or changeable from the public side.

---

## 3. The people

| Role | Named first holder | Layer | Screens |
|---|---|---|---|
| anon | — (the public visitor, no name) | public, no login | tree/list, wish modal, confirmation view (own tag or `/r/<token>`), donation modal |
| platform owner | Anika Lerch | outside the app | Supabase and Netlify dashboards |

Not yet — nobody logs in to this tool. The login target for Tool B is recorded in the spec:
Organiser — Anika Lerch, anikalerch@greenfriend.org. The full run adds that column beside `anon`.

Stack: one database for both tools; this matrix is the canonical one and lives in this repo.

---

## 4. Exceptions (column-level, not built at the access stage)

Not yet — nobody logs in. (The public projection in `tree` already omits every personal
column; no column-level rule is needed for the anonymous path.)

---

## 5. Schema delta

Not yet — nobody logs in. The Governor seeds the login-ready columns (`created_by` nullable,
`status`, `created_at`, `updated_by`, `updated_at`, and `profiles` because the spec names a
login target) from day one. Additionally required by this matrix from day one:

| Table | Add | Why |
|---|---|---|
| reservations | `manage_token_hash` (unique), `email_status` (sent / failed / skipped + error), `consent_at`; a partial unique index on `wish_id` where `status` ≠ `released`. **No `sent_at` and no `on_its_way` status** (removed in spec v1.1) | one active reservation per wish; token-only access |
| campaign | `release_until` (date) | release cut-off checked by `manage` |

---

## 6. Policy plan (short form)

| # | Table | Action | Role | Rule in words | Mechanism | Test |
|---|---|---|---|---|---|---|
| 1 | every table | any | anon | nothing: no policy and no table grant on campaign, wishes, reservations, pledges, releases, profiles | none (default deny) | with the publishable key and no session, a direct REST read or insert on each table returns a permission error |
| 2 | campaign, wishes, reservations, pledges | read (public projection) | anon | `tree` returns only the listed public fields, the computed `taken` flag per wish, and the counts; never donor names, emails, token hashes, wish hints | server function `tree` | the `tree` response contains no `donor_` field, no token hash, no `hint` |
| 3 | reservations | create | anon | `reserve` writes nothing if the honeypot field is filled or the form was sent within 3 seconds, refuses a body over 10 KB, validates every field, refuses a passed deadline, inserts one row; a second active reservation for the same wish is refused by the partial unique index | server function `reserve` + unique index | filled honeypot → nothing written; two simultaneous calls for one wish → exactly one row |
| 4 | reservations | update / change state | anon (token holder) | `manage` hashes the presented token, finds exactly one row with status `reserved`, returns it with its wish, and allows only: change `delivery` (until the deadline), release (only while today ≤ `release_until`; status `released`; `donor_name`, `donor_email`, `manage_token_hash` cleared); any other field or status is refused | server function `manage` | wrong token → "link not valid", nothing returned; a `received` row cannot be changed; trying to set `received` is refused; release on 21 December is refused |
| 4b | reservations | read / change state, by wish + email instead of token (added 2 Dec 2026, spec "Open your reservation with your email") | anon (no token yet) | `manage` action `claim`: takes a wish code and an email, never a token; looks up the one `reserved` row for that wish, compares `lower(trim(donor_email))` to the given email; a match rotates `manage_token_hash` to a token the function generates and hands back, after which the caller uses it exactly like a personal link; a mismatch increments `claim_attempts` (reset hourly) and is refused the same way regardless of why; `claim_attempts ≥ 5` in the last hour is refused before any comparison. Rate limit is per reservation, never per IP (Hard Rule: IP is never stored or logged) | server function `manage` + DB function `claim_reservation` | wrong email → generic "doesn't match", no row returned, no email revealed; 6th attempt inside an hour → `too_many_attempts` even with the correct email; correct email → a fresh token, same shape as `manage`'s `get` |
| 5 | pledges | create | anon | `pledge` applies the same honeypot and fill-time check, size limit, validates optional name/email, requires consent if either is filled, inserts one row | server function `pledge` | filled honeypot → nothing written; name without consent → refused |
| 5b | releases | create | anon (token holder) | `manage`, when it performs a valid release, first inserts one releases row copied from the reservation, then clears the reservation; nothing else writes it | server function `manage` | release via a valid token → one releases row with seen=false; no token → nothing |
| 6 | every table | delete | everyone | no policy; no function deletes | none (default deny) | no delete works through any path |

---

## 7. Hard rules for CLAUDE.md (the Governor lifts these verbatim)

1. The refusal happens in the database, or in a server function that holds the secret key
   and checks every request itself; never only in the screen. A hidden button is not a rule.
   RLS is enabled on every table and never disabled to make something work. `anon` has no
   policy and no table grant on any table; the public page reads only through `tree` and
   writes only through `reserve`, `manage` and `pledge`. A function that holds the secret
   key bypasses RLS, so for its path the function is the rule: it validates every input and
   does exactly its one job.
2. No user can change their own `role`, `is_admin` or `active` through the app; a trigger
   refuses it. Those are set from the Supabase dashboard by the platform owner. (Applies from
   Tool B on; nobody logs in to this tool.)
3. A reservation in its final state (`received`) is frozen for everyone, the organiser
   included, except anonymisation. The token holder's changes stop at `received`.
4. Nothing is deleted through the app. A released reservation stays as a row with its
   personal fields cleared. A GDPR erasure request is actioned by the organiser as
   anonymisation of the personal fields (row and status kept) and logged. On 31 January 2027
   all donor names and emails in reservations and pledges are anonymised (handover runbook).
   Copies already exported or emailed are outside the tool.
5. Every record table carries `created_by`, `created_at`, `updated_by`, `updated_at`; the
   main record (reservations) gets its history table when the full run adds the login.

---

## 8. Handover paragraph (for the handover package, plain language)

The Wunschbaum has one kind of user on its public page: the visitor, who never logs in. A
visitor can see the wishes and which are taken, reserve one wish (protected by a hidden bot trap rather than a CAPTCHA — the organiser
chose no extra accounts — and a wish can only ever be reserved once), report a money donation, and, with the personal
link (kept in their browser and sent by email), see their own reservation, change its delivery way, or release it until 20 December. A visitor can never read anyone's name or email, and the browser has
no direct access to the database at all: everything goes through four small server
functions that check every request. Nothing is ever deleted; a released reservation keeps
its row with the personal details removed. There is no rate limit and no CAPTCHA; the organiser
releases any fake reservation in the dashboard. The organiser (Anika Lerch) works in the Supabase dashboard until the
management tool (Tool B) exists. The Supabase and Netlify accounts are held by Anika Lerch
personally.
