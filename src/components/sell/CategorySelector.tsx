import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from "react-native";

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
export default function CategorySelector({ value, onChange, onBlur, hasError }: Props) {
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

      <Modal visible={open} transparent animationType="fade" onRequestClose={close}>
        <Pressable style={styles.backdrop} onPress={close}>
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
                      <Ionicons name="checkmark" size={18} color={colors.primary} />
                    )}
                  </Pressable>
                );
              }}
            />
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

const createStyles = (colors: typeof Colors.light) =>
  StyleSheet.create({
    // The closed dropdown.
    field: {
      flexDirection: "row", 
      alignItems: "center",
      justifyContent: "space-between",
      borderWidth: 1,
      borderColor: colors.outline,
      backgroundColor: colors.background,
    },
    // The chosen category
    value: {
      color: colors.text,
    },
    // dark layer behind the pop up list.
    backdrop: {
      flex: 1, 
      justifyContent: "center", 
      backgroundColor: "rgba(0, 0, 0, 0.4)",
    },
    // The pop-up list.
    sheet: {
      maxHeight: "70%", 
      backgroundColor: colors.background,
    },
    // category at the top of the list.
    sheetTitle: {
      color: colors.text,
    },
    // One category row.
    option: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    // highlight for the chosen category.
    optionSelected: {
      backgroundColor: colors.primaryContainer,
    },
    optionText: {
      color: colors.text,
    },
  });
