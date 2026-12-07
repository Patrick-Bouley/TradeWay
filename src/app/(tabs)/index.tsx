import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import ChatCard from "@/components/chats/ChatCard";
import ListingCard from "@/components/listings/ListingCard";
import {
  BorderRadius,
  Colors,
  Fonts,
  FontSizes,
  Spacing,
} from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import {
  fetchChatProfiles,
  listConversations,
  type ChatProfile,
  type ChatSummary,
} from "@/lib/chats";
import {
  getActiveListings,
  getMyListings,
  getSavedListings,
} from "@/lib/listings";
import { supabase } from "@/lib/supabase";
import type { Listing } from "@/types/listing";

export default function Home() {
  const router = useRouter();
  const { user } = useAuth();
  const { colors } = useTheme();
  const styles = createStyles(colors);

  const [displayName, setDisplayName] = useState("");
  const [myListings, setMyListings] = useState<Listing[]>([]);
  const [freshListings, setFreshListings] = useState<Listing[]>([]);
  const [savedCount, setSavedCount] = useState(0);
  const [recentChats, setRecentChats] = useState<ChatSummary[]>([]);
  const [chatProfiles, setChatProfiles] = useState<Record<string, ChatProfile>>(
    {},
  );
  const [loading, setLoading] = useState(true);
  const [chatsLoading, setChatsLoading] = useState(true);

  // Use the user's local time for the greeting.
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  // Format chat dates the same way as the Chats tab.
  const formatChatDate = (iso: string) => {
    const date = new Date(iso);
    return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString();
  };

  // Reload Home data when the screen becomes active.
  useFocusEffect(
    useCallback(() => {
      let active = true;

      const loadHome = async () => {
        if (!user) {
          setLoading(false);
          return;
        }

        setLoading(true);

        try {
          // Get the signed-in user's display name.
          const { data, error } = await supabase
            .from("profiles")
            .select("display_name")
            .eq("id", user.id)
            .single();

          if (error) throw error;

          // Get the listing information for Home.
          const [mine, saved, fresh] = await Promise.all([
            getMyListings(user.id),
            getSavedListings(user.id),
            getActiveListings(),
          ]);

          if (!active) return;

          setDisplayName(data.display_name ?? "");
          setMyListings(mine.filter((listing) => listing.status === "active"));
          setSavedCount(saved.length);
          // Only show listings from other sellers in Fresh near you.
          setFreshListings(
            fresh.filter((listing) => listing.seller_id !== user.id),
          );
        } catch (error) {
          console.log("Error loading Home:", error);
        } finally {
          if (active) setLoading(false);
        }
      };

      // Show up to five of the most recently active conversations.
      const loadRecentChats = async () => {
        if (!user) {
          setRecentChats([]);
          setChatProfiles({});
          setChatsLoading(false);
          return;
        }

        setChatsLoading(true);
        try {
          const chats = (await listConversations(user.id)).slice(0, 5);
          const profiles = await fetchChatProfiles(
            chats.map((chat) => chat.partner_id),
          );

          if (!active) return;
          setRecentChats(chats);
          setChatProfiles(profiles);
        } catch (error) {
          console.log("Error loading recent chats:", error);
          if (active) {
            setRecentChats([]);
            setChatProfiles({});
          }
        } finally {
          if (active) setChatsLoading(false);
        }
      };

      loadHome();
      loadRecentChats();

      return () => {
        active = false;
      };
    }, [user?.id]),
  );

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* TradeWay header */}
        <View style={styles.header}>
          <View style={styles.brand}>
            <View style={styles.brandIcon}>
              <Ionicons
                name="swap-horizontal"
                size={18}
                color={colors.onPrimary}
              />
            </View>
            <Text style={styles.brandText}>TradeWay</Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open settings"
            onPress={() => router.push("/profile/settings")}
            style={styles.settingsButton}
          >
            <Ionicons
              name="settings-outline"
              size={22}
              color={colors.primary}
            />
          </Pressable>
        </View>

        {/* Greeting */}
        <Text style={styles.greeting}>
          {greeting}
          {displayName ? `, ${displayName}` : ""}
        </Text>

        {/* My Listings */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>My Listings</Text>

          <View style={styles.headerActions}>
            <Pressable
              style={styles.savedButton}
              onPress={() => router.push("/profile/saved-listings")}
            >
              <Ionicons name="heart" size={14} color={colors.primary} />
              <Text style={styles.actionText}>Saved ({savedCount})</Text>
            </Pressable>

            <Pressable onPress={() => router.push("/profile/my-listings")}>
              <Text style={styles.actionText}>Manage</Text>
            </Pressable>
          </View>
        </View>

        {loading ? (
          <ActivityIndicator color={colors.primary} />
        ) : myListings.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalList}
          >
            {myListings.slice(0, 5).map((listing) => (
              <Pressable
                key={listing.id}
                style={styles.myListingCard}
                onPress={() => router.push(`/listing/${listing.id}`)}
              >
                {listing.images.length > 0 ? (
                  <Image
                    source={{ uri: listing.images[0] }}
                    style={styles.myListingImage}
                    contentFit="cover"
                  />
                ) : (
                  <View style={styles.noImage}>
                    <Ionicons
                      name="image-outline"
                      size={24}
                      color={colors.secondaryText}
                    />
                  </View>
                )}

                <View style={styles.myListingInfo}>
                  <Text style={styles.myListingPrice}>${listing.price}</Text>
                  <Text style={styles.myListingTitle} numberOfLines={2}>
                    {listing.title}
                  </Text>
                  <Text style={styles.myListingStatus}>Active</Text>
                </View>
              </Pressable>
            ))}
          </ScrollView>
        ) : (
          <Text style={styles.emptyText}>
            You don't have any active listings yet.
          </Text>
        )}

        {/* Fresh Listings */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Fresh near you</Text>

          <Pressable onPress={() => router.push("/(tabs)/browse")}>
            <Text style={styles.actionText}>See all</Text>
          </Pressable>
        </View>

        {loading ? (
          <ActivityIndicator color={colors.primary} />
        ) : freshListings.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalList}
          >
            {freshListings.slice(0, 8).map((listing) => (
              <View key={listing.id} style={styles.freshCard}>
                <ListingCard listing={listing} />
              </View>
            ))}
          </ScrollView>
        ) : (
          <Text style={styles.emptyText}>
            No active listings available yet.
          </Text>
        )}

        {/* Recent Chats - from Supabase */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent chats</Text>

          <Pressable onPress={() => router.push("/(tabs)/chats")}>
            <Text style={styles.actionText}>View all</Text>
          </Pressable>
        </View>

        {chatsLoading ? (
          <ActivityIndicator color={colors.primary} />
        ) : recentChats.length > 0 ? (
          <View style={styles.recentChatList}>
            {recentChats.map((chat) => (
              <ChatCard
                key={chat.id}
                user={{
                  id: chat.partner_id,
                  displayName: chatProfiles[chat.partner_id]?.displayName,
                  avatarUrl:
                    chatProfiles[chat.partner_id]?.avatarUrl ?? undefined,
                }}
                lastMessage={chat.last_msg}
                timestamp={formatChatDate(chat.last_sent_at)}
                unreadCount={chat.unread}
                itemTitle={chat.itemTitle}
                itemPrice={chat.itemPrice}
                itemImageUrl={chat.itemImageUrl}
                onPress={() =>
                  router.push({
                    pathname: "/chats/[id]",
                    params: { id: chat.id },
                  })
                }
              />
            ))}
          </View>
        ) : (
          <View style={styles.chatsPlaceholder}>
            <Ionicons
              name="chatbubbles-outline"
              size={28}
              color={colors.secondaryText}
            />
            <Text style={styles.emptyText}>
              Your recent conversations will appear here.
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (colors: typeof Colors.light) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    scrollView: {
      flex: 1,
    },
    content: {
      padding: Spacing.large,
      paddingBottom: Spacing.section,
      gap: Spacing.medium,
    },
    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    brand: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.small,
    },
    brandIcon: {
      width: 32,
      height: 32,
      borderRadius: BorderRadius.input,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
    },
    brandText: {
      fontFamily: Fonts.headingSemiBold,
      fontSize: FontSizes.cardTitle,
      color: colors.text,
    },
    settingsButton: {
      padding: Spacing.small,
    },
    greeting: {
      fontFamily: Fonts.headingBold,
      fontSize: FontSizes.sectionHeading,
      color: colors.text,
    },
    sectionHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginTop: Spacing.medium,
    },
    sectionTitle: {
      fontFamily: Fonts.headingSemiBold,
      fontSize: FontSizes.cardTitle,
      color: colors.text,
    },
    headerActions: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.medium,
    },
    savedButton: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      backgroundColor: colors.surface,
      paddingHorizontal: Spacing.small,
      paddingVertical: 6,
      borderRadius: BorderRadius.input,
    },
    actionText: {
      fontFamily: Fonts.headingSemiBold,
      fontSize: FontSizes.secondary,
      color: colors.primary,
    },
    horizontalList: {
      gap: Spacing.medium,
    },
    myListingCard: {
      width: 175,
      minHeight: 78,
      backgroundColor: colors.surface,
      borderRadius: BorderRadius.card,
      padding: Spacing.small,
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.small,
    },
    myListingImage: {
      width: 62,
      height: 62,
      borderRadius: BorderRadius.input,
    },
    noImage: {
      width: 62,
      height: 62,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.surfaceVariant,
      borderRadius: BorderRadius.input,
    },
    myListingInfo: {
      flex: 1,
      gap: 2,
    },
    myListingPrice: {
      fontFamily: Fonts.headingBold,
      fontSize: FontSizes.body,
      color: colors.primary,
    },
    myListingTitle: {
      fontFamily: Fonts.body,
      fontSize: FontSizes.secondary,
      color: colors.text,
    },
    myListingStatus: {
      fontFamily: Fonts.body,
      fontSize: 10,
      color: colors.secondaryText,
    },
    freshCard: {
      width: 165,
    },
    recentChatList: {
      gap: Spacing.small,
    },
    chatsPlaceholder: {
      backgroundColor: colors.surface,
      borderRadius: BorderRadius.card,
      padding: Spacing.section,
      alignItems: "center",
      justifyContent: "center",
      gap: Spacing.small,
    },
    emptyText: {
      fontFamily: Fonts.body,
      fontSize: FontSizes.secondary,
      color: colors.secondaryText,
    },
  });
