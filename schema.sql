create table admins(user_id uuid primary key references auth.users);
create table services(id serial primary key, section text not null, name text not null, description text, price numeric, minutes int, photo_url text);
create table staff(id serial primary key, section text not null, name text not null, role text, experience text, bio text, photo_url text, active boolean default true);
create table photos(id serial primary key, section text not null, place text not null, url text not null, position int default 0);
create table offers(id serial primary key, section text not null, title text not null, description text, old_price numeric, price numeric, photo_url text, start_date date not null, end_date date not null);
create table settings(key text primary key, value text);
create table appointments(id serial primary key, code text unique not null, service_id int references services on delete set null, staff_id int references staff on delete set null,
  date date not null, time text not null, name text not null check (length(name) <= 80), phone text not null check (phone ~ '^[0-9]{10}$'), email text, note text check (length(note) <= 500),
  status text not null default 'pending' check (status in ('pending','accepted','rejected','done','not_done')), created_at timestamptz default now());
create unique index no_double on appointments(staff_id, date, time) where status in ('pending','accepted','done');

create function is_admin() returns boolean language sql security definer set search_path = public as
  $$ select exists(select 1 from admins where user_id = auth.uid()) $$;
create function taken_slots(s int, d date) returns setof text language sql security definer set search_path = public as
  $$ select time from appointments where staff_id = s and date = d and status in ('pending','accepted','done') $$;

alter table admins enable row level security;
do $$ declare t text; begin
  foreach t in array array['services','staff','photos','offers','settings'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy r on %I for select using (true)', t);
    execute format('create policy w on %I for all using (is_admin()) with check (is_admin())', t);
  end loop;
end $$;
alter table appointments enable row level security;
create policy book on appointments for insert with check (status = 'pending' and date >= current_date);
create policy manage on appointments for all using (is_admin()) with check (is_admin());

insert into storage.buckets(id, name, public) values ('media','media',true);
create policy upload on storage.objects for insert to authenticated with check (bucket_id = 'media' and public.is_admin());
