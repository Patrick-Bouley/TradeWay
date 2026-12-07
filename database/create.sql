-- TradeWay | Fresh Supabase database setup
-- Run ONLY on a new/empty Supabase project, in SQL Editor.
-- For an existing live database, use 02-existing-database-chat-update.sql instead.
-- Does not create or use legacy public.all_histories.

begin;

-- ============================================================
-- 1. TABLES
-- ============================================================

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique,
  display_name text not null,
  location text,
  bio text check (char_length(bio) <= 150),
  avatar_url text,
  message_notifications boolean not null default true,
  saved_listing_notifications boolean not null default true,
  listing_activity_notifications boolean not null default true
);

create table public.listings (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  title text,
  description text,
  price numeric(10,2) check (price > 0),
  category text,
  condition text check (condition in ('New', 'Like New', 'Good', 'Fair')),
  status text not null default 'draft' check (status in ('draft','active','sold')),
  location text,
  images text[] not null default '{}',
  open_to_offers boolean not null default false,
  created_at timestamptz not null default now(),
  constraint listings_publish_ready check (
    status = 'draft'
    or (title is not null and price is not null and category is not null and condition is not null)
  )
);

create table public.saved_listings (
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  listing_id uuid not null references public.listings(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);

-- One conversation per buyer per listing; buyer and seller share the row.
create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  buyer_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  seller_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint conversations_different_users check (buyer_id <> seller_id),
  constraint conversations_unique_buyer_listing unique (listing_id, buyer_id)
);

-- Chat implementation uses content, not body; read_at stores read receipts.
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  content text not null check (char_length(trim(content)) between 1 and 500),
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create index listings_status_created_idx on public.listings (status, created_at desc);
create index conversations_buyer_id_idx on public.conversations (buyer_id);
create index conversations_seller_id_idx on public.conversations (seller_id);
create index messages_conversation_created_idx on public.messages (conversation_id, created_at, id);

-- ============================================================
-- 2. NEW-USER PROFILE TRIGGER
-- ============================================================

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, username, display_name, location)
  values (
    new.id,
    new.raw_user_meta_data ->> 'username',
    coalesce(new.raw_user_meta_data ->> 'display_name', new.raw_user_meta_data ->> 'username'),
    nullif(trim(new.raw_user_meta_data ->> 'location'), '')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- This is a trigger function, not an RPC exposed to app users.
revoke execute on function public.handle_new_user() from PUBLIC, anon, authenticated;

-- ============================================================
-- 3. PERMISSIONS AND ROW LEVEL SECURITY
-- ============================================================

alter table public.profiles enable row level security;
alter table public.listings enable row level security;
alter table public.saved_listings enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;

-- RLS controls which rows; grants control what operations exist at all.
revoke all on public.profiles, public.listings, public.saved_listings,
  public.conversations, public.messages from PUBLIC, anon, authenticated;

grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.listings to authenticated;
grant select, insert, delete on public.saved_listings to authenticated;
grant select, insert on public.conversations to authenticated;
grant select, insert on public.messages to authenticated;
grant update (read_at) on public.messages to authenticated;

-- Profiles: visible to signed-in accounts, editable only by owner.
create policy "Signed-in users can read profiles"
  on public.profiles for select to authenticated using (true);
create policy "Users can update their own profile"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Listings: browse active/sold; seller can view drafts and manage own rows.
create policy "Read active and sold listings, plus your own drafts"
  on public.listings for select to authenticated
  using (status in ('active', 'sold') or (select auth.uid()) = seller_id);
create policy "Sellers can create their own listings"
  on public.listings for insert to authenticated
  with check ((select auth.uid()) = seller_id);
create policy "Sellers can update their own listings"
  on public.listings for update to authenticated
  using ((select auth.uid()) = seller_id)
  with check ((select auth.uid()) = seller_id);
create policy "Sellers can delete their own listings"
  on public.listings for delete to authenticated
  using ((select auth.uid()) = seller_id);

-- Saved listings: only the person who saved it may manage the row.
create policy "Users can read their own saved listings"
  on public.saved_listings for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Users can save listings"
  on public.saved_listings for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Users can unsave their own saved listings"
  on public.saved_listings for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Conversations: both participants can read; only buyer can start an
-- active listing's conversation with the actual seller, never with self.
create policy "Buyer and seller can read their conversations"
  on public.conversations for select to authenticated
  using ((select auth.uid()) = buyer_id or (select auth.uid()) = seller_id);
create policy "Buyers can start conversations for active listings"
  on public.conversations for insert to authenticated
  with check (
    buyer_id = (select auth.uid())
    and buyer_id <> seller_id
    and exists (
      select 1 from public.listings l
      where l.id = conversations.listing_id
        and l.seller_id = conversations.seller_id
        and l.status = 'active'
    )
  );

-- Messages: both participants see the same messages, but only send
-- from their own account. They cannot edit message contents or delete rows.
create policy "Participants can read messages"
  on public.messages for select to authenticated
  using (exists (
    select 1 from public.conversations c
    where c.id = conversation_id
      and ((select auth.uid()) = c.buyer_id or (select auth.uid()) = c.seller_id)
  ));
create policy "Participants can send messages as themselves"
  on public.messages for insert to authenticated
  with check (
    sender_id = (select auth.uid())
    and exists (
      select 1 from public.conversations c
      where c.id = conversation_id
        and ((select auth.uid()) = c.buyer_id or (select auth.uid()) = c.seller_id)
    )
  );

-- Recipients can only change read_at, thanks to the column-level grant.
create policy "Recipients can mark messages as read"
  on public.messages for update to authenticated
  using (
    sender_id <> (select auth.uid())
    and exists (
      select 1 from public.conversations c
      where c.id = conversation_id
        and ((select auth.uid()) = c.buyer_id or (select auth.uid()) = c.seller_id)
    )
  )
  with check (
    sender_id <> (select auth.uid())
    and exists (
      select 1 from public.conversations c
      where c.id = conversation_id
        and ((select auth.uid()) = c.buyer_id or (select auth.uid()) = c.seller_id)
    )
  );

-- ============================================================
-- 4. PERMANENT CONVERSATION DELETION (BUYER OR SELLER)
-- ============================================================

-- The app calls supabase.rpc('delete_conversation', {p_conversation_id: id}).
-- Using a SECURITY DEFINER here permits deletion without granting the
-- app direct DELETE access; participant check below is mandatory.
create function public.delete_conversation(p_conversation_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform 1
  from public.conversations
  where id = p_conversation_id
    and (buyer_id = (select auth.uid()) or seller_id = (select auth.uid()))
  for update;

  if not found then
    raise exception 'Conversation not found or access denied'
      using errcode = '42501';
  end if;

  delete from public.messages where conversation_id = p_conversation_id;
  delete from public.conversations where id = p_conversation_id;
end;
$$;

revoke execute on function public.delete_conversation(uuid) from PUBLIC, anon, authenticated;
grant execute on function public.delete_conversation(uuid) to authenticated;

-- ============================================================
-- 5. STORAGE: PUBLIC IMAGES; UPLOAD/CHANGE ONLY OWN FOLDER
-- ============================================================

-- Public URLs work for anyone; the SELECT policy below is for authenticated
-- users inspecting their own storage objects, not public URL downloads.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('listing-images', 'listing-images', true, 5242880, array['image/jpeg','image/png','image/webp']),
  ('avatars', 'avatars', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

-- Paths start with the authenticated user's UUID.
create policy "Users can view their own image files"
  on storage.objects for select to authenticated
  using (bucket_id in ('listing-images','avatars')
    and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users can upload to their own folder"
  on storage.objects for insert to authenticated
  with check (bucket_id in ('listing-images','avatars')
    and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users can replace their own image files"
  on storage.objects for update to authenticated
  using (bucket_id in ('listing-images','avatars')
    and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id in ('listing-images','avatars')
    and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users can delete their own image files"
  on storage.objects for delete to authenticated
  using (bucket_id in ('listing-images','avatars')
    and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ============================================================
-- 6. REALTIME (OPTIONAL; APP CURRENTLY ALSO POLLS FOR MESSAGES)
-- ============================================================

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'messages'
  ) then
    alter publication supabase_realtime add table public.messages;
  end if;
end;
$$;

commit;
