import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  useColorScheme,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Colors, Fonts, FontSizes, Spacing, BorderRadius } from "@/constants/theme";
import {
  ChatMessage,
  fetchNewHistoryCsv,
  markConversationRead,
  mergeHistory,
  parseHistoryRows,
  readHistory,
  resolvePartnerUid,
} from "@/lib/conversations";
import { useAuth } from "@/context/AuthContext";

/**
 * Conversation detail page.
 *
 * The [id] route param is not a database id: it is the numeric product of
 * the two user uuids, so the partner is recovered by dividing the param by
 * the signed-in user's id (BigInt math, see lib/conversations.ts).
 *
 * History loading (the core job): read the local copy, fetch csv-style
 * rows newer than the newest stored message (placeholder transport until
 * the backend lands), parse, merge, render. Sending messages is out of
 * scope: the composer renders inert for design parity.
 *
 * Seams until the real dependencies land:
 * - Auth: `useAuth()` is assumed to provide `{ user: { id } }`; until the
 *   context is implemented the page falls back to PLACEHOLDER_ME_UID.
 * - Theme: useColorScheme + Colors, swap to ThemeContext when it exists.
 */

/** Demo user id used until the auth context provides the signed-in user. */
const PLACEHOLDER_ME_UID = "5f1e2d3c-4b5a-6978-8a9b-0c1d2e3f4a5b";

/** Quick replies render but do nothing (sending is out of scope). */
const QUICK_REPLIES = ["See you Saturday!", "Can we do Sunday?", "On my way"];

/** Same tuple the merge dedupes on — unique per row, safe as a list key. */
const messageKey = (m: ChatMessage) =>
  `${m.sender}|${m.reader}|${m.msg}|${m.sent_at}`;

const dayLabel = (iso: string) => {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString();
};

const timeLabel = (iso: string) => {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
};

const ConversationDetail = () => {
  const { id } = useLocalSearchParams<{ id: string }>();

  // TODO: keep these two lines when the auth context is implemented.
  const { user } = useAuth();
  const me = user?.id ?? PLACEHOLDER_ME_UID;

  // TODO: swap to useTheme() from @/context/ThemeContext once implemented.
  const isDark = useColorScheme() === "dark";
  const colors = isDark ? Colors.dark : Colors.light;

  const insets = useSafeAreaInsets();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  /** id / me -> partner uuid. Invalid or non-numeric ids surface as error. */
  const partnerUid = useMemo(() => {
    try {
      return resolvePartnerUid(String(id ?? ""), me);
    } catch {
      return null;
    }
  }, [id, me]);

  const load = useCallback(async () => {
    if (!partnerUid) {
      setStatus("error");
      return;
    }
    const local = await readHistory(me, partnerUid);
    const newest = local.length > 0 ? local[local.length - 1].sent_at : "";
    const csv = await fetchNewHistoryCsv(me, partnerUid, newest);
    const merged = await mergeHistory(me, partnerUid, parseHistoryRows(csv));
    setMessages(merged);
    // Bump last_read and clear unread only after a successful load.
    await markConversationRead(me, partnerUid);
    setStatus("ready");
  }, [me, partnerUid]);

  useEffect(() => {
    load();
  }, [load]);

  const headerName = partnerUid ? `User ${partnerUid.slice(0, 8)}` : "Unknown";

  const renderItem = ({ item, index }: { item: ChatMessage; index: number }) => {
    const isMe = item.sender === me;
    const showDayDivider =
      index === 0 || dayLabel(messages[index - 1].sent_at) !== dayLabel(item.sent_at);

    return (
      <View
        style={[styles.msgGroup, { alignItems: isMe ? "flex-end" : "flex-start" }]}
      >
        {showDayDivider && (
          <View style={styles.dayDivider}>
            <View style={[styles.dayPill, { backgroundColor: colors.secondaryContainer }]}>
              <Text style={[styles.dayText, { color: colors.text }]}>
                {dayLabel(item.sent_at)}
              </Text>
            </View>
          </View>
        )}

        {/* Outgoing: primary fill; incoming: elevated surface + outline border. */}
        <View
          style={[
            styles.bubble,
            isMe
              ? {
                  backgroundColor: colors.primary,
                  // Softened bottom corner is not in theme.ts (hardcoded).
                  borderBottomRightRadius: 4,
                }
              : {
                  // Elevated surface (#FFFFFF / #2B2332) is not a token (hardcoded).
                  backgroundColor: isDark ? "#2B2332" : "#FFFFFF",
                  borderWidth: 1,
                  borderColor: colors.outline,
                  borderBottomLeftRadius: 4,
                },
          ]}
        >
          <Text
            style={[
              styles.bubbleText,
              { color: isMe ? colors.onPrimary : colors.text },
            ]}
          >
            {item.msg}
          </Text>
        </View>

        {/* Read receipts have no column in the schema, so only the time shows. */}
        <Text style={[styles.msgTime, { color: colors.secondaryText }]}>
          {timeLabel(item.sent_at)}
        </Text>
      </View>
    );
  };

  if (status === "loading") {
    return (
      <View style={[styles.centerScreen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
        <ActivityIndicator color={colors.primary} />
        <Text style={[styles.statusText, { color: colors.secondaryText }]}>Loading conversation...</Text>
      </View>
    );
  }

  if (status === "error" || !partnerUid) {
    return (
      <View style={[styles.centerScreen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
        <Text style={[styles.statusText, { color: colors.secondaryText }]}>
          Invalid conversation link
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      {/* Sticky custom header: back, participant, options */}
      <View style={[styles.header, { borderBottomColor: colors.outline }]}>
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={[styles.iconButton, { backgroundColor: colors.surface }]}
        >
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </Pressable>

        <Text numberOfLines={1} style={[styles.headerName, { color: colors.text }]}>
          {headerName}
        </Text>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Conversation options"
          style={[styles.iconButton, { backgroundColor: colors.surface }]}
        >
          <Ionicons name="ellipsis-vertical" size={20} color={colors.text} />
        </Pressable>
      </View>

      {/* Message thread */}
      <FlatList
        data={messages}
        keyExtractor={messageKey}
        renderItem={renderItem}
        contentContainerStyle={styles.threadContent}
        ListEmptyComponent={
          <Text style={[styles.emptyText, { color: colors.secondaryText }]}>
            No messages yet
          </Text>
        }
      />

      {/* Inert composer: sending is out of scope; rendered for design parity. */}
      <View style={[styles.composer, { borderTopColor: colors.outline, paddingBottom: insets.bottom + 12 }]}>
        <View style={styles.quickReplyRow}>
          {QUICK_REPLIES.map((quickReply) => (
            <View
              key={quickReply}
              style={[styles.quickReplyChip, { backgroundColor: colors.primaryContainer }]}
            >
              <Text style={[styles.quickReplyText, { color: colors.text }]}>{quickReply}</Text>
            </View>
          ))}
        </View>

        <View style={styles.inputRow}>
          <Pressable
            accessibilityLabel="Send photo"
            style={[styles.composerButton, { backgroundColor: colors.surface }]}
          >
            <Ionicons name="camera-outline" size={20} color={colors.text} />
          </Pressable>
          <Pressable
            accessibilityLabel="Suggest meetup location"
            style={[styles.composerButton, { backgroundColor: colors.surface }]}
          >
            <Ionicons name="location-outline" size={20} color={colors.text} />
          </Pressable>
          <TextInput
            editable={false}
            placeholder="Message..."
            placeholderTextColor={colors.secondaryText}
            style={[
              styles.composerInput,
              {
                // Elevated surface is not a token (hardcoded), same as bubbles.
                backgroundColor: isDark ? "#2B2332" : "#FFFFFF",
                borderColor: colors.outline,
                color: colors.text,
              },
            ]}
          />
          <Pressable
            accessibilityLabel="Send message"
            style={[styles.composerButton, { backgroundColor: colors.primary }]}
          >
            <Ionicons name="send" size={18} color={colors.onPrimary} />
          </Pressable>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  centerScreen: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: Spacing.small, // 8
  },
  statusText: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.body, // 14
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.medium, // 12
    paddingHorizontal: Spacing.large, // 16
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  // 40px header buttons are not in theme.ts (hardcoded per guide.md).
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 9999,
    justifyContent: "center",
    alignItems: "center",
  },
  headerName: {
    flex: 1,
    fontFamily: Fonts.headingSemiBold,
    fontSize: FontSizes.chatName, // 16
    textAlign: "center",
  },

  threadContent: {
    padding: Spacing.large, // 16
    gap: Spacing.medium, // 12
  },
  emptyText: {
    textAlign: "center",
    marginTop: Spacing.section, // 24
    fontFamily: Fonts.body,
    fontSize: FontSizes.body, // 14
  },
  msgGroup: {
    gap: 4,
  },
  // Date pills use 12/4 padding and full radius (not in theme.ts, hardcoded).
  dayDivider: {
    width: "100%",
    alignItems: "center",
  },
  dayPill: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 9999,
  },
  dayText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.secondary, // 12
  },
  // 14/10 padding and the 82% width cap come from the design, not theme.ts (hardcoded).
  bubble: {
    maxWidth: "82%",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: BorderRadius.card, // 16
  },
  bubbleText: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.chatMessage, // 14
  },
  msgTime: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.chatTime, // 10
    fontVariant: ["tabular-nums"],
  },

  composer: {
    borderTopWidth: 1,
    paddingHorizontal: Spacing.large, // 16
    paddingTop: Spacing.small, // 8
    gap: Spacing.small, // 8
  },
  quickReplyRow: {
    flexDirection: "row",
    gap: Spacing.small, // 8
  },
  quickReplyChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 9999,
  },
  quickReplyText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.secondary, // 12
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.small, // 8
  },
  // 44px composer controls are not in theme.ts (hardcoded per guide.md).
  composerButton: {
    width: 44,
    height: 44,
    borderRadius: 9999,
    justifyContent: "center",
    alignItems: "center",
  },
  composerInput: {
    flex: 1,
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 9999,
    borderWidth: 1,
    fontFamily: Fonts.body,
    fontSize: FontSizes.body, // 14
  },
});

export default ConversationDetail;
