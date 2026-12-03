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

import { BorderRadius, ControlHeight, Fonts, FontSizes, Spacing } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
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

  // Runs every time the screen is shown, so edits appear when you come back.
  useFocusEffect(
    useCallback(() => {
      getListing(id).then((result) => {
        setListing(result);
        setLoading(false);
      });
    }, [id]),
  );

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
        <Text style={[styles.title, { color: colors.text }]}>Listing not found</Text>
      </View>
    );
  }

  // Sellers see "Edit", everyone else sees "Contact seller".
  const isOwner = session?.user.id === listing.seller_id;

  return (
    <ScrollView>
      {/* Photos: swipe left and right */}
      {listing.images.length > 0 ? (
        <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false}>
          {listing.images.map((uri) => (
            <Image key={uri} source={{ uri }} style={{ width, height: width }} contentFit="cover" />
          ))}
        </ScrollView>
      ) : (
        <View style={[styles.noImage, { backgroundColor: colors.surfaceVariant, height: width * 0.6 }]}>
          <Ionicons name="image-outline" size={48} color={colors.secondaryText} />
        </View>
      )}

      <View style={styles.details}>
        <Text style={[styles.price, { color: colors.primary }]}>${listing.price}</Text>
        <Text style={[styles.title, { color: colors.text }]}>{listing.title}</Text>
        <Text style={[styles.info, { color: colors.secondaryText }]}>
          {listing.condition} · {listing.category} · {listing.location}
        </Text>

        {listing.status === "sold" && (
          <Text style={[styles.sold, { color: colors.error }]}>This item has been sold</Text>
        )}

        <Text style={[styles.heading, { color: colors.text }]}>Description</Text>
        <Text style={[styles.body, { color: colors.text }]}>{listing.description}</Text>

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

        {isOwner ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push(`/listing/edit/${listing.id}`)}
            style={[styles.button, { backgroundColor: colors.primary }]}
          >
            <Text style={[styles.buttonText, { color: colors.onPrimary }]}>Edit listing</Text>
          </Pressable>
        ) : (
          <Pressable
            accessibilityRole="button"
            // TODO: open or create the chat with the seller (Jinglin's Chats screen)
            onPress={() => Alert.alert("Coming soon", "Messaging will be connected later.")}
            style={[styles.button, { backgroundColor: colors.primary }]}
          >
            <Text style={[styles.buttonText, { color: colors.onPrimary }]}>Contact seller</Text>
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
  body: { fontFamily: Fonts.body, fontSize: FontSizes.cardTitle, lineHeight: 22 },
  sellerCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.medium,
    padding: Spacing.medium,
    borderRadius: BorderRadius.card,
  },
  sellerName: { fontFamily: Fonts.headingSemiBold, fontSize: FontSizes.cardTitle },
  button: {
    minHeight: ControlHeight,
    borderRadius: BorderRadius.button,
    alignItems: "center",
    justifyContent: "center",
    marginTop: Spacing.section,
  },
  buttonText: { fontFamily: Fonts.headingSemiBold, fontSize: FontSizes.button },
});
