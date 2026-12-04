import { Control, Controller, FieldValues, Path } from "react-hook-form";
import { StyleSheet, Text, TextInput, TextInputProps, View } from "react-native";

type FormFieldProps<T extends FieldValues> = {
  control: Control<T, any, any>;
  name: Path<T>;
  label: string;
  error?: string;
} & Omit<TextInputProps, "value" | "onChangeText" | "onBlur">;

// Text input wired to React Hook For
// Used by Sign In and Sign Up
export function FormField<T extends FieldValues>({
  control,
  name,
  label,
  error,
  ...inputProps
}: FormFieldProps<T>) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <Controller
        control={control}
        name={name}
        render={({ field: { value, onChange, onBlur } }) => (
          <TextInput
            style={[styles.input, error ? styles.inputError : null]}
            value={value ?? ""}
            onChangeText={onChange}
            onBlur={onBlur}
            {...inputProps}
          />
        )}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { marginBottom: 12 },
  label: { fontSize: 14, fontWeight: "600", marginBottom: 4 },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: "#C5B2D6",
    borderRadius: 12,
    paddingHorizontal: 12,
    fontSize: 16,
  },
  inputError: { borderColor: "#BA1A1A" },
  error: { color: "#BA1A1A", fontSize: 12, marginTop: 4 },
});