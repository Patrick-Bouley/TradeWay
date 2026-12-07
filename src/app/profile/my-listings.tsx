import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import EmptyListings from "../../components/listings/EmptyListings";
import ListingGrid from "../../components/listings/ListingGrid";
import {
  BorderRadius,
  Colors,
  Fonts,
  FontSizes,
  Spacing,
} from "../../constants/theme";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { getMyListings } from "../../lib/listings";
import type { Listing, ListingStatus } from "../../types/listing";

// The four filters available on My Listings.
type StatusFilter = "all" | ListingStatus;

const filters: StatusFilter[] = ["all", "active", "sold", "draft"];

const MyListings = () => {
  const router = useRouter();
  const { user } = useAuth();
  const { colors } = useTheme();
  const styles = createStyles(colors);

  // Store the user's listings and selected filter.
  const [listings, setListings] = useState<Listing[]>([]);
  const [selectedFilter, setSelectedFilter] = useState<StatusFilter>("all");
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  // Refresh listings whenever this screen becomes active.
  useFocusEffect(
    useCallback(() => {
      let active = true;

      const loadListings = async () => {
        setLoading(true);
        setErrorMessage("");

        if (!user) {
          setListings([]);
          setLoading(false);
          return;
        }

        try {
          const result = await getMyListings(user.id);

          if (active) {
            setListings(result);
          }
        } catch (error) {
          if (active) {
            setErrorMessage("Unable to load your listings.");
            setListings([]);
          }
        } finally {
          if (active) {
            setLoading(false);
          }
        }
      };

      loadListings();

      return () => {
        active = false;
      };
    }, [user?.id]),
  );

  // Show only listings matching the selected status.
  const visibleListings =
    selectedFilter === "all"
      ? listings
      : listings.filter((listing) => listing.status === selectedFilter);

  // Count listings in each status.
  const activeCount = listings.filter(
    (listing) => listing.status === "active",
  ).length;

  const soldCount = listings.filter(
    (listing) => listing.status === "sold",
  ).length;

  const draftCount = listings.filter(
    (listing) => listing.status === "draft",
  ).length;

  // Display the matching count beside each filter.
  const getFilterCount = (filter: StatusFilter) => {
    if (filter === "all") return listings.length;
    if (filter === "active") return activeCount;
    if (filter === "sold") return soldCount;
    return draftCount;
  };

  // Header passed into Sebastian's ListingGrid.
  const header = (
    <View style={styles.header}>
      {/* Page heading */}
      <View style={styles.headerRow}>
        <View style={styles.headerText}>
          <Text style={styles.pageTitle}>My Listings</Text>
          <Text style={styles.subtitle}>
            Manage the items you've listed on TradeWay.
          </Text>
        </View>
      </View>

      {/* Create a new listing */}
      <Pressable
        style={styles.createButton}
        onPress={() => router.push("/sell")}
        accessibilityRole="button"
        accessibilityLabel="Create a new listing"
      >
        <Ionicons
          name="add-circle-outline"
          size={20}
          color={colors.onPrimary}
        />
        <Text style={styles.createButtonText}>Create Listing</Text>
      </Pressable>

      {/* Status filters */}
      <View style={styles.filterRow}>
        {filters.map((filter) => {
          const selected = selectedFilter === filter;

          return (
            <Pressable
              key={filter}
              onPress={() => setSelectedFilter(filter)}
              style={[styles.filterButton, selected && styles.selectedFilter]}
              accessibilityRole="button"
              accessibilityState={{ selected }}
            >
              <Text
                style={[
                  styles.filterText,
                  selected && styles.selectedFilterText,
                ]}
              >
                {filter.charAt(0).toUpperCase() + filter.slice(1)}
              </Text>

              <Text
                style={[
                  styles.filterCount,
                  selected && styles.selectedFilterText,
                ]}
              >
                {getFilterCount(filter)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Current filter summary */}
      <Text style={styles.resultsText}>
        {visibleListings.length}{" "}
        {selectedFilter === "all" ? "total" : selectedFilter}{" "}
        {visibleListings.length === 1 ? "listing" : "listings"}
      </Text>

      {errorMessage ? (
        <Text style={styles.errorText}>{errorMessage}</Text>
      ) : null}
    </View>
  );

  // Different messages for an empty account and empty filters.
  const empty = errorMessage ? (
    <EmptyListings
      title="Unable to load listings"
      message="There was a problem retrieving your listings."
    />
  ) : listings.length === 0 ? (
    <EmptyListings
      title="No listings yet"
      message="Items you create will appear here."
      buttonLabel="Create a Listing"
      onButtonPress={() => router.push("/sell")}
    />
  ) : (
    <EmptyListings
      title={`No ${selectedFilter} listings`}
      message="You don't have any listings with this status."
      buttonLabel="Show All"
      onButtonPress={() => setSelectedFilter("all")}
    />
  );

  return (
    <View style={styles.container}>
      <ListingGrid
        listings={visibleListings}
        loading={loading}
        header={header}
        empty={empty}
        showStatus
      />
    </View>
  );
};

export default MyListings;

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
    headerRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    headerText: {
      flex: 1,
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

    // Create Listing button
    createButton: {
      minHeight: 48,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: Spacing.small,
      paddingHorizontal: Spacing.large,
      borderRadius: BorderRadius.button,
      backgroundColor: colors.primary,
    },
    createButtonText: {
      fontFamily: Fonts.headingSemiBold,
      fontSize: FontSizes.button,
      color: colors.onPrimary,
    },

    // Listing status filters
    filterRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: Spacing.small,
    },
    filterButton: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      paddingHorizontal: Spacing.medium,
      paddingVertical: Spacing.small,
      borderRadius: BorderRadius.button,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.outline,
    },
    selectedFilter: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    filterText: {
      fontFamily: Fonts.headingSemiBold,
      fontSize: FontSizes.secondary,
      color: colors.text,
    },
    filterCount: {
      fontFamily: Fonts.bodySemiBold,
      fontSize: FontSizes.secondary,
      color: colors.secondaryText,
    },
    selectedFilterText: {
      color: colors.onPrimary,
    },

    // Listing count and errors
    resultsText: {
      fontFamily: Fonts.body,
      fontSize: FontSizes.secondary,
      color: colors.secondaryText,
    },
    errorText: {
      fontFamily: Fonts.body,
      fontSize: FontSizes.secondary,
      color: colors.error,
      marginTop: Spacing.small,
    },
  });
