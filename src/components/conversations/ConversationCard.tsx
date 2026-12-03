import { Image, Pressable, StyleSheet, Text, View, useColorScheme } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { Colors, Fonts, FontSizes, Spacing, BorderRadius } from "@/constants/theme";

/**
 * Conversation profile card for the Conversations list.
 *
 * One row = the other participant + a preview of the conversation.
 * Visual reference: guide.md (Screen 1) and chats.html.
 *
 * Assumptions until the data layer exists:
 * - `user` will eventually come from the auth context / a users table.
 *   `displayName` and `avatarUrl` are optional; missing images fall back
 *   to Expo icons (person / image).
 * - Item info (`itemTitle`, `itemPrice`, `itemImageUrl`) is optional
 *   placeholder data; the histories table has no listing columns yet.
 * - `meetupConfirmed` has no source in the schema yet; it renders the
 *   green "Meetup set" badge from the design when set.
 */

/** Shape we expect a participant object to have (mirrors a future auth/user object). */
export interface ConversationUser {
  id: string;
  displayName?: string;
  avatarUrl?: string;
}

export interface ConversationCardProps {
  user: ConversationUser;
  lastMessage: string;
  timestamp: string;
  unreadCount?: number;
  itemTitle?: string;
  itemPrice?: number;
  itemImageUrl?: string;
  meetupConfirmed?: boolean;
  onPress?: () => void;
}

const ConversationCard = ({
  user,
  lastMessage,
  timestamp,
  unreadCount = 0,
  itemTitle,
  itemPrice,
  itemImageUrl,
  meetupConfirmed = false,
  onPress,
}: ConversationCardProps) => {
  // TODO: swap to useTheme() from @/context/ThemeContext once it is implemented.
  const isDark = useColorScheme() === "dark";
  const colors = isDark ? Colors.dark : Colors.light;

  const isUnread = unreadCount > 0;

  // Unread rows use primaryContainer (light) / surfaceVariant (dark); read rows use surface.
  const rowBackground = isUnread
    ? isDark
      ? colors.surfaceVariant
      : colors.primaryContainer
    : colors.surface;

  // Unread rows carry the accent (primary) colour, read rows the muted one.
  const accentColor = isUnread ? colors.primary : colors.secondaryText;

  const hasItemMeta = typeof itemTitle === "string" && itemTitle.length > 0;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Open conversation with ${user.displayName ?? "user"}`}
      style={[
        styles.card,
        {
          backgroundColor: rowBackground,
          borderColor: isUnread ? colors.primary : "transparent",
        },
      ]}
    >
      {/* Avatar (person icon when no url) */}
      <View style={styles.avatarWrap}>
        {user.avatarUrl ? (
          <Image
            source={{ uri: user.avatarUrl }}
            style={[styles.avatar, { borderColor: colors.outline }]}
          />
        ) : (
          <View
            style={[
              styles.avatar,
              styles.avatarFallback,
              { backgroundColor: colors.secondaryContainer, borderColor: colors.outline },
            ]}
          >
            <Ionicons name="person" size={20} color={colors.secondaryText} />
          </View>
        )}
      </View>

      {/* Name / item / preview */}
      <View style={styles.center}>
        <View style={styles.topRow}>
          <Text numberOfLines={1} style={[styles.name, { color: colors.text }]}>
            {user.displayName ?? "Unknown user"}
          </Text>
          <Text style={[styles.timestamp, { color: accentColor }]}>{timestamp}</Text>
        </View>

        <View style={styles.itemMetaRow}>
          {hasItemMeta && (
            <Text numberOfLines={1} style={[styles.itemMeta, { color: accentColor }]}>
              {itemTitle}
              {typeof itemPrice === "number" ? ` · $${itemPrice}` : ""}
            </Text>
          )}
          {meetupConfirmed && (
            <View style={[styles.meetupBadge, { backgroundColor: colors.success }]}>
              {/* onSuccess text is not in theme.ts; hardcoded per design (FFFFFF / 19151F). */}
              <Text style={[styles.meetupText, { color: colors.onPrimary }]}>Meetup set</Text>
            </View>
          )}
        </View>

        <Text
          numberOfLines={1}
          style={[
            styles.preview,
            { color: isUnread ? colors.text : colors.secondaryText },
            isUnread ? styles.previewUnread : null,
          ]}
        >
          {lastMessage}
        </Text>
      </View>

      {/* Item thumbnail + unread badge */}
      <View style={styles.right}>
        {itemImageUrl ? (
          <Image
            source={{ uri: itemImageUrl }}
            style={[styles.thumb, { borderColor: colors.outline }]}
          />
        ) : (
          <View
            style={[styles.thumb, styles.thumbFallback, { backgroundColor: colors.surfaceVariant }]}
          >
            <Ionicons name="image-outline" size={20} color={colors.secondaryText} />
          </View>
        )}
        {isUnread && (
          <View style={[styles.unreadBadge, { backgroundColor: colors.primary }]}>
            <Text style={[styles.unreadText, { color: colors.onPrimary }]}>{unreadCount}</Text>
          </View>
        )}
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.medium, // 12
    padding: Spacing.medium, // 12
    borderRadius: BorderRadius.card, // 16
    borderWidth: 1,
  },

  avatarWrap: {
    position: "relative",
  },
  // 48px circle; full-rounded radius is not in theme.ts (hardcoded).
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 9999,
    borderWidth: 1,
  },
  avatarFallback: {
    alignItems: "center",
    justifyContent: "center",
  },

  center: {
    flex: 1,
    gap: 2,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: Spacing.small,
  },
  name: {
    fontFamily: Fonts.headingSemiBold,
    fontSize: FontSizes.chatName, // 16
    flexShrink: 1,
  },
  timestamp: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.chatTime, // 10
    fontVariant: ["tabular-nums"],
  },
  itemMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  itemMeta: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.secondary, // 12
    fontVariant: ["tabular-nums"],
    flexShrink: 1,
  },
  // Small green status pill (guide.md statusBadge); 6px radius not in theme.ts (hardcoded).
  meetupBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  meetupText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 10,
  },
  preview: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.chatPreview, // 12
  },
  previewUnread: {
    fontFamily: Fonts.bodySemiBold,
  },

  right: {
    alignItems: "flex-end",
    gap: 6,
  },
  // 44px rounded square; 8px radius not in theme.ts (hardcoded per chats.html rounded-sm).
  thumb: {
    width: 44,
    height: 44,
    borderRadius: 8,
    borderWidth: 1,
  },
  thumbFallback: {
    alignItems: "center",
    justifyContent: "center",
    borderColor: "transparent",
  },
  unreadBadge: {
    minWidth: 20,
    height: 20,
    paddingHorizontal: 6,
    borderRadius: 9999,
    alignItems: "center",
    justifyContent: "center",
  },
  unreadText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11, // guide.md unread badge text (hardcoded)
    fontVariant: ["tabular-nums"],
  },
});

export default ConversationCard;
