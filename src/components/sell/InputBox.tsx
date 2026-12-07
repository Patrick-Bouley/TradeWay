import { Ionicons } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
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

type Props = TextInputProps & {
  icon?: ComponentProps<typeof Ionicons>["name"]; // icon on the left
  prefix?: string; // text before the input
  suffix?: string; // text after the input
  hasError?: boolean;
};

// A text box with an optional icon, prefix and suffix
// the sell screen connects it to React Hook Form with a controller.
export default function InputBox({
  icon,
  prefix,
  suffix,
  hasError,
  multiline,
  style,
  ...inputProps
}: Props) {
  const { colors } = useTheme();
  const styles = createStyles(colors);

  return (
    <View
      style={[
        styles.box,
        multiline && styles.multilineBox,
        hasError && { borderColor: colors.error },
      ]}
    >
      {icon && <Ionicons name={icon} size={18} color={colors.secondaryText} />}
      {prefix && <Text style={styles.prefix}>{prefix}</Text>}

      <TextInput
        {...inputProps}
        multiline={multiline}
        placeholderTextColor={colors.secondaryText}
        style={[styles.input, multiline && styles.multilineInput, style]}
      />

      {suffix && <Text style={styles.suffix}>{suffix}</Text>}
    </View>
  );
}

const createStyles = (colors: typeof Colors.light) =>
  StyleSheet.create({
    // box around the input.
    box: {
      flexDirection: "row",
      alignItems: "center",
      minHeight: ControlHeight,
      paddingHorizontal: Spacing.medium,
      gap: Spacing.small,
      borderWidth: 1,
      borderColor: colors.outline,
      borderRadius: BorderRadius.input,
      backgroundColor: colors.background,
    },

    // extra style for the desc
    multilineBox: {
      alignItems: "flex-start",
    },

    // the input inside the box.
    input: {
      flex: 1,
      minWidth: 0,
      fontFamily: Fonts.body,
      fontSize: FontSizes.body,
      color: colors.text,
      paddingVertical: Spacing.medium,
    },

    // extra style for the desc input
    multilineInput: {
      minHeight: 100,
      textAlignVertical: "top",
    },

    // "$" before the price
    prefix: {
      fontFamily: Fonts.bodySemiBold,
      fontSize: FontSizes.body,
      color: colors.primary,
    },

    // "CAD" after the price
    suffix: {
      fontFamily: Fonts.body,
      fontSize: FontSizes.secondary,
      color: colors.secondaryText,
    },
  });
