import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import EmptyListings from "../../components/listings/EmptyListings";
import ListingGrid from "../../components/listings/ListingGrid";
import {
  BorderRadius,
  Colors,
  ControlHeight,
  Fonts,
  FontSizes,
  Spacing,
} from "../../constants/theme";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { getSavedListings } from "../../lib/listings";
import type { Listing } from "../../types/listing";

const SavedListings = () => {
  const router = useRouter();
  const { user } = useAuth();
  const { colors } = useTheme();
  const styles = createStyles(colors);

  // Store the listings bookmarked by this account.
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  // Reload saved listings whenever this screen becomes active.
  useFocusEffect(
    useCallback(() => {
      let active = true;

      const loadSavedListings = async () => {
        setLoading(true);
        setErrorMessage("");

        if (!user) {
          setListings([]);
          setLoading(false);
          return;
        }

        try {
          const result = await getSavedListings(user.id);

          if (active) {
            setListings(result);
          }
        } catch (error) {
          console.log("Error loading saved listings:", error);

          if (active) {
            setErrorMessage("Unable to load your saved listings.");
            setListings([]);
          }
        } finally {
          if (active) {
            setLoading(false);
          }
        }
      };

      loadSavedListings();

      // Prevent state updates after leaving the screen.
      return () => {
        active = false;
      };
    }, [user?.id]),
  );

  // Header displayed above the listing grid.
  const header = (
    <View style={styles.header}>
      {/* Page heading */}
      <View style={styles.headerText}>
        <Text style={styles.pageTitle}>Saved Listings</Text>
        <Text style={styles.subtitle}>
          Keep track of items you're interested in on TradeWay.
        </Text>
      </View>

      {/* Browse for more listings */}
      <Pressable
        style={styles.browseButton}
        onPress={() => router.push("/browse")}
        accessibilityRole="button"
        accessibilityLabel="Browse listings"
      >
        <Ionicons name="search-outline" size={20} color={colors.onPrimary} />
        <Text style={styles.browseButtonText}>Browse Listings</Text>
      </Pressable>

      {/* Saved listings count */}
      {!loading && !errorMessage && (
        <View style={styles.countRow}>
          <Ionicons name="bookmark" size={16} color={colors.primary} />
          <Text style={styles.countText}>
            {listings.length} saved{" "}
            {listings.length === 1 ? "listing" : "listings"}
          </Text>
        </View>
      )}

      {errorMessage ? (
        <Text style={styles.errorText}>{errorMessage}</Text>
      ) : null}
    </View>
  );

  // Display different messages for empty results and errors.
  const empty = errorMessage ? (
    <EmptyListings
      title="Unable to load saved listings"
      message="There was a problem retrieving your saved items."
    />
  ) : (
    <EmptyListings
      title="No saved listings yet"
      message="Browse TradeWay and save items you're interested in."
      buttonLabel="Browse Listings"
      onButtonPress={() => router.push("/browse")}
    />
  );

  return (
    <View style={styles.container}>
      <ListingGrid
        listings={listings}
        loading={loading}
        header={header}
        empty={empty}
        showStatus
      />
    </View>
  );
};

export default SavedListings;

// Styling uses our existing Light/Dark Mode colours.
const createStyles = (colors: typeof Colors.light) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },

    // Page header
    header: {
      gap: Spacing.medium,
      marginBottom: Spacing.section,
    },
    headerText: {
      gap: 4,
    },
    pageTitle: {
      fontFamily: Fonts.headingBold,
      fontSize: FontSizes.pageTitle,
      color: colors.text,
    },
    subtitle: {
      fontFamily: Fonts.body,
      fontSize: FontSizes.body,
      color: colors.secondaryText,
      lineHeight: 20,
    },

    // Browse Listings button
    browseButton: {
      minHeight: ControlHeight,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: Spacing.small,
      paddingHorizontal: Spacing.large,
      borderRadius: BorderRadius.button,
      backgroundColor: colors.primary,
    },
    browseButtonText: {
      fontFamily: Fonts.headingSemiBold,
      fontSize: FontSizes.button,
      color: colors.onPrimary,
    },

    // Saved listings count
    countRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.small,
      marginTop: Spacing.small,
    },
    countText: {
      fontFamily: Fonts.headingSemiBold,
      fontSize: FontSizes.body,
      color: colors.primary,
    },

    // Database errors
    errorText: {
      fontFamily: Fonts.body,
      fontSize: FontSizes.secondary,
      color: colors.error,
      marginTop: Spacing.small,
    },
  });
