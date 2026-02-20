-- Dashool MVP schema for Supabase Cloud
-- Run this in Supabase SQL editor.

create extension if not exists pgcrypto;

create table if not exists public.ingredients (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  name_zhtw text,
  created_at timestamptz not null default now()
);

alter table public.ingredients
add column if not exists name_zhtw text;

create table if not exists public.user_inventory (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  ingredient_name text not null references public.ingredients(name) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, ingredient_name)
);

create index if not exists idx_user_inventory_user_id on public.user_inventory(user_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_user_inventory_set_updated_at on public.user_inventory;
create trigger trg_user_inventory_set_updated_at
before update on public.user_inventory
for each row
execute function public.set_updated_at();

alter table public.ingredients enable row level security;
alter table public.user_inventory enable row level security;

-- Ingredients are readable by authenticated users.
drop policy if exists "ingredients readable by authenticated" on public.ingredients;
create policy "ingredients readable by authenticated"
on public.ingredients
for select
to authenticated
using (true);

-- Inventory is private by user.
drop policy if exists "inventory select own" on public.user_inventory;
create policy "inventory select own"
on public.user_inventory
for select
to authenticated
using (auth.uid() = user_id);

drop policy if exists "inventory insert own" on public.user_inventory;
create policy "inventory insert own"
on public.user_inventory
for insert
to authenticated
with check (auth.uid() = user_id);

drop policy if exists "inventory update own" on public.user_inventory;
create policy "inventory update own"
on public.user_inventory
for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "inventory delete own" on public.user_inventory;
create policy "inventory delete own"
on public.user_inventory
for delete
to authenticated
using (auth.uid() = user_id);
