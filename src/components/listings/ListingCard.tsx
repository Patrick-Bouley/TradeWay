import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { BorderRadius, Fonts, FontSizes, Spacing } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { Listing } from "@/types/listing";

type Props = { listing: Listing };

// One listing in the grid: photo, price, title and details.
export default function ListingCard({ listing }: Props) {
  const { colors } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      // Tapping opens the details screen for this listing.
      onPress={() => router.push(`/listing/${listing.id}`)}
      style={[styles.card, { backgroundColor: colors.surface }]}
    >
      {listing.images.length > 0 ? (
        <Image source={{ uri: listing.images[0] }} style={styles.image} contentFit="cover" />
      ) : (
        <View style={[styles.image, styles.noImage, { backgroundColor: colors.surfaceVariant }]}>
          <Ionicons name="image-outline" size={32} color={colors.secondaryText} />
        </View>
      )}

      <View style={styles.body}>
        <Text style={[styles.price, { color: colors.primary }]}>${listing.price}</Text>
        <Text numberOfLines={2} style={[styles.title, { color: colors.text }]}>
          {listing.title}
        </Text>
        <Text numberOfLines={1} style={[styles.details, { color: colors.secondaryText }]}>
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
});
