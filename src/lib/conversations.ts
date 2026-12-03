import AsyncStorage from "@react-native-async-storage/async-storage";

/**
 * Local storage + helpers for conversations.
 *
 * Design (agreed):
 * - History is stored per conversation as an array of message objects that
 *   mirror the database table (sender, reader, msg, sent_at), under the key
 *   `h.{me_uid}.{partner_uid}`.
 * - `conversations.{me_uid}` is a lookup used only for building the
 *   conversations list: partner_id -> { last_read, last_msg, last_sent_at,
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

/** One message, mirroring the all_histories table columns. */
export interface ChatMessage {
  sender: string; // uuid; empty string when the DB row has a null sender
  reader: string; // uuid
  msg: string;
  sent_at: string; // normalized ISO string (comparable with plain < / >)
}

/** Per-conversation entry of the conversations lookup. */
export interface ConversationSummary {
  partner_id: string;
  last_read: string; // sent_at marker; fetch only messages after this
  last_msg: string; // cache-only snapshot for the list
  last_sent_at: string; // cache-only snapshot for the list
  unread: number;
}

/** conversations.{me_uid} value: partner_id -> summary. */
export type ConversationLookup = Record<string, ConversationSummary>;

// ---------------------------------------------------------------------------
// Storage keys
// ---------------------------------------------------------------------------

/** `h.{id}.{id}` — the signed-in user's history with one partner. */
export const historyKey = (meUid: string, partnerUid: string) =>
  `h.${meUid}.${partnerUid}`;

/** The signed-in user's conversations lookup. */
export const conversationsKey = (meUid: string) => `conversations.${meUid}`;

// ---------------------------------------------------------------------------
// Raw storage access (self-healing)
// ---------------------------------------------------------------------------

const readJson = async <T>(key: string, fallback: T): Promise<T> => {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    // Missing or corrupt value: treat as empty, the next write repairs it.
    return fallback;
  }
};

/** Local copy of the history with one partner (empty array when absent). */
export const readHistory = (
  meUid: string,
  partnerUid: string,
): Promise<ChatMessage[]> => readJson(historyKey(meUid, partnerUid), []);

/** The conversations lookup for the signed-in user (empty when absent). */
export const readConversationLookup = (meUid: string): Promise<ConversationLookup> =>
  readJson(conversationsKey(meUid), {});

// ---------------------------------------------------------------------------
// History merging
// ---------------------------------------------------------------------------

/** Two rows are the same message when the whole tuple matches (no PK in DB). */
const messageKey = (m: ChatMessage) =>
  `${m.sender}|${m.reader}|${m.msg}|${m.sent_at}`;

/**
 * Merge fetched messages into the local copy: dedupe, sort oldest first,
 * persist, and refresh the conversations lookup entry (last message +
 * unread count of new messages past last_read).
 *
 * Returns the merged history.
 */
export const mergeHistory = async (
  meUid: string,
  partnerUid: string,
  incoming: ChatMessage[],
): Promise<ChatMessage[]> => {
  const local = await readHistory(meUid, partnerUid);

  const seen = new Set(local.map(messageKey));
  const fresh = incoming.filter((m) => !seen.has(messageKey(m)));
  if (fresh.length === 0) return local;

  const merged = [...local, ...fresh].sort((a, b) =>
    a.sent_at.localeCompare(b.sent_at),
  );

  await AsyncStorage.setItem(
    historyKey(meUid, partnerUid),
    JSON.stringify(merged),
  );

  // Refresh the lookup entry used by the list.
  const lookup = await readConversationLookup(meUid);
  const summary = lookup[partnerUid];
  const lastMessage = merged[merged.length - 1];
  const unreadPastMarker = summary
    ? merged.filter((m) => m.sent_at > summary.last_read).length
    : merged.length;

  lookup[partnerUid] = {
    partner_id: partnerUid,
    last_read: summary?.last_read ?? "",
    last_msg: lastMessage.msg,
    last_sent_at: lastMessage.sent_at,
    unread: unreadPastMarker,
  };
  await AsyncStorage.setItem(
    conversationsKey(meUid),
    JSON.stringify(lookup),
  );

  return merged;
};

/**
 * Mark the conversation as read: bump last_read to the newest message and
 * clear the unread counter in the lookup.
 */
export const markConversationRead = async (
  meUid: string,
  partnerUid: string,
): Promise<void> => {
  const history = await readHistory(meUid, partnerUid);
  const lookup = await readConversationLookup(meUid);
  const summary = lookup[partnerUid];

  const lastMessage = history[history.length - 1];
  lookup[partnerUid] = {
    partner_id: partnerUid,
    last_read: lastMessage ? lastMessage.sent_at : (summary?.last_read ?? ""),
    last_msg: lastMessage ? lastMessage.msg : (summary?.last_msg ?? ""),
    last_sent_at: lastMessage
      ? lastMessage.sent_at
      : (summary?.last_sent_at ?? ""),
    unread: 0,
  };
  await AsyncStorage.setItem(
    conversationsKey(meUid),
    JSON.stringify(lookup),
  );
};

// ---------------------------------------------------------------------------
// Conversations list
// ---------------------------------------------------------------------------

/**
 * Build the conversations list from the lookup, newest activity first.
 * This is the only read the list page needs.
 */
export const listConversations = async (
  meUid: string,
): Promise<ConversationSummary[]> => {
  const lookup = await readConversationLookup(meUid);
  return Object.values(lookup).sort((a, b) =>
    b.last_sent_at.localeCompare(a.last_sent_at),
  );
};

// ---------------------------------------------------------------------------
// CSV parsing (backend delivers rows as csv-style strings)
// ---------------------------------------------------------------------------

/**
 * Parse csv-style history rows: `sender,reader,msg,sent_at`.
 *
 * The message itself may contain commas, so fields 1-2 (uuids, never
 * contain commas) are taken from the left and the timestamp (never contains
 * commas) from the right; everything in between is the message.
 *
 * sent_at arrives as a timezone-naive DB timestamp ("2026-12-02 14:33:05")
 * and is normalized to a comparable ISO string, interpreted in device-local
 * time. Malformed rows are skipped.
 */
export const parseHistoryRows = (rows: string[]): ChatMessage[] => {
  const messages: ChatMessage[] = [];

  for (const row of rows) {
    const parts = row.split(",");
    if (parts.length < 4) continue; // sender,reader,msg,sent_at minimum

    const sender = parts[0].trim();
    const reader = parts[1].trim();
    const sentRaw = parts[parts.length - 1].trim();
    const msg = parts.slice(2, -1).join(",").trim();

    // "2026-12-02 14:33:05" -> "2026-12-02T14:33:05" (parsed as local time).
    const date = new Date(sentRaw.replace(" ", "T"));
    if (!sender || !reader || !msg || Number.isNaN(date.getTime())) continue;

    messages.push({ sender, reader, msg, sent_at: date.toISOString() });
  }

  return messages;
};

// ---------------------------------------------------------------------------
// Conversation id (RSA-like trick from the team notes)
//
// The [id] route param is not a database id: it is the numeric product of
// the two user uuids (interpreted as 128-bit integers). The detail page
// recovers the partner by dividing by the signed-in user's id. UUIDs are
// 128-bit, far beyond Number's safe range, so BigInt is required.
// ---------------------------------------------------------------------------

/** "3f2a91c4-..." -> BigInt of the 32 hex digits. */
export const uuidToBigInt = (uuid: string): bigint =>
  BigInt(`0x${uuid.replace(/-/g, "")}`);

/** BigInt -> dashed uuid string (hex padded back to 32 digits). */
export const bigIntToUuid = (value: bigint): string => {
  const hex = value.toString(16).padStart(32, "0");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
};

/** Route param for a conversation: me * partner, as a decimal string. */
export const makeConversationId = (meUid: string, partnerUid: string): string =>
  (uuidToBigInt(meUid) * uuidToBigInt(partnerUid)).toString();

/** Recover the partner uuid from a conversation id and my uuid. */
export const resolvePartnerUid = (
  conversationId: string,
  meUid: string,
): string => bigIntToUuid(BigInt(conversationId) / uuidToBigInt(meUid));

// ---------------------------------------------------------------------------
// Placeholder data source (delete when the backend rpc/view exists)
// ---------------------------------------------------------------------------

/**
 * Placeholder for the backend call: fetch history rows newer than the given
 * marker (the newest locally stored sent_at) as csv-style strings. Returns
 * nothing until the backend rpc/view exists — the seed provides demo data,
 * so the page renders from the local copy in the meantime.
 */
export const fetchNewHistoryCsv = async (
  _meUid: string,
  _partnerUid: string,
  _afterMarker: string,
): Promise<string[]> => {
  // TODO: replace with the real call, e.g.
  // supabase.rpc("get_history_csv", { partner: _partnerUid, after: _afterMarker })
  return [];
};

/**
 * Demo data so the list and detail pages have something to show until the
 * backend lands. Seeds through the real merge path, so swapping in the
 * actual fetch later changes nothing downstream. Only seeds when the user
 * has no conversations lookup yet.
 */
export const seedPlaceholderConversations = async (
  meUid: string,
): Promise<void> => {
  const existing = await readConversationLookup(meUid);
  if (Object.keys(existing).length > 0) return;

  // Fake partner uuids (any 32 hex digits work with the id trick).
  const jordan = "3f2a91c4-8b1e-4c6d-9a2f-5e7b8d0c1a2b";
  const priya = "a7d34e21-9c5b-4f08-8d6a-2b1c3e4f5a6b";

  const rows = [
    // sender,reader,msg,sent_at — msg contains commas on purpose.
    `${jordan},${meUid},Hey! Is the armchair still available? I'm nearby in Kensington, so I can pick up any day.,2026-12-01 10:12:00`,
    `${meUid},${jordan},Yes it is. Zero tears on the upholstery, oak legs are solid.,2026-12-01 10:15:00`,
    `${jordan},${meUid},Sounds good! Does Saturday at 2pm work?,2026-12-01 10:21:00`,
    `${priya},${meUid},I can do $28 if you pick up today, no later though.,2026-12-01 09:02:00`,
    `${priya},${meUid},Let me know either way please.,2026-12-02 08:45:00`,
  ];

  const byPartner = new Map<string, ChatMessage[]>();
  for (const message of parseHistoryRows(rows)) {
    // The partner is whichever uuid is not me.
    const partner = message.sender === meUid ? message.reader : message.sender;
    const list = byPartner.get(partner) ?? [];
    list.push(message);
    byPartner.set(partner, list);
  }

  for (const [partner, messages] of byPartner) {
    await mergeHistory(meUid, partner, messages);
  }
};
