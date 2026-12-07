import AsyncStorage from "@react-native-async-storage/async-storage";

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

/** One message, mirroring the all_histories table columns. */
export interface ChatMessage {
  sender: string; // uuid; empty string when the DB row has a null sender
  reader: string; // uuid
  msg: string;
  sent_at: string; // normalized ISO string (comparable with plain < / >)
}

/** Per-chat entry of the chats lookup. */
export interface ChatSummary {
  partner_id: string;
  last_read: string; // sent_at marker; fetch only messages after this
  last_msg: string; // cache-only snapshot for the list
  last_sent_at: string; // cache-only snapshot for the list
  unread: number;
}

/** chats.{me_uid} value: partner_id -> summary. */
export type ChatLookup = Record<string, ChatSummary>;

// ---------------------------------------------------------------------------
// Storage keys
// ---------------------------------------------------------------------------

/** `h.{id}.{id}` — the signed-in user's history with one partner. */
export const historyKey = (meUid: string, partnerUid: string) =>
  `h.${meUid}.${partnerUid}`;

/** The signed-in user's chats lookup. */
export const chatsKey = (meUid: string) => `chats.${meUid}`;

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

/** The chats lookup for the signed-in user (empty when absent). */
export const readChatLookup = (meUid: string): Promise<ChatLookup> =>
  readJson(chatsKey(meUid), {});

// ---------------------------------------------------------------------------
// History merging
// ---------------------------------------------------------------------------

/** Two rows are the same message when the whole tuple matches (no PK in DB). */
const messageKey = (m: ChatMessage) =>
  `${m.sender}|${m.reader}|${m.msg}|${m.sent_at}`;

/**
 * Merge fetched messages into the local copy: dedupe, sort oldest first,
 * persist, and refresh the chats lookup entry (last message +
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

  // Refresh the lookup entry used by the list. Only incoming messages
  // (reader = me) count as unread; ones I sent are seen by definition.
  const lookup = await readChatLookup(meUid);
  const summary = lookup[partnerUid];
  const lastMessage = merged[merged.length - 1];
  const unreadPastMarker = summary
    ? merged.filter((m) => m.reader === meUid && m.sent_at > summary.last_read)
        .length
    : merged.filter((m) => m.reader === meUid).length;

  lookup[partnerUid] = {
    partner_id: partnerUid,
    last_read: summary?.last_read ?? "",
    last_msg: lastMessage.msg,
    last_sent_at: lastMessage.sent_at,
    unread: unreadPastMarker,
  };
  await AsyncStorage.setItem(
    chatsKey(meUid),
    JSON.stringify(lookup),
  );

  return merged;
};

/**
 * Mark the Chat as read: bump last_read to the newest message and
 * clear the unread counter in the lookup.
 */
export const markChatRead = async (
  meUid: string,
  partnerUid: string,
): Promise<void> => {
  const history = await readHistory(meUid, partnerUid);
  const lookup = await readChatLookup(meUid);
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
    chatsKey(meUid),
    JSON.stringify(lookup),
  );
};

// ---------------------------------------------------------------------------
// chats list
// ---------------------------------------------------------------------------

/**
 * Build the chats list from the lookup, newest activity first.
 * This is the only read the list page needs.
 */
export const listChats = async (
  meUid: string,
): Promise<ChatSummary[]> => {
  const lookup = await readChatLookup(meUid);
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
// Chat id (RSA-like trick from the team notes)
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

/** Route param for a Chat: me * partner, as a decimal string. */
export const makeChatId = (meUid: string, partnerUid: string): string =>
  (uuidToBigInt(meUid) * uuidToBigInt(partnerUid)).toString();

/** Recover the partner uuid from a Chat id and my uuid. */
export const resolvePartnerUid = (
  chatId: string,
  meUid: string,
): string => bigIntToUuid(BigInt(chatId) / uuidToBigInt(meUid));

// ---------------------------------------------------------------------------
// Backend queries (for chats)
// ---------------------------------------------------------------------------

/** One row of the all_histories table (columns are nullable per chat.sql). */
type HistoryRow = {
  sender: string | null;
  reader: string | null;
  msg: string | null;
  sent_at: string;
};

const toCsvRow = (row: HistoryRow) =>
  `${row.sender ?? ""},${row.reader ?? ""},${row.msg ?? ""},${row.sent_at}`;

/**
 * For chats: fetch the message history with one partner as csv-style
 * strings ("sender,reader,msg,sent_at"), oldest first. With a marker (the
 * newest locally stored sent_at) only rows from it onward are returned;
 * pass "" for the first load.
 */
export const fetchChatHistoryCsv = async (
  meUid: string,
  partnerUid: string,
  afterMarker: string,
): Promise<string[]> => {
  let query = supabase
    .from("all_histories")
    .select("sender,reader,msg,sent_at")
    .or(
      `and(sender.eq.${meUid},reader.eq.${partnerUid}),and(sender.eq.${partnerUid},reader.eq.${meUid})`,
    )
    .order("sent_at", { ascending: true });

  if (afterMarker) {
    query = query.gte("sent_at", afterMarker);
  }

  const { data, error } = await query;
  if (error) {
    console.log("fetchChatHistoryCsv error:", error.message);
    return [];
  }
  return ((data ?? []) as HistoryRow[]).map(toCsvRow);
};

/**
 * For chats: fetch an overview of the signed-in user's available chats —
 * every history row involving them in either direction, newest first. The
 * chats list groups these by partner to discover conversations.
 */
export const fetchAvailableChatsCsv = async (
  meUid: string,
): Promise<string[]> => {
  const { data, error } = await supabase
    .from("all_histories")
    .select("sender,reader,msg,sent_at")
    .or(`sender.eq.${meUid},reader.eq.${meUid}`)
    .order("sent_at", { ascending: false });

  if (error) {
    console.log("fetchAvailableChatsCsv error:", error.message);
    return [];
  }
  return ((data ?? []) as HistoryRow[]).map(toCsvRow);
};

// ---------------------------------------------------------------------------
// Backend ingestion (rows merged into the local store)
// ---------------------------------------------------------------------------

/**
 * Merge fetched chat rows (csv strings, both directions) into the local
 * store: group by partner, merge each partner's history (dedupe, sort,
 * lookup refresh), then return the refreshed chats list. The list page uses
 * this to discover conversations from the backend.
 */
export const syncAvailableChats = async (
  meUid: string,
  rows: string[],
): Promise<ChatSummary[]> => {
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

  return listChats(meUid);
};


// ---------------------------------------------------------------------------
// Sending messages
// ---------------------------------------------------------------------------

/**
 * Send a message: save it in the all_histories table, then add it to the
 * local history. Returns the updated history. Throws an error if it fails.
 */
export const sendChatMessage = async (
  meUid: string,
  partnerUid: string,
  text: string,
): Promise<ChatMessage[]> => {
  const { data, error } = await supabase
    .from("all_histories")
    .insert({
      sender: meUid,
      reader: partnerUid,
      msg: text,
      sent_at: new Date().toISOString(),
    })
    .select("sender,reader,msg,sent_at");
  if (error) throw error;

  // Turn the saved row into a message and merge it like any other.
  const rows = ((data ?? []) as HistoryRow[]).map(toCsvRow);
  return mergeHistory(meUid, partnerUid, parseHistoryRows(rows));
};

// ---------------------------------------------------------------------------
// Names and pictures
// ---------------------------------------------------------------------------

/** What the chat screens show for the other person. */
export type ChatProfile = {
  id: string;
  displayName: string;
  avatarUrl: string | null;
};

/**
 * Look up the display names and pictures of some users in the profiles
 * table. Returns an object keyed by user id.
 */
export const fetchChatProfiles = async (
  ids: string[],
): Promise<Record<string, ChatProfile>> => {
  const profiles: Record<string, ChatProfile> = {};
  if (ids.length === 0) return profiles;

  const { data, error } = await supabase
    .from("profiles")
    .select("id, display_name, avatar_url")
    .in("id", ids);
  if (error) {
    console.log("fetchChatProfiles error:", error.message);
    return profiles;
  }

  for (const row of data ?? []) {
    // The picture is a file path, so turn it into a link we can show.
    const avatarUrl = await getAvatarUrl(row.avatar_url).catch(() => null);
    profiles[row.id] = {
      id: row.id,
      displayName: row.display_name,
      avatarUrl,
    };
  }
  return profiles;
};
