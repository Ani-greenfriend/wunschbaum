# User Stories — Wunschbaum (Tool A, public Wishing Tree)

**Written against:** product-spec.md v1.2 · supabase-setup.md as of not yet created — short run
**Date:** 1 December 2026 (v1.1: 30 November 2026; v1.0: 16 November 2026)
**Author:** Anika Lerch
**Status:** Confirmed
**Population pattern:** P1, as in access-matrix.md
**Companion file:** access-matrix.md (every story below cites exactly one cell of it: `[table · action · role]`, one of the seven actions; a story that needs two cells is two stories)

> Read by the Project Governor and by Claude Code. Each acceptance line is a test. Stories
> whose cell is `no` are refusal tests and are as important as the others.

---

## The people

| Role | Named first holder | Layer | Opens |
|---|---|---|---|
| anon | — the public visitor, no name | public, no login | tree/list, wish modal, confirmation view (own tag or `/r/<token>`), donation modal |
| platform owner | Anika Lerch | outside the app | Supabase and Netlify dashboards |

Nobody logs in to this tool. The organiser's login belongs to Tool B; the full run adds it.

---

## Stories by role and screen

### anon — tree / list

- **As a visitor, I see every wish and whether it is taken, so that I can pick an open one.** `[wishes · read · anon]` (through `tree` only)
  Acceptance: the tree shows each tag with number, wish, girl/boy and age ("Junge · 10 Jahre"); taken tags are gold. The `tree` response contains no donor name, email, token hash or wish hint.
- **As a visitor, I cannot read the tables directly, so that nothing personal leaks.** `[reservations · read · anon]` (= no)
  Acceptance: a direct REST read on reservations with the publishable key and no session returns a permission error, not an empty list.

### anon — wish modal

- **As a visitor, I reserve one open wish with my name, email, consent and delivery way, so that nobody else buys the same gift.** `[reservations · create · anon]` (through `reserve` only)
  Acceptance: the form sends to `reserve`; with valid fields one row exists with status `reserved`; the tag turns gold for everyone; a submission with the hidden honeypot field filled, or sent within 3 seconds of opening, writes nothing.
- **As a visitor, I cannot reserve a wish someone else already holds, so that one child gets one gift.** `[reservations · create · anon]` (refusal branch)
  Acceptance: two simultaneous reserve calls for the same wish produce exactly one row; the second visitor sees "someone was faster".

### anon (holding the personal link) — confirmation / manage view

- **As a donor, I reopen my reservation by tapping my own gold tag or opening my personal link, so that I can see the three steps and my label again.** `[reservations · read · anon]` (own-by-token, through `manage` only)
  Acceptance: tapping my "DEINER" tag (token stored in this browser) or opening `/r/<token>` shows the confirmation for my reservation only.
- **As a donor with my personal link, I change my delivery way, so that my plan can change.** `[reservations · update · anon]` (through `manage` only)
  Acceptance: the change is saved and shown on the confirmation and in the label.
- **As a donor with my personal link, I release my reservation until 20 December, after confirming "Bist du sicher?", so that the wish goes back on the tree.** `[reservations · change state · anon]` (released, through `manage` only)
  Acceptance: the link under the title and the button at the bottom both open the confirmation box; "Nein, behalten" changes nothing; "Ja, aufheben" makes the tag open again; the row remains with status `released` and empty name, email and token hash; the old link no longer opens anything.
- **As a donor, I cannot release my reservation after 20 December, so that the organiser can rely on the gifts.** `[reservations · change state · anon]` (= no after release_until)
  Acceptance: from 21 December the release controls are hidden and a direct call to `manage` to release is refused.
- **As a visitor, I cannot change any reservation without its link, so that nobody tampers with someone else's gift.** `[reservations · update · anon]` (= no without token)
  Acceptance: a wrong or made-up token shows "link not valid" and returns nothing.
- **As a donor, I cannot change my reservation once the organiser has marked it received, so that the record stays true.** `[reservations · update (final) · anon]` (= no)
  Acceptance: after `received`, the manage view is read-only and `manage` refuses every change.

### anon — donation modal

- **As a visitor, I report that I donated money, optionally with my name and email, so that the organiser sees how many took part.** `[pledges · create · anon]` (through `pledge` only)
  Acceptance: the counter goes up by one; a name or email without consent is refused; a filled honeypot → nothing written.
- **As a visitor, I cannot see who else donated, so that donors stay private.** `[pledges · read · anon]` (= no)
  Acceptance: only the number of donations is shown; a direct REST read on pledges returns a permission error.

---

## Stories that are refusals (collected)

| # | Who | Tries | Result | Cell |
|---|---|---|---|---|
| 1 | a visitor | read reservations, pledges, wishes or campaign directly via the API | permission error | `[reservations · read · anon]` |
| 2 | a visitor | insert into any table directly via the API | permission error | `[reservations · create · anon]` (direct path) |
| 3 | a bot | reserve with the honeypot filled or within 3 seconds | nothing written by `reserve` | `[reservations · create · anon]` |
| 4 | a visitor | reserve a wish already reserved | refused; exactly one row | `[reservations · create · anon]` |
| 5 | a visitor | change a reservation with a wrong token | "link not valid", nothing returned | `[reservations · update · anon]` |
| 6 | a donor | change a `received` reservation | refused | `[reservations · update (final) · anon]` |
| 7 | a donor | set their own reservation to `received` | refused | `[reservations · change state · anon]` |
| 8 | a donor | release after 20 December | refused by `manage` | `[reservations · change state · anon]` |
| 9 | anyone | delete any row | no delete anywhere | `[reservations · delete · anon]` |

---

## Later list (not this version)

- Organiser column (Tool B, full run): read all reservations and donors, copy donor emails for the reminder, set `received`, release, anonymise, edit wishes and campaign texts, CSV export.
- History table on reservations, added with the login in Tool B.
