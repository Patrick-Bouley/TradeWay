import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";

import EmptyListings from "@/components/listings/EmptyListings";
import FilterSheet from "@/components/listings/FilterSheet";
import ListingGrid from "@/components/listings/ListingGrid";
import {
  BorderRadius,
  ControlHeight,
  Fonts,
  FontSizes,
  Spacing,
} from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { filterListings } from "@/lib/filterListings";
import { getActiveListings } from "@/lib/listings";
import { DEFAULT_FILTERS, type Filters, type Listing } from "@/types/listing";

export default function Browse() {
  const { colors } = useTheme();

  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [sheetOpen, setSheetOpen] = useState(false);

  // Reload the listings every time this screen comes into view.
  useFocusEffect(
    useCallback(() => {
      getActiveListings().then((result) => {
        setListings(result);
        setLoading(false);
      });
    }, []),
  );

  // The listings that match the search and filters.
  const visibleListings = filterListings(listings, filters);

  // True when the user has changed anything from the defaults.
  const filtersChanged =
    JSON.stringify(filters) !== JSON.stringify(DEFAULT_FILTERS);

  // The search bar and filter button above the grid.
  const header = (
    <View style={styles.header}>
      <View
        style={[
          styles.searchBox,
          { backgroundColor: colors.surface, borderColor: colors.outline },
        ]}
      >
        <Ionicons name="search" size={20} color={colors.secondaryText} />
        <TextInput
          value={filters.search}
          onChangeText={(text) => setFilters({ ...filters, search: text })}
          placeholder="Search listings"
          placeholderTextColor={colors.secondaryText}
          accessibilityLabel="Search listings"
          style={[styles.searchInput, { color: colors.text }]}
        />
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Open filters"
        onPress={() => setSheetOpen(true)}
        style={[styles.filterButton, { backgroundColor: colors.primary }]}
      >
        <Ionicons name="options" size={22} color={colors.onPrimary} />
      </Pressable>
    </View>
  );

  // What to show when no listings match.
  const empty = filtersChanged ? (
    <EmptyListings
      title="No listings found"
      message="Try a different search or clear your filters."
      buttonLabel="Clear search and filters"
      onButtonPress={() => setFilters(DEFAULT_FILTERS)}
    />
  ) : (
    <EmptyListings
      title="No listings yet"
      message="New listings will show up here."
    />
  );

  return (
    <View style={styles.container}>
      <ListingGrid
        listings={visibleListings}
        loading={loading}
        header={header}
        empty={empty}
      />

      <FilterSheet
        visible={sheetOpen}
        filters={filters}
        onApply={setFilters}
        onClose={() => setSheetOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", gap: Spacing.medium },
  searchBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.small,
    minHeight: ControlHeight,
    paddingHorizontal: Spacing.large,
    borderWidth: 1,
    borderRadius: BorderRadius.input,
  },
  searchInput: {
    flex: 1,
    fontFamily: Fonts.body,
    fontSize: FontSizes.cardTitle,
  },
  filterButton: {
    width: ControlHeight,
    height: ControlHeight,
    borderRadius: BorderRadius.button,
    alignItems: "center",
    justifyContent: "center",
  },
});
