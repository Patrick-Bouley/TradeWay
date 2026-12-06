import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import EmptyListings from "../../components/listings/EmptyListings";
import ListingGrid from "../../components/listings/ListingGrid";
import { Colors, Fonts, FontSizes, Spacing } from "../../constants/theme";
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
      <Text style={styles.pageTitle}>Saved Listings</Text>

      <Text style={styles.subtitle}>Items you've bookmarked on TradeWay.</Text>

      {!loading && !errorMessage && (
        <Text style={styles.countText}>{listings.length} saved items</Text>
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

    header: {
      marginBottom: Spacing.section,
    },

    pageTitle: {
      fontFamily: Fonts.headingBold,
      fontSize: FontSizes.pageTitle,
      color: colors.text,
      marginBottom: Spacing.small,
    },

    subtitle: {
      fontFamily: Fonts.body,
      fontSize: FontSizes.body,
      color: colors.secondaryText,
      marginBottom: Spacing.medium,
    },

    countText: {
      fontFamily: Fonts.headingSemiBold,
      fontSize: FontSizes.body,
      color: colors.primary,
    },

    errorText: {
      fontFamily: Fonts.body,
      fontSize: FontSizes.secondary,
      color: colors.error,
      marginTop: Spacing.medium,
    },
  });
