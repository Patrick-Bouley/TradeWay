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
