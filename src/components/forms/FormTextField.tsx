import { Controller, type Control } from "react-hook-form";
import { StyleSheet, Text, TextInput, View } from "react-native";

import { BorderRadius, ControlHeight, Fonts, FontSizes, Spacing } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { ListingFormValues } from "@/schemas/listing";

type Props = {
  control: Control<ListingFormValues>;
  name: "title" | "description" | "price" | "location";
  label: string;
  multiline?: boolean;
  keyboardType?: "default" | "decimal-pad";
};

// A text box with a label and an error message, connected to the form.
export default function FormTextField({ control, name, label, multiline, keyboardType }: Props) {
  const { colors } = useTheme();

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <View style={styles.wrapper}>
          <Text style={[styles.label, { color: colors.text }]}>{label}</Text>

          <TextInput
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            multiline={multiline}
            keyboardType={keyboardType}
            accessibilityLabel={label}
            style={[
              styles.input,
              multiline && styles.multiline,
              {
                color: colors.text,
                backgroundColor: colors.surface,
                // red border when there is an error
                borderColor: fieldState.error ? colors.error : colors.outline,
              },
            ]}
          />

          {/* The error is written out too, so it isn't only a colour. */}
          {fieldState.error && (
            <Text style={[styles.error, { color: colors.error }]}>
              {fieldState.error.message}
            </Text>
          )}
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: Spacing.large },
  label: { fontFamily: Fonts.bodySemiBold, fontSize: FontSizes.body, marginBottom: Spacing.small },
  input: {
    minHeight: ControlHeight,
    borderWidth: 1,
    borderRadius: BorderRadius.input,
    paddingHorizontal: Spacing.large,
    fontFamily: Fonts.body,
    fontSize: FontSizes.cardTitle,
  },
  multiline: { minHeight: 120, paddingTop: Spacing.medium, textAlignVertical: "top" },
  error: { fontFamily: Fonts.body, fontSize: FontSizes.secondary, marginTop: 4 },
});
