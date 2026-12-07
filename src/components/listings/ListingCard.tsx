import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { BorderRadius, Fonts, FontSizes, Spacing } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { Listing } from "@/types/listing";

type Props = {
  listing: Listing;
  showStatus?: boolean;
};

// One listing in the grid: photo, price, title and details.
export default function ListingCard({ listing, showStatus = false }: Props) {
  const { theme, colors } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      // Tapping opens the details screen for this listing.
      onPress={() => router.push(`/listing/${listing.id}`)}
      style={[styles.card, { backgroundColor: colors.surface }]}
    >
      {listing.images.length > 0 ? (
        <Image
          source={{ uri: listing.images[0] }}
          style={styles.image}
          contentFit="cover"
        />
      ) : (
        <View
          style={[
            styles.image,
            styles.noImage,
            { backgroundColor: colors.surfaceVariant },
          ]}
        >
          <Ionicons
            name="image-outline"
            size={32}
            color={colors.secondaryText}
          />
        </View>
      )}

      {/* Only show status when requested by the parent screen */}
      {showStatus && (
        <View
          style={[
            styles.statusBadge,
            {
              backgroundColor:
                listing.status === "active"
                  ? theme === "dark"
                    ? "#1F4935"
                    : "#DCEFE2"
                  : listing.status === "sold"
                    ? theme === "dark"
                      ? "#493827"
                      : "#F8E9D5"
                    : colors.surfaceVariant,
            },
          ]}
        >
          <Text
            style={[
              styles.statusText,
              {
                color:
                  listing.status === "active"
                    ? theme === "dark"
                      ? "#A5E5BA"
                      : "#25633E"
                    : listing.status === "sold"
                      ? theme === "dark"
                        ? "#F0CF9D"
                        : "#89591C"
                      : colors.text,
              },
            ]}
          >
            {listing.status.charAt(0).toUpperCase() + listing.status.slice(1)}
          </Text>
        </View>
      )}

      <View style={styles.body}>
        <Text style={[styles.price, { color: colors.primary }]}>
          ${listing.price}
        </Text>
        <Text numberOfLines={2} style={[styles.title, { color: colors.text }]}>
          {listing.title}
        </Text>
        <Text
          numberOfLines={1}
          style={[styles.details, { color: colors.secondaryText }]}
        >
          {listing.condition} · {listing.location}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, borderRadius: BorderRadius.card, overflow: "hidden" },
  image: { width: "100%", aspectRatio: 1 },
  noImage: { alignItems: "center", justifyContent: "center" },
  body: { padding: Spacing.medium },
  price: { fontFamily: Fonts.headingBold, fontSize: FontSizes.smallHeading },
  title: { fontFamily: Fonts.headingSemiBold, fontSize: FontSizes.cardTitle },
  details: { fontFamily: Fonts.body, fontSize: FontSizes.secondary },
  statusBadge: {
    alignSelf: "flex-start",
    marginHorizontal: Spacing.medium,
    marginTop: Spacing.small,
    paddingHorizontal: Spacing.small,
    paddingVertical: 4,
    borderRadius: BorderRadius.input,
  },
  statusText: {
    fontFamily: Fonts.headingSemiBold,
    fontSize: FontSizes.secondary,
  },
});
