import { Pressable, StyleSheet, Text, View } from "react-native";

import { Fonts, FontSizes, Spacing } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";

type Props = {
  options: readonly string[];
  value: string | null | undefined;
  onChange: (value: string) => void;
};

// A row of buttons where one can be selected (like a radio button group).
export default function ChipSelect({ options, value, onChange }: Props) {
  const { colors } = useTheme();

  return (
    <View style={styles.row}>
      {options.map((option) => {
        const selected = option === value;

        return (
          <Pressable
            key={option}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onChange(option)}
            style={[
              styles.chip,
              {
                backgroundColor: selected ? colors.primary : colors.surface,
                borderColor: selected ? colors.primary : colors.outline,
              },
            ]}
          >
            <Text style={[styles.text, { color: selected ? colors.onPrimary : colors.text }]}>
              {option}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.small },
  chip: { paddingHorizontal: Spacing.large, paddingVertical: 10, borderRadius: 999, borderWidth: 1 },
  text: { fontFamily: Fonts.bodySemiBold, fontSize: FontSizes.body },
});
