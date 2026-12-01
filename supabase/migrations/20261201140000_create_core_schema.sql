-- Wunschbaum (Tool A) — core schema
-- Every table: RLS enabled at creation, no anon policy, anon's table grants revoked.
-- Access to these tables happens only through the Netlify functions (secret key):
-- tree, reserve, manage, pledge (docs/access-matrix.md §6).

-- updated_at helper (SECURITY INVOKER, fixed search_path)
create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
revoke execute on function public.set_updated_at() from public, anon, authenticated;

-- profiles (login-ready for Tool B; nobody logs in to Tool A)
create table public.profiles (
  id           uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique,
  email        text not null unique,
  full_name    text,
  "function"   text,
  role         text,
  is_admin     boolean not null default false,
  active       boolean not null default true,
  created_by   uuid references public.profiles(id),
  created_at   timestamptz not null default now(),
  updated_by   uuid references public.profiles(id),
  updated_at   timestamptz not null default now()
);
alter table public.profiles enable row level security;
revoke all on table public.profiles from anon;
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- campaign (exactly one row)
create table public.campaign (
  id                   uuid primary key default gen_random_uuid(),
  singleton            boolean not null default true unique check (singleton),
  org_name             text not null,
  org_url              text,
  organiser_name       text not null,
  organiser_email      text not null,
  organiser_phone      text,
  organiser_whatsapp   text,
  title_en             text not null,
  title_de             text not null,
  label_name_de        text not null,
  label_name_en        text not null,
  why_en               text not null,
  why_de               text not null,
  for_whom_en          text not null,
  for_whom_de          text not null,
  deadline             date not null,
  release_until        date not null,
  budget_label         text not null,
  address_organiser    text not null,
  address_direct       text not null,
  bank_details         text not null,
  payment_reference_en text not null,
  payment_reference_de text not null,
  status               text not null default 'active',
  created_by           uuid references public.profiles(id),
  created_at           timestamptz not null default now(),
  updated_by           uuid references public.profiles(id),
  updated_at           timestamptz not null default now()
);
alter table public.campaign enable row level security;
revoke all on table public.campaign from anon;
create trigger campaign_updated_at before update on public.campaign
  for each row execute function public.set_updated_at();

-- wishes
create table public.wishes (
  id         uuid primary key default gen_random_uuid(),
  code       text not null unique check (code ~ '^[0-9]{3}$'),
  gift       text not null,
  gift_en    text,
  gender     text check (gender in ('girl', 'boy')),
  age        integer check (age between 0 and 30),
  hint       text,
  status     text not null default 'active',
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id),
  updated_at timestamptz not null default now()
);
alter table public.wishes enable row level security;
revoke all on table public.wishes from anon;
create trigger wishes_updated_at before update on public.wishes
  for each row execute function public.set_updated_at();

-- reservations
create table public.reservations (
  id                uuid primary key default gen_random_uuid(),
  wish_id           uuid not null references public.wishes(id),
  donor_name        text,
  donor_email       text,
  consent_at        timestamptz not null,
  delivery          text not null check (delivery in ('organiser', 'direct')),
  lang              text not null check (lang in ('de', 'en')),
  status            text not null default 'reserved' check (status in ('reserved', 'received', 'released')),
  manage_token_hash text unique,
  email_status      text check (email_status in ('sent', 'failed', 'skipped')),
  email_error       text,
  created_by        uuid references public.profiles(id),
  created_at        timestamptz not null default now(),
  updated_by        uuid references public.profiles(id),
  updated_at        timestamptz not null default now()
);
alter table public.reservations enable row level security;
revoke all on table public.reservations from anon;
create unique index reservations_one_active_per_wish
  on public.reservations (wish_id) where status <> 'released';
create trigger reservations_updated_at before update on public.reservations
  for each row execute function public.set_updated_at();

-- pledges (money donation reports, no amount)
create table public.pledges (
  id          uuid primary key default gen_random_uuid(),
  donor_name  text,
  donor_email text,
  consent_at  timestamptz,
  status      text not null default 'reported',
  created_by  uuid references public.profiles(id),
  created_at  timestamptz not null default now(),
  updated_by  uuid references public.profiles(id),
  updated_at  timestamptz not null default now(),
  check ((donor_name is null and donor_email is null) or consent_at is not null)
);
alter table public.pledges enable row level security;
revoke all on table public.pledges from anon;
create trigger pledges_updated_at before update on public.pledges
  for each row execute function public.set_updated_at();

-- releases (written by manage before a donor's release clears the reservation)
create table public.releases (
  id          uuid primary key default gen_random_uuid(),
  wish_id     uuid not null references public.wishes(id),
  code        text not null,
  gift        text not null,
  donor_name  text,
  donor_email text,
  delivery    text,
  released_at timestamptz not null default now(),
  seen        boolean not null default false,
  created_by  uuid references public.profiles(id),
  created_at  timestamptz not null default now(),
  updated_by  uuid references public.profiles(id),
  updated_at  timestamptz not null default now()
);
alter table public.releases enable row level security;
revoke all on table public.releases from anon;
create trigger releases_updated_at before update on public.releases
  for each row execute function public.set_updated_at();

-- Seed the organiser profile for Tool B (no Auth yet)
insert into public.profiles (email, full_name, role)
values ('anikalerch@greenfriend.org', 'Anika Lerch', 'organiser');
