# Supabase setup — Wunschbaum (Tool A, canonical for the anika-wunschbaum stack)

> Schema source of truth. Updated at every save point that touches the database.
> Tool B's repo keeps a copy and must refresh it after every change here.

## 1. Header

| | |
|---|---|
| Project name | anika-wunschbaum |
| Ref | rnguyidrbajqpmqyosgt |
| URL | https://rnguyidrbajqpmqyosgt.supabase.co |
| Region | EU — Frankfurt (eu-central-1) |
| Plan | Free (no backups → weekly CSV export by the organiser; pauses after ~1 week idle → restore in the dashboard) |
| Organisation | Ani-greenfriend's Org |
| Population pattern | P1 — public, stays anonymous (nobody logs in to Tool A) |
| Key system | New API keys: publishable `sb_publishable_…` (browser, not used for table access), secret `sb_secret_…` (Netlify Functions only) |

## 2. Tables

Every table also has: `created_by uuid → profiles.id` (nullable), `created_at timestamptz default now()`, `updated_by uuid → profiles.id` (nullable), `updated_at timestamptz default now()` (kept current by a trigger). Primary keys are `id uuid default gen_random_uuid()`.

### campaign — exactly one row
| Field | Type | Constraint / default |
|---|---|---|
| singleton | boolean | not null, default true, unique, check = true (forces one row) |
| org_name, organiser_name, organiser_email | text | not null |
| org_url, organiser_phone, organiser_whatsapp | text | nullable; phone/WhatsApp stored as display text ("+31 6 1952 3678"), links derived from the digits |
| title_en, title_de, label_name_de, label_name_en | text | not null |
| why_en, why_de, for_whom_en, for_whom_de | text | not null; for_whom paragraphs split by a blank line, `## ` starts a gold subheading |
| deadline, release_until | date | not null (2026-12-22, 2026-12-20) |
| budget_label | text | not null ("€20–30") |
| address_organiser | text | not null |
| address_direct, bank_details | text | not null; lines separated by `\n` |
| payment_reference_en, payment_reference_de | text | not null |
| status | text | not null, default 'active' |

### wishes
| Field | Type | Constraint / default |
|---|---|---|
| code | text | not null, unique, check `^[0-9]{3}$` |
| gift | text | not null (DE) |
| gift_en | text | nullable (EN; falls back to gift) |
| gender | text | check in ('girl','boy') or null |
| age | integer | check 0–30, nullable |
| hint | text | nullable, never public |
| link | text | nullable; gift-idea URL, inspiration only, shown to anon via `tree` (added 2 Dec 2026) |
| status | text | not null, default 'active' |

### reservations
| Field | Type | Constraint / default |
|---|---|---|
| wish_id | uuid | not null, FK → wishes.id |
| donor_name, donor_email | text | nullable (emptied on release / anonymisation) |
| consent_at | timestamptz | not null |
| delivery | text | not null, check in ('organiser','direct') |
| lang | text | not null, check in ('de','en') |
| status | text | not null, default 'reserved', check in ('reserved','received','released') |
| manage_token_hash | text | unique, nullable (SHA-256 hex of the personal-link token; emptied on release) |
| email_status | text | check in ('sent','failed','skipped'), nullable |
| email_error | text | nullable |
| claim_attempts | integer | not null, default 0 — wrong "open with your email" guesses this hour (added 2 Dec 2026) |
| claim_attempts_at | timestamptz | nullable — when the current hourly window started (added 2 Dec 2026) |
| index | `reservations_one_active_per_wish` | UNIQUE (wish_id) WHERE status <> 'released' — decides who wins a wish |

### pledges
Table comment (shown in the dashboard): "Spenden über den Spendenknopf". **Do not rename tables or columns in the dashboard** — the functions use these names; a rename takes the page offline.

| Field | Type | Constraint / default |
|---|---|---|
| donor_name, donor_email | text | nullable |
| consent_at | timestamptz | nullable; check: required when name or email is given |
| status | text | not null, default 'reported' |

### releases
| Field | Type | Constraint / default |
|---|---|---|
| wish_id | uuid | not null, FK → wishes.id |
| code, gift | text | not null |
| donor_name, donor_email, delivery | text | nullable |
| released_at | timestamptz | not null, default now() |
| seen | boolean | not null, default false |

### profiles (login-ready for Tool B; no Auth yet)
| Field | Type | Constraint / default |
|---|---|---|
| auth_user_id | uuid | unique, nullable (empty) |
| email | text | not null, unique |
| full_name, "function", role | text | nullable |
| is_admin | boolean | not null, default false |
| active | boolean | not null, default true |

Seed: one row — Anika Lerch, anikalerch@greenfriend.org, role 'organiser'.

## 3. Rules per table

| Table | anon | Mechanism | Matrix line |
|---|---|---|---|
| all six tables | no policy, no table grant (revoked at creation); RLS on | default deny | §6 #1, #6 |
| campaign, wishes (+ counts from reservations, pledges) | read only the public projection | Netlify function `tree` (/api/tree, GET) | §6 #2 |
| reservations | create one row | Netlify function `reserve` (/api/reserve) + partial unique index | §6 #3 |
| reservations | token holder: change delivery (until deadline), release (until release_until, Europe/Berlin) | Netlify function `manage` (/api/manage; actions get, delivery, release) | §6 #4 |
| pledges | create one row | Netlify function `pledge` (/api/pledge) | §6 #5 |
| releases | written as a side effect of a release | Netlify function `manage` → DB function `release_reservation` (one transaction) | §6 #5b |
| profiles | no access | default deny | §1 profiles |

Organiser: works in the Supabase dashboard as platform owner until Tool B exists.

## 4. Triggers

| Trigger | Table | Does |
|---|---|---|
| `<table>_updated_at` (BEFORE UPDATE, each row) | all six tables | sets `updated_at = now()` via `public.set_updated_at()` |

## 5. Functions

| Function | Security | Callable by | Checks first | Does |
|---|---|---|---|---|
| `public.set_updated_at()` | INVOKER, `search_path = ''` | triggers only (EXECUTE revoked from public, anon, authenticated) | — | sets `new.updated_at` |
| `public.release_reservation(p_token_hash text) → jsonb` | INVOKER, `search_path = ''`, schema-qualified | service_role only (the `manage` function); EXECUTE revoked from public, anon, authenticated | hash format; today (Europe/Berlin) ≤ campaign.release_until else `release_closed`; one row with that hash and status `reserved` (locked FOR UPDATE) else `not_found` | inserts one releases row (wish, code, gift, donor name/email, delivery, seen=false), then sets status `released` and clears donor_name, donor_email, manage_token_hash; returns code, gift, donor name/email, delivery for the organiser notice |
| `public.claim_reservation(p_code text, p_email text, p_new_token_hash text) → jsonb` | INVOKER, `search_path = ''`, schema-qualified | service_role only (the `manage` function, action `claim`); EXECUTE revoked from public, anon, authenticated | code/hash format; one wish with that code; one reservation for it with status `reserved` (locked FOR UPDATE); its `claim_attempts` (reset to 0 if `claim_attempts_at` is over an hour old) `< 5` else returns `{ok:false,error:'too_many_attempts'}`; `lower(trim(donor_email)) = lower(trim(p_email))` else bumps `claim_attempts`/`claim_attempts_at` and returns `{ok:false,error:'invalid'}` | on a match, sets `manage_token_hash` to the caller's fresh token hash and clears the attempt counter; returns `{ok:true, reservation:{...}}`, the same shape `manage`'s `get`/`delivery` actions return, so the browser can treat it exactly like opening a personal link. Every non-input-format outcome (wrong email, rate-limited, not found) returns jsonb rather than raising — a first version raised `invalid`/`too_many_attempts` for the wrong-email case, which rolled back that same call's own `claim_attempts` UPDATE along with the exception, so attempts were silently never counted; fixed same session (`20261202144701_fix_claim_reservation_no_rollback.sql`) before anything used it live. Rate limit is per reservation, not per IP or browser — CLAUDE.md's Hard Rule says the visitor's IP is never stored or logged, so there is nothing else to key it on; this is also the more correct property, since it caps guesses against the secret (the email) regardless of who is guessing. |

## 6. Buckets

None.

## 7. Auth

None yet (P1). Tool B adds the organiser login.

## 8. Environment variable names (never values)

Verified in Netlify (project wishing-tree-2026) on 1 Dec 2026 — the Supabase extension is connected to anika-wunschbaum, no prefix:
- SUPABASE_DATABASE_URL — project URL — Netlify Functions
- SUPABASE_SERVICE_ROLE_KEY — secret key — Netlify Functions only
- SUPABASE_ANON_KEY — publishable key — not used (the browser never reads a table)
- SUPABASE_JWT_SECRET — written by the extension — not used (no Auth)
Added by hand: EMAIL_FROM, EMAIL_REPLY_TO, PUBLIC_SITE_URL (https://wishing-tree-2026.netlify.app). Still missing: RESEND_API_KEY (when greenfriend.org is verified in Resend).
No VITE_ Supabase variables: the frontend talks only to /.netlify/functions/*.
Key format: legacy JWT keys (`eyJ…`) — the extension wrote the legacy service_role/anon keys. Works; rotating to the new `sb_secret_…` key is on the Backlog. No publishable key pasted by hand: the browser uses no Supabase key.

## 9. Notes and flags

- Advisor "RLS enabled, no policy" (INFO) on all six tables is intended: default deny, all access through the Netlify functions.
- Seed: `node scripts/seed.mjs` prints idempotent SQL (campaign from docs/reference/copy-de-en.md, wishes from wishes.csv — 41 at launch, 61 since 10 Dec 2026); applied 1 Dec 2026 via execute_sql. Re-running it updates texts and wishes and never touches reservations or pledges.
- Retention: on 31 January 2027 anonymise donor_name, donor_email (and manage_token_hash) in reservations, pledges and releases (manual runbook step).

- Refusal test 1 Dec 2026 (SQL as role `anon`, same role as REST with the publishable key): select, insert, delete on all six tables → 42501 permission denied; `release_reservation` → 42501. Direct REST from the build container is blocked by its network policy; repeat over REST once live.
- Release test 1 Dec 2026 (rolled back): second active reservation on one wish → unique_violation; release → releases row written, reservation cleared; second release → not_found.

- 1 Dec 2026: organiser's live test rows (2 reservations, 1 release, 1 pledge, 18:16–18:20 UTC) deleted via execute_sql (data fix); tables empty, 41 wishes.

- Release-token security re-check 2 Dec 2026, per the builder's request. The build container's network policy still blocks `*.netlify.app` and `*.supabase.co` directly (confirmed again via verbose curl: `CONNECT tunnel failed, response 403`), so the real HTTP endpoint couldn't be curled from here — tested the equivalent property directly against the database instead: (1) `select grantee from information_schema.role_routine_grants where routine_name='release_reservation'` → only `service_role`/`postgres`, never `anon`/`authenticated`/`public`; (2) created one throwaway test reservation (donor "Security Test", deleted again immediately after), called `release_reservation` with a wrong/guessed token hash first → `P0002 not_found`, nothing changed; then with the correct token hash → released normally (releases row written, reservation cleared); test reservation and its releases row deleted afterward, tables back to empty. Confirms: only the exact token a donor holds can ever release their reservation, and the function is unreachable to anon even with a correct guess if called any other way than through `manage`. Still recommended: once the site is live, repeat the same wrong/correct-token check as an actual `curl` against `/api/manage` from a machine that can reach the internet (release is a POST with `{"token":"...","action":"release"}`; a wrong token should come back 404 `invalid_link`).

- `claim_reservation` test 2 Dec 2026, same throwaway-reservation approach (donor "Claim Test" on a test wish, deleted after): a wrong email returned `{ok:false,error:'invalid'}` without touching `manage_token_hash`; the correct email (sent with mismatched case and surrounding whitespace, to check the `lower(trim(...))` compare) rotated the token to the caller's fresh hash and reset the attempt counter. First pass of this test caught the rollback bug noted above — 5 wrong attempts in a row left `claim_attempts` at 0 instead of 5, because the function raised an exception on mismatch and the attempt-counting UPDATE in that same call rolled back with it. After the fix: 5 wrong attempts correctly brought `claim_attempts` to 5, and a 6th call with the *correct* email was refused `too_many_attempts` rather than succeeding — confirming the rate limit holds even once the right email is known. Test reservation deleted afterward, tables back to empty.

## 10. Change log

| Date | Migration file | What |
|---|---|---|
| 2026-12-01 | 20261201140000_create_core_schema.sql | profiles, campaign, wishes, reservations, pledges, releases; RLS on all; anon grants revoked; partial unique index; updated_at triggers; organiser profile seed |
| 2026-12-01 | (data, scripts/seed.mjs) | campaign row + 41 wishes seeded |
| 2026-12-01 | 20261201160000_release_reservation_fn.sql | release_reservation(p_token_hash) for the manage function; service_role only |
| 2026-12-01 | 20261201183000_restore_pledges_name.sql | dashboard rename pledges → "Spende" (18:19) broke tree and pledge; name restored, description kept as table comment |
| 2026-12-02 | 20261202075133_add_wishes_link_column.sql | wishes gains `link` (nullable, gift-idea URL) — spec v1.2's "Gift idea links" |
| 2026-12-02 | (data, scripts/seed.mjs) | wishes re-seeded with each row's link; campaign re-seeded with corrected org_name ("Friedensdorf International", was "Friedensdorf Oberhausen") and other copy-de-en.md text |
| 2026-12-02 | 20261202134816_claim_reservation_by_email.sql | reservations gains `claim_attempts`/`claim_attempts_at`; new function `claim_reservation` for spec v1.2's "Open your reservation with your email" |
| 2026-12-02 | 20261202144701_fix_claim_reservation_no_rollback.sql | `claim_reservation` no longer raises for a wrong email or rate limit — it rolled back its own attempt-counter update; returns jsonb instead |
| 2026-12-02 | (data, scripts/seed.mjs) | campaign re-seeded again: `address_direct` gains a trailing "Deutschland" line; `purposeText`/`purposeText_de` updated (shorter "um Kindern in einer schweren Zeit etwas zurückzugeben") |
| 2026-12-10 | (data, execute_sql INSERT) | 20 new wishes 042–061 inserted (INSERT only; no existing wish or reservation touched; organiser backup taken first); also appended to docs/wishes.csv so the seed reproduces them. Total 61 wishes, 40 granted |
