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
};

// Shows the listings in two columns.
export default function ListingGrid({ listings, loading, header, empty }: Props) {
  const { colors } = useTheme();

  return (
    <FlatList
      data={listings}
      keyExtractor={(listing) => listing.id}
      numColumns={2}
      columnWrapperStyle={styles.row}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={header}
      // Spinner while loading, otherwise the "nothing found" message.
      ListEmptyComponent={
        loading ? <ActivityIndicator size="large" color={colors.primary} /> : empty
      }
      renderItem={({ item }) => (
        <View style={styles.cell}>
          <ListingCard listing={item} />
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
