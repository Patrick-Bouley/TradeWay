import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import {
  BorderRadius,
  Colors,
  ControlHeight,
  Fonts,
  FontSizes,
  Spacing,
} from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { CATEGORIES, type Category } from "@/types/listing";

type Props = {
  value: Category | undefined;
  onChange: (value: Category) => void;
  onBlur?: () => void;
  hasError?: boolean;
};

// dropdown for choosing the category
export default function CategorySelector({
  value,
  onChange,
  onBlur,
  hasError,
}: Props) {
  const { colors } = useTheme();
  const styles = createStyles(colors);

  // is the pop up list open?
  const [open, setOpen] = useState(false);

  const close = () => {
    setOpen(false);
    onBlur?.(); // tells React Hook Form the field was touched
  };

  return (
    <>
      <Pressable
        style={[styles.field, hasError && { borderColor: colors.error }]}
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`Category, ${value ?? "not chosen"}`}
      >
        <Text style={[styles.value, !value && { color: colors.secondaryText }]}>
          {value ?? "Choose"}
        </Text>
        <Ionicons name="chevron-down" size={18} color={colors.text} />
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={close}
      >
        <View style={styles.backdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={close}
            accessibilityLabel="Close category selector"
          />

          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>Category</Text>

            <FlatList
              data={CATEGORIES}
              keyExtractor={(item) => item}
              renderItem={({ item }) => {
                const selected = item === value;

                return (
                  <Pressable
                    style={[styles.option, selected && styles.optionSelected]}
                    onPress={() => {
                      onChange(item);
                      close();
                    }}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                  >
                    <Text style={styles.optionText}>{item}</Text>

                    {selected && (
                      <Ionicons
                        name="checkmark"
                        size={18}
                        color={colors.primary}
                      />
                    )}
                  </Pressable>
                );
              }}
            />
          </View>
        </View>
      </Modal>
    </>
  );
}

const createStyles = (colors: typeof Colors.light) =>
  StyleSheet.create({
    // The closed dropdown.
    field: {
      minHeight: ControlHeight,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: Spacing.medium,
      borderWidth: 1,
      borderColor: colors.outline,
      borderRadius: BorderRadius.input,
      backgroundColor: colors.background,
    },

    // The chosen category
    value: {
      flex: 1,
      fontFamily: Fonts.body,
      fontSize: FontSizes.body,
      color: colors.text,
      marginRight: Spacing.small,
    },

    // dark layer behind the pop up list.
    backdrop: {
      flex: 1,
      justifyContent: "center",
      paddingHorizontal: Spacing.section,
      backgroundColor: "rgba(0, 0, 0, 0.5)",
    },

    // The pop-up list.
    sheet: {
      width: "100%",
      maxHeight: "70%",
      backgroundColor: colors.surface,
      borderRadius: BorderRadius.card,
      padding: Spacing.large,
      overflow: "hidden",
    },

    // category at the top of the list.
    sheetTitle: {
      fontFamily: Fonts.headingBold,
      fontSize: FontSizes.sectionHeading,
      color: colors.text,
      marginBottom: Spacing.medium,
    },

    // One category row.
    option: {
      minHeight: ControlHeight,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: Spacing.medium,
      paddingVertical: Spacing.small,
      borderRadius: BorderRadius.input,
      marginBottom: Spacing.small,
    },

    // highlight for the chosen category.
    optionSelected: {
      backgroundColor: colors.primaryContainer,
    },

    optionText: {
      flex: 1,
      fontFamily: Fonts.body,
      fontSize: FontSizes.body,
      color: colors.text,
    },
  });
