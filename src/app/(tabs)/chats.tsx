import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import ChatCard from "@/components/chats/ChatCard";
import {
  BorderRadius,
  ControlHeight,
  Fonts,
  FontSizes,
  Spacing,
} from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import {
  ChatProfile,
  ChatSummary,
  fetchChatProfiles,
  listConversations,
} from "@/lib/chats";

/** Chats list. Conversations and messages are loaded directly from Supabase. */

type FilterType = "all" | "buying" | "selling" | "unread";

const FILTERS: { key: FilterType; label: string }[] = [
  { key: "all", label: "All" },
  { key: "buying", label: "Buying" },
  { key: "selling", label: "Selling" },
  { key: "unread", label: "Unread" },
];

/** Readable date for the card timestamp (short forms discarded by design). */
const formatTimestamp = (iso: string) => {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString();
};

const Chats = () => {
  // Signed-in user; the AuthGuard keeps chat screens signed-in only.
  const { user } = useAuth();
  const me = user?.id;

  // Shared Light/Dark theme from the app context.
  const { theme, colors } = useTheme();
  const isDark = theme === "dark";

  const insets = useSafeAreaInsets();

  const [chats, setChats] = useState<ChatSummary[]>([]);
  // Names and pictures of the other people, keyed by user id.
  const [profiles, setProfiles] = useState<Record<string, ChatProfile>>({});
  const [query, setQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<FilterType>("all");
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!me) return;
    try {
      const list = await listConversations(me);
      setChats(list);
      setProfiles(await fetchChatProfiles(list.map((c) => c.partner_id)));
    } catch (error) {
      console.log("Could not load conversations:", error);
    }
  }, [me]);

  // Reload on focus (including when the signed-in user arrives) so unread
  // counts and previews are fresh after visiting a conversation.
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await load();
    } finally {
      setRefreshing(false);
    }
  }, [load]);

  const unreadTotal = useMemo(
    () => chats.filter((c) => c.unread > 0).length,
    [chats],
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return chats.filter((c) => {
      const matchesFilter =
        activeFilter === "all" ||
        (activeFilter === "unread" && c.unread > 0) ||
        (activeFilter === "buying" && c.buyer_id === me) ||
        (activeFilter === "selling" && c.seller_id === me);
      const matchesQuery =
        !q ||
        c.last_msg.toLowerCase().includes(q) ||
        (profiles[c.partner_id]?.displayName ?? "").toLowerCase().includes(q);
      return matchesFilter && matchesQuery;
    });
  }, [chats, profiles, query, activeFilter, me]);

  return (
    <View
      style={[
        styles.screen,
        { backgroundColor: colors.background, paddingTop: insets.top },
      ]}
    >
      {/* Header: title + unread pill */}
      <View style={styles.headerBlock}>
        <View style={styles.titleRow}>
          <Text style={[styles.pageTitle, { color: colors.text }]}>Chats</Text>
          <View
            style={[
              styles.unreadPill,
              { backgroundColor: colors.primaryContainer },
            ]}
          >
            <View
              style={[styles.unreadDot, { backgroundColor: colors.primary }]}
            />
            <Text style={[styles.unreadPillText, { color: colors.text }]}>
              {unreadTotal} unread
            </Text>
          </View>
        </View>

        {/* Search bar */}
        <View
          style={[
            styles.searchBox,
            // Elevated surface (#FFFFFF / #2B2332) is not a theme.ts token (hardcoded).
            {
              backgroundColor: isDark ? "#2B2332" : "#FFFFFF",
              borderColor: colors.outline,
            },
          ]}
        >
          <Ionicons name="search" size={20} color={colors.secondaryText} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search chats..."
            placeholderTextColor={colors.secondaryText}
            style={[styles.searchInput, { color: colors.text }]}
            returnKeyType="search"
            accessibilityLabel="Search chats"
          />
        </View>

        {/* Filter chips */}
        <View style={styles.filterRow}>
          {FILTERS.map((filter) => {
            const selected = activeFilter === filter.key;
            return (
              <Pressable
                key={filter.key}
                onPress={() => setActiveFilter(filter.key)}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: selected ? colors.primary : colors.surface,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterLabel,
                    { color: selected ? colors.onPrimary : colors.text },
                  ]}
                >
                  {filter.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Chat cards */}
      <FlatList
        data={visible}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <ChatCard
            user={{
              id: item.partner_id,
              displayName: profiles[item.partner_id]?.displayName,
              avatarUrl: profiles[item.partner_id]?.avatarUrl ?? undefined,
            }}
            lastMessage={item.last_msg}
            timestamp={formatTimestamp(item.last_sent_at)}
            unreadCount={item.unread}
            itemTitle={item.itemTitle}
            itemPrice={item.itemPrice}
            itemImageUrl={item.itemImageUrl}
            onPress={() => {
              router.push({ pathname: "/chats/[id]", params: { id: item.id } });
            }}
          />
        )}
        ListEmptyComponent={
          <Text style={[styles.emptyText, { color: colors.secondaryText }]}>
            No chats yet
          </Text>
        }
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  headerBlock: {
    paddingHorizontal: Spacing.large, // 16
    paddingTop: Spacing.medium, // 12 (plus safe-area inset above)
    paddingBottom: Spacing.small, // 8
    gap: Spacing.medium, // 12
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  pageTitle: {
    fontFamily: Fonts.headingBold,
    fontSize: FontSizes.pageTitle, // 28
  },
  unreadPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 9999,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 9999,
  },
  // 11px label is not in theme.ts (hardcoded per guide.md label-sm).
  unreadPillText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 11,
    fontVariant: ["tabular-nums"],
  },
  searchBox: {
    minHeight: ControlHeight, // 48
    borderRadius: BorderRadius.input, // 12
    borderWidth: 1,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontFamily: Fonts.body,
    fontSize: FontSizes.body, // 14
    paddingVertical: Spacing.small, // 8
  },
  filterRow: {
    flexDirection: "row",
    gap: Spacing.small, // 8
  },
  // 36px chips are not covered by ControlHeight (hardcoded per guide.md).
  filterChip: {
    minHeight: 36,
    paddingHorizontal: 16,
    borderRadius: 9999,
    justifyContent: "center",
    alignItems: "center",
  },
  filterLabel: {
    fontFamily: Fonts.headingSemiBold,
    fontSize: FontSizes.button, // 14
  },
  listContent: {
    paddingHorizontal: Spacing.large, // 16
    gap: Spacing.small, // 8
    paddingBottom: Spacing.section, // 24
  },
  emptyText: {
    textAlign: "center",
    marginTop: Spacing.section, // 24
    fontFamily: Fonts.body,
    fontSize: FontSizes.body, // 14
  },
});

export default Chats;
