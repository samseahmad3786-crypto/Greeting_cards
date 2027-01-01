-- Run in Supabase SQL Editor.
create table if not exists public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 username text unique not null,
 full_name text not null,
 photo_path text,
 created_at timestamptz default now()
);
create table if not exists public.greeting_cards (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 title text not null default '', message text not null default '',
 sender text not null default '', theme text not null default 'blush',
 photo_path text, created_at timestamptz default now()
);
alter table public.profiles enable row level security;
alter table public.greeting_cards enable row level security;
create policy "profile owner read" on public.profiles for select to authenticated using (auth.uid()=id);
create policy "profile owner update" on public.profiles for update to authenticated using (auth.uid()=id) with check(auth.uid()=id);
-- Username availability check only; profile rows contain no email/password.
create policy "username lookup" on public.profiles for select to authenticated using (true);
create policy "cards owner read" on public.greeting_cards for select to authenticated using(auth.uid()=user_id);
create policy "cards owner insert" on public.greeting_cards for insert to authenticated with check(auth.uid()=user_id);
create policy "cards owner delete" on public.greeting_cards for delete to authenticated using(auth.uid()=user_id);
create or replace function public.new_profile() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.profiles(id,username,full_name) values(new.id,lower(new.raw_user_meta_data->>'username'),coalesce(new.raw_user_meta_data->>'full_name','New user'));
 return new;
end; $$;
drop trigger if exists create_profile_after_signup on auth.users;
create trigger create_profile_after_signup after insert on auth.users for each row execute procedure public.new_profile();
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('user-photos','user-photos',false,5242880,array['image/jpeg','image/png','image/webp'])
on conflict(id) do update set public=false,file_size_limit=5242880,allowed_mime_types=array['image/jpeg','image/png','image/webp'];
create policy "photo upload own folder" on storage.objects for insert to authenticated with check(bucket_id='user-photos' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "photo read own folder" on storage.objects for select to authenticated using(bucket_id='user-photos' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "photo delete own folder" on storage.objects for delete to authenticated using(bucket_id='user-photos' and (storage.foldername(name))[1]=auth.uid()::text);
