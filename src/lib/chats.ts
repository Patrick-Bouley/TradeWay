import { getAvatarUrl } from "@/lib/avatars";
import { supabase } from "@/lib/supabase";

/**
 * Local storage + helpers for chats.
 *
 * Design (agreed):
 * - History is stored per Chat as an array of message objects that
 *   mirror the database table (sender, reader, msg, sent_at), under the key
 *   `h.{me_uid}.{partner_uid}`.
 * - `chats.{me_uid}` is a lookup used only for building the
 *   chats list: partner_id -> { last_read, last_msg, last_sent_at,
 *   unread }. The history keys are the source of truth; the lookup is a
 *   rebuildable cache.
 * - `last_read` holds the sent_at of the newest message the user has seen,
 *   so the backend only needs to deliver messages after it.
 * - Performance and size limits are explicitly not a concern for this
 *   project.
 *
 * All reads self-heal: a missing or corrupt key is treated as empty and
 * overwritten by the next write.
 */

// Chat history now lives in Supabase, not AsyncStorage.
// The route /chats/[id] uses the actual conversations.id UUID.
export type Conversation = {
  id: string;
  listing_id: string;
  buyer_id: string;
  seller_id: string;
  created_at: string;
};

export type ChatMessage = {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  created_at: string;
  read_at: string | null;
};

export type ChatSummary = Conversation & {
  partner_id: string;
  last_msg: string;
  last_sent_at: string;
  unread: number;
  itemTitle: string;
  itemPrice: number | undefined;
  itemImageUrl: string | undefined;
};

export type ChatProfile = {
  id: string;
  displayName: string;
  avatarUrl: string | null;
};

// Find an existing buyer/listing conversation, or create it on first contact.
// Unique (listing_id, buyer_id) in the database prevents duplicate threads.
export async function getOrCreateConversation(
  listingId: string,
  buyerId: string,
  sellerId: string,
): Promise<string> {
  if (buyerId === sellerId) throw new Error("You cannot message yourself.");

  const { data: listing, error: listingError } = await supabase
    .from("listings")
    .select("id,seller_id,status")
    .eq("id", listingId)
    .single();
  if (listingError) throw listingError;
  if (listing.seller_id !== sellerId || listing.status !== "active") {
    throw new Error("This listing is not available for a new conversation.");
  }

  const lookup = async () => {
    const { data, error } = await supabase
      .from("conversations")
      .select("id")
      .eq("listing_id", listingId)
      .eq("buyer_id", buyerId)
      .maybeSingle();
    if (error) throw error;
    return data?.id ?? null;
  };

  const existing = await lookup();
  if (existing) return existing;

  const { data, error } = await supabase
    .from("conversations")
    .insert({ listing_id: listingId, buyer_id: buyerId, seller_id: sellerId })
    .select("id")
    .single();

  // If two requests raced, retrieve the already-created conversation.
  if (error?.code === "23505") {
    const concurrent = await lookup();
    if (concurrent) return concurrent;
  }
  if (error) throw error;
  return data.id;
}

// RLS allows only the buyer or seller to retrieve this row.
export async function getConversation(id: string): Promise<Conversation> {
  const { data, error } = await supabase
    .from("conversations")
    .select("id,listing_id,buyer_id,seller_id,created_at")
    .eq("id", id)
    .single();
  if (error) throw error;
  return data;
}

export async function getMessages(
  conversationId: string,
): Promise<ChatMessage[]> {
  const { data, error } = await supabase
    .from("messages")
    .select("id,conversation_id,sender_id,content,created_at,read_at")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: true })
    .order("id", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function sendChatMessage(
  conversationId: string,
  senderId: string,
  text: string,
): Promise<ChatMessage> {
  const content = text.trim();

  if (!content || content.length > 500) {
    throw new Error("Invalid message length.");
  }

  // Check the authenticated user before sending.
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) {
    console.error("Chat authentication error:", authError);
    throw authError;
  }

  if (!user || user.id !== senderId) {
    throw new Error("Message sender does not match signed-in user.");
  }

  console.log("Attempting to send message:", {
    conversationId,
    senderId,
    authenticatedUserId: user.id,
    messageLength: content.length,
  });

  // Insert the message into Supabase.
  const { data, error } = await supabase
    .from("messages")
    .insert({
      conversation_id: conversationId,
      sender_id: user.id,
      content,
    })
    .select("id,conversation_id,sender_id,content,created_at,read_at")
    .single();

  if (error) {
    console.error("Failed to insert message:", {
      code: error.code,
      message: error.message,
      details: error.details,
      hint: error.hint,
    });

    throw error;
  }

  console.log("Message successfully saved:", data.id);

  return data;
}

// Permanently delete a conversation and its messages for both users.
// Supabase verifies that the signed-in user is a participant.
export async function deleteConversation(
  conversationId: string,
): Promise<void> {
  const { error } = await supabase.rpc("delete_conversation", {
    p_conversation_id: conversationId,
  });

  if (error) {
    console.error("Unable to delete conversation:", error);
    throw error;
  }
}

// Only the recipient may change read_at, enforced by column grants and RLS.
export async function markConversationRead(
  conversationId: string,
  myId: string,
): Promise<void> {
  const { error } = await supabase
    .from("messages")
    .update({ read_at: new Date().toISOString() })
    .eq("conversation_id", conversationId)
    .neq("sender_id", myId)
    .is("read_at", null);
  if (error) throw error;
}

// Build the Chats tab from conversations, associated listings, and messages.
// No local history merge means messages are never duplicated by caching.
export async function listConversations(myId: string): Promise<ChatSummary[]> {
  const { data: conversations, error: conversationError } = await supabase
    .from("conversations")
    .select("id,listing_id,buyer_id,seller_id,created_at")
    .or(`buyer_id.eq.${myId},seller_id.eq.${myId}`);
  if (conversationError) throw conversationError;
  if (!conversations?.length) return [];

  const ids = conversations.map((c) => c.id);
  const listingIds = [...new Set(conversations.map((c) => c.listing_id))];

  const [messageResult, listingResult] = await Promise.all([
    supabase
      .from("messages")
      .select("id,conversation_id,sender_id,content,created_at,read_at")
      .in("conversation_id", ids)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false }),
    supabase
      .from("listings")
      .select("id,title,price,images")
      .in("id", listingIds),
  ]);
  if (messageResult.error) throw messageResult.error;
  if (listingResult.error) throw listingResult.error;

  const listingById = new Map((listingResult.data ?? []).map((l) => [l.id, l]));
  const latest = new Map<string, ChatMessage>();
  const unread = new Map<string, number>();
  for (const message of messageResult.data ?? []) {
    if (!latest.has(message.conversation_id))
      latest.set(message.conversation_id, message);
    if (message.sender_id !== myId && !message.read_at) {
      unread.set(
        message.conversation_id,
        (unread.get(message.conversation_id) ?? 0) + 1,
      );
    }
  }

  return conversations
    .map((c) => {
      const last = latest.get(c.id);
      const listing = listingById.get(c.listing_id);
      return {
        ...c,
        partner_id: c.buyer_id === myId ? c.seller_id : c.buyer_id,
        last_msg: last?.content ?? "No messages yet",
        last_sent_at: last?.created_at ?? c.created_at,
        unread: unread.get(c.id) ?? 0,
        itemTitle: listing?.title ?? "Listing",
        itemPrice: listing?.price == null ? undefined : Number(listing.price),
        itemImageUrl: listing?.images?.[0] ?? undefined,
      };
    })
    .sort((a, b) => b.last_sent_at.localeCompare(a.last_sent_at));
}

export async function fetchChatProfiles(
  ids: string[],
): Promise<Record<string, ChatProfile>> {
  const profiles: Record<string, ChatProfile> = {};
  if (!ids.length) return profiles;

  const { data, error } = await supabase
    .from("profiles")
    .select("id,display_name,avatar_url")
    .in("id", [...new Set(ids)]);
  if (error) throw error;

  for (const row of data ?? []) {
    profiles[row.id] = {
      id: row.id,
      displayName: row.display_name ?? "TradeWay user",
      avatarUrl: await getAvatarUrl(row.avatar_url).catch(() => null),
    };
  }
  return profiles;
}
