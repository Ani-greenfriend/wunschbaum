-- Bug found by testing immediately after the previous migration: raising an
-- exception for a wrong-email attempt rolled back that same call's own
-- UPDATE of claim_attempts/claim_attempts_at, so attempts were never
-- actually counted and the rate limit never engaged. Fix: never raise for a
-- normal business outcome (wrong email, rate-limited, not found) — always
-- return jsonb with ok/error so a committed UPDATE can never be undone by
-- the statement's own result. RAISE stays only for malformed input, which
-- never needs to persist an attempt.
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
    return jsonb_build_object('ok', false, 'error', 'invalid');
  end if;

  select * into v_wish from public.wishes w where w.code = p_code;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'invalid');
  end if;

  select * into v_res from public.reservations r
   where r.wish_id = v_wish.id and r.status = 'reserved'
   for update;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'invalid');
  end if;

  v_attempts := v_res.claim_attempts;
  if v_res.claim_attempts_at is null or now() - v_res.claim_attempts_at > interval '1 hour' then
    v_attempts := 0;
  end if;
  if v_attempts >= 5 then
    return jsonb_build_object('ok', false, 'error', 'too_many_attempts');
  end if;

  if lower(trim(v_res.donor_email)) <> lower(trim(p_email)) then
    update public.reservations
       set claim_attempts = v_attempts + 1, claim_attempts_at = now()
     where id = v_res.id;
    return jsonb_build_object('ok', false, 'error', 'invalid');
  end if;

  update public.reservations
     set manage_token_hash = p_new_token_hash, claim_attempts = 0, claim_attempts_at = null
   where id = v_res.id;

  select release_until into v_release_until from public.campaign limit 1;

  return jsonb_build_object(
    'ok', true,
    'reservation', jsonb_build_object(
      'code', v_wish.code, 'gift', v_wish.gift, 'gift_en', v_wish.gift_en,
      'gender', v_wish.gender, 'age', v_wish.age,
      'delivery', v_res.delivery, 'lang', v_res.lang, 'status', 'reserved',
      'can_release', ((now() at time zone 'Europe/Berlin')::date <= v_release_until)
    )
  );
end;
$$;
