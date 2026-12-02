-- Gift idea link (spec "Gift idea links", added 1 Dec 2026): optional, inspiration
-- only, shown as a link on the wish title in the pop-up and confirmation.
alter table public.wishes add column link text;
