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
  deleteConversation,
  fetchChatProfiles,
  getConversation,
  getMessages,
  markConversationRead,
  sendChatMessage,
  type ChatMessage,
} from "@/lib/chats";

/**
 * Chat detail page.
 *
 * The [id] route parameter is the conversation UUID from Supabase.
 * Messages are stored in the messages table and belong to a conversation.
 * RLS allows only the buyer and seller to access their conversation.
 *
 * Messages are refreshed while the chat is open.
 * The signed-in user's messages appear on the right.
 */

// Each message has its own unique database ID.
const messageKey = (message: ChatMessage) => message.id;

// Display the date for message groups.
const dayLabel = (iso: string) => {
  const date = new Date(iso);

  return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString();
};

// Display the time below each message.
const timeLabel = (iso: string) => {
  const date = new Date(iso);

  return Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
      });
};

const ChatDetail = () => {
  const { id } = useLocalSearchParams<{ id: string }>();

  // Signed-in user.
  const { user } = useAuth();
  const me = user?.id;

  // Shared Light/Dark theme.
  const { theme, colors } = useTheme();
  const isDark = theme === "dark";

  const insets = useSafeAreaInsets();

  // Messages loaded from Supabase.
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );

  // Message input, deleting, and sending state.
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // The other participant's display name.
  const [partnerName, setPartnerName] = useState<string | null>(null);

  const listRef = useRef<FlatList<ChatMessage>>(null);

  // Load the message history for this conversation.
  const load = useCallback(async () => {
    if (!me || !id) return;

    try {
      const history = await getMessages(id);

      // Replace the message list instead of appending duplicates.
      setMessages(history);
      setStatus("ready");

      // Mark incoming messages as read after loading them.
      try {
        await markConversationRead(id, me);
      } catch (error) {
        console.error("Unable to mark messages as read:", error);
      }
    } catch (error) {
      console.error("Error loading chat:", error);
      setStatus("error");
    }
  }, [id, me]);

  // Load messages and refresh them while this screen is open.
  useEffect(() => {
    if (!me || !id) return;

    load();

    // Check Supabase for new messages every four seconds.
    const timer = setInterval(() => {
      load();
    }, 4000);

    return () => clearInterval(timer);
  }, [load, id, me]);

  // Retrieve the other participant's name.
  useEffect(() => {
    if (!me || !id) return;

    let active = true;

    const loadPartner = async () => {
      try {
        // Both users access the same conversation record.
        const conversation = await getConversation(id);

        const partnerId =
          conversation.buyer_id === me
            ? conversation.seller_id
            : conversation.buyer_id;

        const profiles = await fetchChatProfiles([partnerId]);

        if (active) {
          setPartnerName(profiles[partnerId]?.displayName ?? "TradeWay user");
        }
      } catch (error) {
        console.error("Error loading chat participant:", error);
      }
    };

    loadPartner();

    return () => {
      active = false;
    };
  }, [id, me]);

  const headerName = partnerName ?? "Chat";

  // Send the typed message to Supabase.
  const handleSend = async () => {
    const text = draft.trim();

    if (!text || !me || !id || sending) return;

    setSending(true);

    try {
      await sendChatMessage(id, me, text);

      // Clear the message only after a successful send.
      setDraft("");

      // Reload the saved messages from Supabase.
      await load();
    } catch (error) {
      console.error("Message not sent:", error);

      Alert.alert(
        "Message not sent",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSending(false);
    }
  };

  // Delete the conversation and its messages for both participants.
  const handleDeleteChat = () => {
    if (!id || deleting) return;

    Alert.alert(
      "Delete Conversation?",
      "This will permanently delete the conversation and all its messages for both you and the other person. This cannot be undone.",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            setDeleting(true);

            try {
              await deleteConversation(id);

              // Return to the Chats tab after deletion.
              router.replace("/(tabs)/chats");
            } catch (error) {
              console.error("Delete conversation failed:", error);

              Alert.alert(
                "Unable to delete",
                "The conversation could not be deleted. Please try again.",
              );

              setDeleting(false);
            }
          },
        },
      ],
    );
  };

  // Render each message in the conversation.
  const renderItem = ({
    item,
    index,
  }: {
    item: ChatMessage;
    index: number;
  }) => {
    // The signed-in user's messages appear on the right.
    const isMe = item.sender_id === me;

    // Show a date divider when the day changes.
    const showDayDivider =
      index === 0 ||
      dayLabel(messages[index - 1].created_at) !== dayLabel(item.created_at);

    return (
      <View
        style={[
          styles.msgGroup,
          {
            alignItems: isMe ? "flex-end" : "flex-start",
          },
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

        {/* Outgoing messages use primary, incoming messages use surface. */}
        <View
          style={[
            styles.bubble,
            isMe
              ? {
                  backgroundColor: colors.primary,
                  borderBottomRightRadius: 4,
                }
              : {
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
              {
                color: isMe ? colors.onPrimary : colors.text,
              },
            ]}
          >
            {item.content}
          </Text>
        </View>

        {/* Show when the message was sent. */}
        <Text style={[styles.msgTime, { color: colors.secondaryText }]}>
          {timeLabel(item.created_at)}
        </Text>
      </View>
    );
  };

  // Loading state.
  if (status === "loading") {
    return (
      <View
        style={[
          styles.centerScreen,
          {
            backgroundColor: colors.background,
            paddingTop: insets.top,
          },
        ]}
      >
        <ActivityIndicator color={colors.primary} />

        <Text style={[styles.statusText, { color: colors.secondaryText }]}>
          Loading chat...
        </Text>
      </View>
    );
  }

  // Invalid or inaccessible conversation.
  if (status === "error" || !id) {
    return (
      <View
        style={[
          styles.centerScreen,
          {
            backgroundColor: colors.background,
            paddingTop: insets.top,
          },
        ]}
      >
        <Text style={[styles.statusText, { color: colors.secondaryText }]}>
          Unable to load this conversation.
        </Text>

        <Pressable onPress={() => router.back()} accessibilityRole="button">
          <Text style={{ color: colors.primary }}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[
        styles.screen,
        {
          backgroundColor: colors.background,
          paddingTop: insets.top,
        },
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

        {/* Delete conversation option */}
        <Pressable
          onPress={handleDeleteChat}
          disabled={deleting}
          accessibilityRole="button"
          accessibilityLabel="Delete conversation"
          style={[styles.iconButton, { backgroundColor: colors.surface }]}
        >
          <Ionicons name="ellipsis-vertical" size={20} color={colors.text} />
        </Pressable>
      </View>

      {/* Message thread */}
      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={messageKey}
        renderItem={renderItem}
        contentContainerStyle={styles.threadContent}
        onContentSizeChange={() =>
          listRef.current?.scrollToEnd({ animated: true })
        }
        ListEmptyComponent={
          <Text style={[styles.emptyText, { color: colors.secondaryText }]}>
            No messages yet
          </Text>
        }
      />

      {/* Message box and quick replies */}
      <View
        style={[
          styles.composer,
          {
            borderTopColor: colors.outline,
            paddingBottom: insets.bottom + 12,
          },
        ]}
      >
        {/* Message input and send button */}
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

  // 40px header buttons are not in theme.ts.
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

  // Date pills use 12/4 padding and full radius.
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

  // 14/10 padding and 82% width match the chat design.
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

  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.small, // 8
  },

  // 44px composer controls match the chat design.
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
