-- TradeWay | Existing database chat permissions and delete RPC update
-- Safe for the CURRENT schema with conversations, messages.content and read_at.
-- Does NOT recreate tables, clear rows, touch all_histories, or change other app policies.
-- Run in Supabase SQL Editor after taking a backup and reviewing policies.

begin;

alter table public.conversations enable row level security;
alter table public.messages enable row level security;

-- One buyer can have one conversation per listing. Existing duplicates
-- will cause a clear error; inspect them rather than blindly deleting data.
create unique index if not exists conversations_listing_buyer_unique_idx
  on public.conversations (listing_id, buyer_id);

-- Remove only known old conversation INSERT policy variants.
drop policy if exists "Buyers can start conversations" on public.conversations;
drop policy if exists "Buyers can start conversations for active listings" on public.conversations;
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

-- Stop ordinary clients updating message content, sender or timestamps.
revoke update on public.messages from PUBLIC, anon, authenticated;
grant select, insert on public.conversations to authenticated;
grant select, insert on public.messages to authenticated;
grant update (read_at) on public.messages to authenticated;

drop policy if exists "Recipients can mark messages as read" on public.messages;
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

revoke update, delete on public.conversations from PUBLIC, anon, authenticated;
revoke delete on public.messages from PUBLIC, anon, authenticated;

create or replace function public.delete_conversation(p_conversation_id uuid)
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

commit;
