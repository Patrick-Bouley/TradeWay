import { supabase } from "@/lib/supabase";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";

import {
  BorderRadius,
  ControlHeight,
  Fonts,
  FontSizes,
  Spacing,
} from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { getOrCreateConversation } from "@/lib/chats";
import { getListing } from "@/lib/listings";
import type { Listing } from "@/types/listing";

export default function ListingDetails() {
  // "id" comes from the URL: /listing/3 gives id = "3"
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const { session } = useAuth();
  const { width } = useWindowDimensions();

  const [listing, setListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);

  // Track whether this user has bookmarked the listing.
  const [isSaved, setIsSaved] = useState(false);
  const [savingBookmark, setSavingBookmark] = useState(false);

  // Runs every time the screen is shown, so edits appear when you come back.
  useFocusEffect(
    useCallback(() => {
      getListing(id).then((result) => {
        setListing(result);
        setLoading(false);
      });
    }, [id]),
  );

  // Check whether the current user has saved this listing.
  useFocusEffect(
    useCallback(() => {
      let active = true;

      const checkSaved = async () => {
        if (!session?.user.id || !id) {
          setIsSaved(false);
          return;
        }

        const { data, error } = await supabase
          .from("saved_listings")
          .select("listing_id")
          .eq("user_id", session.user.id)
          .eq("listing_id", id)
          .maybeSingle();

        if (!active) return;

        if (error) {
          console.log("Error checking saved listing:", error.message);
        } else {
          setIsSaved(data !== null);
        }
      };

      checkSaved();

      return () => {
        active = false;
      };
    }, [session?.user.id, id]),
  );

  // Save or remove a listing from this user's bookmarks.
  const toggleSaved = async () => {
    if (!session?.user.id || !listing || savingBookmark) return;

    setSavingBookmark(true);

    try {
      if (isSaved) {
        // Remove an existing bookmark.
        const { error } = await supabase
          .from("saved_listings")
          .delete()
          .eq("user_id", session.user.id)
          .eq("listing_id", listing.id);

        if (error) throw error;

        setIsSaved(false);
      } else {
        // Bookmark the listing.
        const { error } = await supabase.from("saved_listings").insert({
          user_id: session.user.id,
          listing_id: listing.id,
        });

        if (error) throw error;

        setIsSaved(true);
      }
    } catch (error) {
      console.log("Error updating saved listing:", error);

      Alert.alert("Unable to update saved listing", "Please try again.");
    } finally {
      setSavingBookmark(false);
    }
  };

  // Open the listing-specific conversation shared by this buyer and seller.
  const handleContactSeller = async () => {
    if (!session?.user.id || !listing) {
      Alert.alert("Unable to open chat", "Please sign in first.");
      return;
    }
    if (session.user.id === listing.seller_id) return;

    try {
      const conversationId = await getOrCreateConversation(
        listing.id,
        session.user.id,
        listing.seller_id,
      );
      router.push({ pathname: "/chats/[id]", params: { id: conversationId } });
    } catch (error) {
      console.log("Unable to open conversation:", error);
      Alert.alert("Unable to open chat", "Please try again.");
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!listing) {
    return (
      <View style={styles.center}>
        <Text style={[styles.title, { color: colors.text }]}>
          Listing not found
        </Text>
      </View>
    );
  }

  // Sellers see "Edit", everyone else sees "Contact seller".
  const isOwner = session?.user.id === listing.seller_id;

  return (
    <ScrollView>
      {/* Photos: swipe left and right */}
      {listing.images.length > 0 ? (
        <ScrollView
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
        >
          {listing.images.map((uri) => (
            <Image
              key={uri}
              source={{ uri }}
              style={{ width, height: width }}
              contentFit="cover"
            />
          ))}
        </ScrollView>
      ) : (
        <View
          style={[
            styles.noImage,
            { backgroundColor: colors.surfaceVariant, height: width * 0.6 },
          ]}
        >
          <Ionicons
            name="image-outline"
            size={48}
            color={colors.secondaryText}
          />
        </View>
      )}

      <View style={styles.details}>
        <Text style={[styles.price, { color: colors.primary }]}>
          ${listing.price}
        </Text>
        <Text style={[styles.title, { color: colors.text }]}>
          {listing.title}
        </Text>
        <Text style={[styles.info, { color: colors.secondaryText }]}>
          {listing.condition} · {listing.category} · {listing.location}
        </Text>

        {listing.status === "sold" && (
          <Text style={[styles.sold, { color: colors.error }]}>
            This item has been sold
          </Text>
        )}

        <Text style={[styles.heading, { color: colors.text }]}>
          Description
        </Text>
        <Text style={[styles.body, { color: colors.text }]}>
          {listing.description}
        </Text>

        <Text style={[styles.heading, { color: colors.text }]}>Seller</Text>
        <View style={[styles.sellerCard, { backgroundColor: colors.surface }]}>
          <Ionicons name="person-circle" size={44} color={colors.primary} />
          <View>
            <Text style={[styles.sellerName, { color: colors.text }]}>
              {listing.seller.display_name}
            </Text>
            <Text style={[styles.info, { color: colors.secondaryText }]}>
              @{listing.seller.username}
            </Text>
          </View>
        </View>

        {/* Let users save other sellers' active listings. */}
        {!isOwner && listing.status === "active" && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              isSaved ? "Remove from Saved Listings" : "Save Listing"
            }
            disabled={savingBookmark}
            onPress={toggleSaved}
            style={[
              styles.saveButton,
              {
                backgroundColor: isSaved
                  ? colors.primaryContainer
                  : colors.surface,
                borderColor: colors.primary,
                opacity: savingBookmark ? 0.6 : 1,
              },
            ]}
          >
            {savingBookmark ? (
              <ActivityIndicator color={colors.primary} />
            ) : (
              <>
                <Ionicons
                  name={isSaved ? "heart" : "heart-outline"}
                  size={21}
                  color={colors.primary}
                />

                <Text
                  style={[styles.saveButtonText, { color: colors.primary }]}
                >
                  {isSaved ? "Remove from Saved" : "Save Listing"}
                </Text>
              </>
            )}
          </Pressable>
        )}

        {isOwner ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push(`/listing/edit/${listing.id}`)}
            style={[styles.button, { backgroundColor: colors.primary }]}
          >
            <Text style={[styles.buttonText, { color: colors.onPrimary }]}>
              Edit listing
            </Text>
          </Pressable>
        ) : (
          <Pressable
            accessibilityRole="button"
            onPress={handleContactSeller}
            style={[styles.button, { backgroundColor: colors.primary }]}
          >
            <Text style={[styles.buttonText, { color: colors.onPrimary }]}>
              Contact seller
            </Text>
          </Pressable>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  noImage: { alignItems: "center", justifyContent: "center" },
  details: { padding: Spacing.large, gap: Spacing.small },
  price: { fontFamily: Fonts.headingBold, fontSize: FontSizes.pageTitle },
  title: { fontFamily: Fonts.headingBold, fontSize: FontSizes.sectionHeading },
  info: { fontFamily: Fonts.body, fontSize: FontSizes.body },
  sold: { fontFamily: Fonts.headingSemiBold, fontSize: FontSizes.cardTitle },
  heading: {
    fontFamily: Fonts.headingSemiBold,
    fontSize: FontSizes.smallHeading,
    marginTop: Spacing.section,
  },
  body: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.cardTitle,
    lineHeight: 22,
  },
  sellerCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.medium,
    padding: Spacing.medium,
    borderRadius: BorderRadius.card,
  },
  sellerName: {
    fontFamily: Fonts.headingSemiBold,
    fontSize: FontSizes.cardTitle,
  },
  button: {
    minHeight: ControlHeight,
    borderRadius: BorderRadius.button,
    alignItems: "center",
    justifyContent: "center",
    marginTop: Spacing.section,
  },
  buttonText: { fontFamily: Fonts.headingSemiBold, fontSize: FontSizes.button },

  // Save/Unsave listing button.
  saveButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.small,
    minHeight: ControlHeight,
    borderWidth: 1,
    borderRadius: BorderRadius.button,
    marginTop: Spacing.medium,
  },

  saveButtonText: {
    fontFamily: Fonts.headingSemiBold,
    fontSize: FontSizes.button,
  },
});
