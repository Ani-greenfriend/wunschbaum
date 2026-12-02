-- Spec "Open your reservation with your email" (added 2 Dec 2026): a donor on
-- another device opens their reservation by wish code + the email they
-- reserved with. The check runs only in this function, server-side, never by
-- comparing a hash in the browser. Rate limit: 5 wrong attempts per
-- reservation, then refused for an hour (never keyed by IP — Hard Rule says
-- the visitor's IP is never stored or logged).
alter table public.reservations
  add column claim_attempts integer not null default 0,
  add column claim_attempts_at timestamptz;

create or replace function public.claim_reservation(p_code text, p_email text, p_new_token_hash text)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_wish          public.wishes%rowtype;
  v_res           public.reservations%rowtype;
  v_release_until date;
  v_attempts      integer;
begin
  if p_code !~ '^[0-9]{3}$' or p_new_token_hash !~ '^[0-9a-f]{64}$' or p_email is null or length(trim(p_email)) = 0 then
    raise exception 'invalid' using errcode = 'P0002';
  end if;

  select * into v_wish from public.wishes w where w.code = p_code;
  if not found then
    raise exception 'invalid' using errcode = 'P0002';
  end if;

  select * into v_res from public.reservations r
   where r.wish_id = v_wish.id and r.status = 'reserved'
   for update;
  if not found then
    raise exception 'invalid' using errcode = 'P0002';
  end if;

  v_attempts := v_res.claim_attempts;
  if v_res.claim_attempts_at is null or now() - v_res.claim_attempts_at > interval '1 hour' then
    v_attempts := 0;
  end if;
  if v_attempts >= 5 then
    raise exception 'too_many_attempts' using errcode = 'P0003';
  end if;

  if lower(trim(v_res.donor_email)) <> lower(trim(p_email)) then
    update public.reservations
       set claim_attempts = v_attempts + 1, claim_attempts_at = now()
     where id = v_res.id;
    raise exception 'invalid' using errcode = 'P0002';
  end if;

  update public.reservations
     set manage_token_hash = p_new_token_hash, claim_attempts = 0, claim_attempts_at = null
   where id = v_res.id;

  select release_until into v_release_until from public.campaign limit 1;

  return jsonb_build_object(
    'code', v_wish.code, 'gift', v_wish.gift, 'gift_en', v_wish.gift_en,
    'gender', v_wish.gender, 'age', v_wish.age,
    'delivery', v_res.delivery, 'lang', v_res.lang, 'status', 'reserved',
    'can_release', ((now() at time zone 'Europe/Berlin')::date <= v_release_until)
  );
end;
$$;

revoke execute on function public.claim_reservation(text, text, text) from public, anon, authenticated;
grant execute on function public.claim_reservation(text, text, text) to service_role;
