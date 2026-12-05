import { Control, Controller, FieldValues, Path } from "react-hook-form";
import {
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from "react-native";

import {
  BorderRadius,
  Colors,
  ControlHeight,
  Fonts,
  FontSizes,
  Spacing,
} from "../constants/theme";
import { useTheme } from "../context/ThemeContext";

// Properties passed into each form field.
type FormFieldProps<T extends FieldValues> = {
  control: Control<T, any, any>;
  name: Path<T>;
  label: string;
  error?: string;
} & Omit<TextInputProps, "value" | "onChangeText" | "onBlur">;

// Reusable text input for React Hook Form.
// Used by the Sign In and Sign Up screens.
export function FormField<T extends FieldValues>({
  control,
  name,
  label,
  error,
  ...inputProps
}: FormFieldProps<T>) {
  // Use the selected Light or Dark Mode colours.
  const { colors } = useTheme();
  const styles = createStyles(colors);

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>

      {/* Connect the TextInput to React Hook Form. */}
      <Controller
        control={control}
        name={name}
        render={({ field: { value, onChange, onBlur } }) => (
          <TextInput
            {...inputProps}
            style={[styles.input, error ? styles.inputError : null]}
            value={value ?? ""}
            onChangeText={onChange}
            onBlur={onBlur}
            placeholderTextColor={colors.secondaryText}
          />
        )}
      />

      {/* Display the validation error when one exists. */}
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

// Shared styling based on the current theme.
const createStyles = (colors: typeof Colors.light) =>
  StyleSheet.create({
    field: {
      marginBottom: Spacing.medium,
    },

    label: {
      fontFamily: Fonts.headingSemiBold,
      fontSize: FontSizes.body,
      color: colors.text,
      marginBottom: Spacing.small,
    },

    input: {
      backgroundColor: colors.background,
      color: colors.text,
      minHeight: ControlHeight,
      borderWidth: 1,
      borderColor: colors.outline,
      borderRadius: BorderRadius.input,
      paddingHorizontal: Spacing.medium,
      fontFamily: Fonts.body,
      fontSize: FontSizes.body,
    },

    inputError: {
      borderColor: colors.error,
    },

    error: {
      color: colors.error,
      fontFamily: Fonts.body,
      fontSize: FontSizes.secondary,
      marginTop: Spacing.small,
    },
  });
