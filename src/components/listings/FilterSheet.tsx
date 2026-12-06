import { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import ChipSelect from "@/components/forms/ChipSelect";
import { BorderRadius, ControlHeight, Fonts, FontSizes, Spacing } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import {
  CATEGORIES,
  CONDITIONS,
  DEFAULT_FILTERS,
  SORT_OPTIONS,
  type Category,
  type Condition,
  type Filters,
  type SortOption,
} from "@/types/listing";

type Props = {
  visible: boolean;
  filters: Filters;
  onApply: (filters: Filters) => void;
  onClose: () => void;
};

// The filter panel that slides up from the bottom of Browse.
export default function FilterSheet({ visible, filters, onApply, onClose }: Props) {
  const { colors } = useTheme();

  // Changes are kept in "draft" until the user taps Apply.
  const [draft, setDraft] = useState(filters);

  const priceInputStyle = [
    styles.input,
    { color: colors.text, backgroundColor: colors.surface, borderColor: colors.outline },
  ];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onShow={() => setDraft(filters)} // start from the current filters
      onRequestClose={onClose}
    >
      {/* Tapping the dark area closes the panel. */}
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close filters" />

      <View style={[styles.sheet, { backgroundColor: colors.background }]}>
        <Text style={[styles.title, { color: colors.text }]}>Filters</Text>

        <ScrollView>
          <Text style={[styles.heading, { color: colors.text }]}>Category</Text>
          <ChipSelect
            options={CATEGORIES}
            value={draft.category}
            // Tapping the selected chip again clears it.
            onChange={(value) =>
              setDraft({ ...draft, category: value === draft.category ? null : (value as Category) })
            }
          />

          <Text style={[styles.heading, { color: colors.text }]}>Condition</Text>
          <ChipSelect
            options={CONDITIONS}
            value={draft.condition}
            onChange={(value) =>
              setDraft({ ...draft, condition: value === draft.condition ? null : (value as Condition) })
            }
          />

          <Text style={[styles.heading, { color: colors.text }]}>Price</Text>
          <View style={styles.priceRow}>
            <TextInput
              value={draft.minPrice}
              onChangeText={(text) => setDraft({ ...draft, minPrice: text })}
              placeholder="Min $"
              placeholderTextColor={colors.secondaryText}
              keyboardType="numeric"
              accessibilityLabel="Minimum price"
              style={priceInputStyle}
            />
            <TextInput
              value={draft.maxPrice}
              onChangeText={(text) => setDraft({ ...draft, maxPrice: text })}
              placeholder="Max $"
              placeholderTextColor={colors.secondaryText}
              keyboardType="numeric"
              accessibilityLabel="Maximum price"
              style={priceInputStyle}
            />
          </View>

          <Text style={[styles.heading, { color: colors.text }]}>Sort by</Text>
          <ChipSelect
            options={SORT_OPTIONS}
            value={draft.sort}
            onChange={(value) => setDraft({ ...draft, sort: value as SortOption })}
          />
        </ScrollView>

        <View style={styles.buttons}>
          <Pressable
            accessibilityRole="button"
            // Reset keeps the search text but clears everything else.
            onPress={() => setDraft({ ...DEFAULT_FILTERS, search: draft.search })}
            style={[styles.button, { borderColor: colors.primary, borderWidth: 1 }]}
          >
            <Text style={[styles.buttonText, { color: colors.primary }]}>Reset</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={() => {
              onApply(draft);
              onClose();
            }}
            style={[styles.button, { backgroundColor: colors.primary }]}
          >
            <Text style={[styles.buttonText, { color: colors.onPrimary }]}>Apply</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)" },
  sheet: {
    maxHeight: "80%",
    padding: Spacing.large,
    borderTopLeftRadius: BorderRadius.card,
    borderTopRightRadius: BorderRadius.card,
  },
  title: { fontFamily: Fonts.headingBold, fontSize: FontSizes.sectionHeading },
  heading: {
    fontFamily: Fonts.headingSemiBold,
    fontSize: FontSizes.smallHeading,
    marginTop: Spacing.section,
    marginBottom: Spacing.small,
  },
  priceRow: { flexDirection: "row", gap: Spacing.medium },
  input: {
    flex: 1,
    minHeight: ControlHeight,
    borderWidth: 1,
    borderRadius: BorderRadius.input,
    paddingHorizontal: Spacing.large,
    fontFamily: Fonts.body,
    fontSize: FontSizes.cardTitle,
  },
  buttons: { flexDirection: "row", gap: Spacing.medium, marginTop: Spacing.section },
  button: {
    flex: 1,
    minHeight: ControlHeight,
    borderRadius: BorderRadius.button,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: { fontFamily: Fonts.headingSemiBold, fontSize: FontSizes.button },
});
