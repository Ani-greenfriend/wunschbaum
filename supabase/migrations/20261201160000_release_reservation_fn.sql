-- release_reservation: one atomic step for a donor's release through the `manage` Netlify function
-- (access-matrix §6 #4 and #5b). Writes the releases row, then clears the reservation.
-- SECURITY INVOKER: only service_role (the manage function's secret key) may execute it.
create or replace function public.release_reservation(p_token_hash text)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_until date;
  v_res   public.reservations%rowtype;
  v_wish  public.wishes%rowtype;
begin
  if p_token_hash is null or p_token_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'not_found' using errcode = 'P0002';
  end if;

  select c.release_until into v_until from public.campaign c limit 1;
  if v_until is null or (now() at time zone 'Europe/Berlin')::date > v_until then
    raise exception 'release_closed' using errcode = 'P0001';
  end if;

  select * into v_res from public.reservations r
   where r.manage_token_hash = p_token_hash and r.status = 'reserved'
   for update;
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;

  select * into v_wish from public.wishes w where w.id = v_res.wish_id;

  insert into public.releases (wish_id, code, gift, donor_name, donor_email, delivery)
  values (v_wish.id, v_wish.code, v_wish.gift, v_res.donor_name, v_res.donor_email, v_res.delivery);

  update public.reservations
     set status = 'released', donor_name = null, donor_email = null, manage_token_hash = null
   where id = v_res.id;

  return jsonb_build_object(
    'code', v_wish.code, 'gift', v_wish.gift,
    'donor_name', v_res.donor_name, 'donor_email', v_res.donor_email,
    'delivery', v_res.delivery
  );
end;
$$;

revoke execute on function public.release_reservation(text) from public, anon, authenticated;
grant execute on function public.release_reservation(text) to service_role;
