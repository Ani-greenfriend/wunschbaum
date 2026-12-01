-- The table was renamed to "Spende" in the dashboard on 1 Dec 2026 18:19, which broke the tree and
-- pledge functions. Restore the name the functions use; keep the organiser's description as the comment.
alter table public."Spende" rename to pledges;
comment on table public.pledges is 'Spenden über den Spendenknopf';
