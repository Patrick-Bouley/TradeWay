import type { ReactElement } from "react";
import { ActivityIndicator, FlatList, StyleSheet, View } from "react-native";

import { Spacing } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { Listing } from "@/types/listing";
import ListingCard from "./ListingCard";

type Props = {
  listings: Listing[];
  loading: boolean;
  header: ReactElement; // shown above the cards (the search bar)
  empty: ReactElement; // shown when there are no cards
  showStatus?: boolean; //Shows thew status of the listing on the card. Defaults to false.
};

// Shows the listings in two columns.
export default function ListingGrid({
  listings,
  loading,
  header,
  empty,
  showStatus = false,
}: Props) {
  const { colors } = useTheme();

  // With an odd number of listings, add an empty spot (null) at the end.
  // This keeps the last card the same size as the others.
  const items: (Listing | null)[] =
    listings.length % 2 === 1 ? [...listings, null] : listings;

  return (
    <FlatList
      data={loading ? [] : items}
      keyExtractor={(item, index) => (item ? item.id : "empty-" + index)}
      numColumns={2}
      columnWrapperStyle={styles.row}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={header}
      // Spinner while loading, otherwise the "nothing found" message.
      ListEmptyComponent={
        loading ? (
          <ActivityIndicator size="large" color={colors.primary} />
        ) : (
          empty
        )
      }
      renderItem={({ item }) => (
        <View style={styles.cell}>
          {item && <ListingCard listing={item} showStatus={showStatus} />}
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.large, gap: Spacing.medium },
  row: { gap: Spacing.medium },
  cell: { flex: 1 },
});
