import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { BorderRadius, ControlHeight, Fonts, FontSizes, Spacing } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";

type Props = {
  title: string;
  message: string;
  buttonLabel?: string; // the button only shows if this is given
  onButtonPress?: () => void;
};

// Shown when there is nothing to display (for example, no search results).
export default function EmptyListings({ title, message, buttonLabel, onButtonPress }: Props) {
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      <Ionicons name="search-outline" size={48} color={colors.secondaryText} />
      <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
      <Text style={[styles.message, { color: colors.secondaryText }]}>{message}</Text>

      {buttonLabel && (
        <Pressable
          accessibilityRole="button"
          onPress={onButtonPress}
          style={[styles.button, { backgroundColor: colors.primary }]}
        >
          <Text style={[styles.buttonText, { color: colors.onPrimary }]}>{buttonLabel}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: "center", padding: Spacing.section, gap: Spacing.small },
  title: { fontFamily: Fonts.headingSemiBold, fontSize: FontSizes.sectionHeading },
  message: { fontFamily: Fonts.body, fontSize: FontSizes.body, textAlign: "center" },
  button: {
    minHeight: ControlHeight,
    paddingHorizontal: Spacing.section,
    borderRadius: BorderRadius.button,
    alignItems: "center",
    justifyContent: "center",
    marginTop: Spacing.medium,
  },
  buttonText: { fontFamily: Fonts.headingSemiBold, fontSize: FontSizes.button },
});
