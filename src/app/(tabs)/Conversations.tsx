import { useCallback, useEffect, useMemo, useState } from "react";
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
  useColorScheme,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Colors, Fonts, FontSizes, Spacing, BorderRadius, ControlHeight } from "@/constants/theme";
import ConversationCard from "@/components/conversations/ConversationCard";
import {
  ConversationSummary,
  listConversations,
  makeConversationId,
  seedPlaceholderConversations,
} from "@/lib/conversations";
import { useAuth } from "@/context/AuthContext";

/**
 * Conversations list (tab page).
 *
 * Data flow: seed placeholder data -> build the list from the local
 * conversations lookup (lib/conversations.ts) -> render ConversationCards.
 * Opening a conversation navigates to /conversations/[id], where the id is
 * the numeric product of the two user uuids (see lib/conversations.ts).
 *
 * Seams until the real dependencies land:
 * - Auth: `useAuth()` is assumed to provide `{ user: { id } }`; until the
 *   context is implemented the page falls back to PLACEHOLDER_ME_UID.
 * - Theme: follows ConversationCard (useColorScheme + Colors), swap to
 *   ThemeContext when it exists.
 * - The backend is replaced by the placeholder seed for now.
 */

/** Demo user id used until the auth context provides the signed-in user. */
const PLACEHOLDER_ME_UID = "5f1e2d3c-4b5a-6978-8a9b-0c1d2e3f4a5b";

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

const Conversations = () => {
  // TODO: keep this one line when the auth context is implemented.
  const { user } = useAuth();
  const me = user?.id ?? PLACEHOLDER_ME_UID;

  // TODO: swap to useTheme() from @/context/ThemeContext once implemented.
  const isDark = useColorScheme() === "dark";
  const colors = isDark ? Colors.dark : Colors.light;

  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [query, setQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<FilterType>("all");
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    await seedPlaceholderConversations(me);
    setConversations(await listConversations(me));
  }, [me]);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const unreadTotal = useMemo(
    () => conversations.filter((c) => c.unread > 0).length,
    [conversations],
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return conversations.filter((c) => {
      // Buying/Selling have no data source yet, so those chips are inert.
      const matchesFilter =
        activeFilter === "all" || (activeFilter === "unread" && c.unread > 0);
      const matchesQuery =
        !q ||
        c.last_msg.toLowerCase().includes(q) ||
        c.partner_id.toLowerCase().includes(q);
      return matchesFilter && matchesQuery;
    });
  }, [conversations, query, activeFilter]);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      {/* Header: title + unread pill */}
      <View style={styles.headerBlock}>
        <View style={styles.titleRow}>
          <Text style={[styles.pageTitle, { color: colors.text }]}>Conversations</Text>
          <View style={[styles.unreadPill, { backgroundColor: colors.primaryContainer }]}>
            <View style={[styles.unreadDot, { backgroundColor: colors.primary }]} />
            <Text style={[styles.unreadPillText, { color: colors.text }]}>{unreadTotal} unread</Text>
          </View>
        </View>

        {/* Search bar */}
        <View
          style={[
            styles.searchBox,
            // Elevated surface (#FFFFFF / #2B2332) is not a theme.ts token (hardcoded).
            { backgroundColor: isDark ? "#2B2332" : "#FFFFFF", borderColor: colors.outline },
          ]}
        >
          <Ionicons name="search" size={20} color={colors.secondaryText} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search conversations..."
            placeholderTextColor={colors.secondaryText}
            style={[styles.searchInput, { color: colors.text }]}
            returnKeyType="search"
            accessibilityLabel="Search conversations"
          />
        </View>

        {/* Filter chips */}
        <View style={styles.filterRow}>
          {FILTERS.map((filter) => {
            const selected = activeFilter === filter.key;
            const inert = filter.key === "buying" || filter.key === "selling";
            return (
              <Pressable
                key={filter.key}
                // No role data in the schema yet: Buying/Selling render but do nothing.
                onPress={inert ? undefined : () => setActiveFilter(filter.key)}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                style={[
                  styles.filterChip,
                  { backgroundColor: selected ? colors.primary : colors.surface },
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

      {/* Conversation cards */}
      <FlatList
        data={visible}
        keyExtractor={(item) => item.partner_id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <ConversationCard
            user={{ id: item.partner_id }}
            lastMessage={item.last_msg}
            timestamp={formatTimestamp(item.last_sent_at)}
            unreadCount={item.unread}
            onPress={() =>
              router.push(`/conversations/${makeConversationId(me, item.partner_id)}`)
            }
          />
        )}
        ListEmptyComponent={
          <Text style={[styles.emptyText, { color: colors.secondaryText }]}>
            No conversations yet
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

export default Conversations;
