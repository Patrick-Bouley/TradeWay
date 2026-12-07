import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BorderRadius, Fonts, FontSizes, Spacing } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import {
  ChatMessage,
  fetchChatProfiles,
  getConversation,
  getMessages,
  markConversationRead,
  sendChatMessage,
} from "@/lib/chats";

/** Chat detail: [id] is a real conversations.id UUID from Supabase. */
const QUICK_REPLIES = ["See you Saturday!", "Can we do Sunday?", "On my way"];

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

const ChatDetail = () => {
  const { id } = useLocalSearchParams<{ id: string }>();

  // Signed-in user; the AuthGuard keeps chat screens signed-in only.
  const { user } = useAuth();
  const me = user?.id;

  // Shared Light/Dark theme from the app context.
  const { theme, colors } = useTheme();
  const isDark = theme === "dark";

  const insets = useSafeAreaInsets();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );

  // The message being typed, and whether it is being sent.
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  // The other person's name (looked up from the profiles table).
  const [partnerName, setPartnerName] = useState<string | null>(null);
  const listRef = useRef<FlatList<ChatMessage>>(null);

  const [partnerUid, setPartnerUid] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!me || !id) return;
    try {
      // This SELECT is protected by the conversation RLS policy.
      const conversation = await getConversation(id);
      const partner =
        conversation.buyer_id === me
          ? conversation.seller_id
          : conversation.buyer_id;
      if (conversation.buyer_id !== me && conversation.seller_id !== me) {
        throw new Error("You are not a participant in this conversation.");
      }
      setPartnerUid(partner);

      const rows = await getMessages(id);
      setMessages(rows);
      // Clear unread messages for the current recipient only.
      await markConversationRead(id, me);
      setStatus("ready");
    } catch (error) {
      console.log("Could not load chat:", error);
      setStatus("error");
    }
  }, [id, me]);

  useEffect(() => {
    load();
    const timer = setInterval(load, 4000);
    return () => clearInterval(timer);
  }, [load]);

  useEffect(() => {
    if (!partnerUid) return;
    fetchChatProfiles([partnerUid])
      .then((profiles) =>
        setPartnerName(profiles[partnerUid]?.displayName ?? null),
      )
      .catch(() => setPartnerName(null));
  }, [partnerUid]);

  const headerName = partnerName ?? "Chat";

  // Send to Supabase, then reload the saved history.
  const handleSend = async () => {
    const text = draft.trim();
    if (!text || !me || !id || sending) return;

    setSending(true);
    try {
      await sendChatMessage(id, me, text);
      setDraft("");
      await load();
    } catch (error) {
      console.log("Message not sent:", error);
      Alert.alert("Message not sent", "Please try again.");
    } finally {
      setSending(false);
    }
  };

  const renderItem = ({
    item,
    index,
  }: {
    item: ChatMessage;
    index: number;
  }) => {
    const isMe = item.sender_id === me;
    const showDayDivider =
      index === 0 ||
      dayLabel(messages[index - 1].created_at) !== dayLabel(item.created_at);

    return (
      <View
        style={[
          styles.msgGroup,
          { alignItems: isMe ? "flex-end" : "flex-start" },
        ]}
      >
        {showDayDivider && (
          <View style={styles.dayDivider}>
            <View
              style={[
                styles.dayPill,
                { backgroundColor: colors.secondaryContainer },
              ]}
            >
              <Text style={[styles.dayText, { color: colors.text }]}>
                {dayLabel(item.created_at)}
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
            {item.content}
          </Text>
        </View>

        {/* Show each message's time; unread tracking uses read_at in Supabase. */}
        <Text style={[styles.msgTime, { color: colors.secondaryText }]}>
          {timeLabel(item.created_at)}
        </Text>
      </View>
    );
  };

  if (status === "loading") {
    return (
      <View
        style={[
          styles.centerScreen,
          { backgroundColor: colors.background, paddingTop: insets.top },
        ]}
      >
        <ActivityIndicator color={colors.primary} />
        <Text style={[styles.statusText, { color: colors.secondaryText }]}>
          Loading chat...
        </Text>
      </View>
    );
  }

  if (status === "error") {
    return (
      <View
        style={[
          styles.centerScreen,
          { backgroundColor: colors.background, paddingTop: insets.top },
        ]}
      >
        <Text style={[styles.statusText, { color: colors.secondaryText }]}>
          Conversation unavailable
        </Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[
        styles.screen,
        { backgroundColor: colors.background, paddingTop: insets.top },
      ]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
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

        <Text
          numberOfLines={1}
          style={[styles.headerName, { color: colors.text }]}
        >
          {headerName}
        </Text>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Chat options"
          style={[styles.iconButton, { backgroundColor: colors.surface }]}
        >
          <Ionicons name="ellipsis-vertical" size={20} color={colors.text} />
        </Pressable>
      </View>

      {/* Message thread */}
      <FlatList
        ref={listRef}
        // Always show the newest message at the bottom.
        onContentSizeChange={() =>
          listRef.current?.scrollToEnd({ animated: true })
        }
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.threadContent}
        ListEmptyComponent={
          <Text style={[styles.emptyText, { color: colors.secondaryText }]}>
            No messages yet
          </Text>
        }
      />

      {/* Message box: type a message and tap send. */}
      <View
        style={[
          styles.composer,
          { borderTopColor: colors.outline, paddingBottom: insets.bottom + 12 },
        ]}
      >
        <View style={styles.quickReplyRow}>
          {QUICK_REPLIES.map((quickReply) => (
            // Tapping a quick reply puts it in the message box.
            <Pressable
              key={quickReply}
              onPress={() => setDraft(quickReply)}
              accessibilityRole="button"
              style={[
                styles.quickReplyChip,
                { backgroundColor: colors.primaryContainer },
              ]}
            >
              <Text style={[styles.quickReplyText, { color: colors.text }]}>
                {quickReply}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.inputRow}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            onSubmitEditing={handleSend}
            returnKeyType="send"
            maxLength={500}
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
            accessibilityRole="button"
            accessibilityLabel="Send message"
            onPress={handleSend}
            disabled={!draft.trim() || sending}
            style={[
              styles.composerButton,
              {
                backgroundColor: colors.primary,
                opacity: !draft.trim() || sending ? 0.5 : 1,
              },
            ]}
          >
            <Ionicons name="send" size={18} color={colors.onPrimary} />
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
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

export default ChatDetail;
