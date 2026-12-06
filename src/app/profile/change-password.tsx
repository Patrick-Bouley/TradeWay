import { Ionicons } from "@expo/vector-icons";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { z } from "zod";

import {
  BorderRadius,
  Colors,
  ControlHeight,
  Fonts,
  FontSizes,
  Spacing,
} from "../../constants/theme";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { supabase } from "../../lib/supabase";

// Use the same password requirements as Sign Up.
const passwordSchema = z
  .object({
    newPassword: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .regex(/[A-Z]/, "Include at least one capital letter.")
      .regex(/[0-9]/, "Include at least one number.")
      .regex(/[^A-Za-z0-9]/, "Include at least one symbol."),

    confirmPassword: z.string().min(1, "Confirm your new password."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

type PasswordForm = z.infer<typeof passwordSchema>;

const ChangePassword = () => {
  const router = useRouter();
  const { user } = useAuth();
  const { colors } = useTheme();
  const styles = createStyles(colors);

  // Track password update progress and errors.
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  // Control whether the passwords are visible.
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  // Validate both password fields as the user types.
  const {
    control,
    handleSubmit,
    formState: { errors, isValid, isDirty },
  } = useForm<PasswordForm>({
    resolver: zodResolver(passwordSchema),
    mode: "onChange",
    defaultValues: {
      newPassword: "",
      confirmPassword: "",
    },
  });

  // Update the password for the signed-in Supabase user.
  const onSubmit = async (values: PasswordForm) => {
    if (!user || saving) return;

    setSaving(true);
    setSaveError("");

    try {
      const { error } = await supabase.auth.updateUser({
        password: values.newPassword,
      });

      if (error) {
        throw error;
      }

      Alert.alert(
        "Password Updated",
        "Your password has been changed successfully.",
        [
          {
            text: "OK",
            onPress: () => router.back(),
          },
        ],
      );
    } catch (error) {
      console.log("Error updating password:", error);

      setSaveError(
        error instanceof Error
          ? error.message
          : "Unable to update your password. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  // Only allow submission when both fields are valid.
  const saveDisabled = !user || !isValid || !isDirty || saving;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      {/* Page heading */}
      <Text style={styles.title}>Change Password</Text>

      <Text style={styles.subtitle}>
        Update your password to keep your TradeWay account secure.
      </Text>

      <View style={styles.formCard}>
        {/* New Password */}
        <Text style={styles.label}>New Password</Text>

        <Controller
          control={control}
          name="newPassword"
          render={({ field: { onChange, onBlur, value } }) => (
            <View style={styles.inputRow}>
              <TextInput
                style={styles.input}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                placeholder="Enter your new password"
                placeholderTextColor={colors.secondaryText}
                secureTextEntry={!showNew}
                autoCapitalize="none"
                autoComplete="new-password"
              />

              <Pressable
                style={styles.eyeButton}
                onPress={() => setShowNew(!showNew)}
                accessibilityLabel={
                  showNew ? "Hide new password" : "Show new password"
                }
              >
                <Ionicons
                  name={showNew ? "eye-off-outline" : "eye-outline"}
                  size={22}
                  color={colors.secondaryText}
                />
              </Pressable>
            </View>
          )}
        />

        {errors.newPassword && (
          <Text style={styles.errorText}>{errors.newPassword.message}</Text>
        )}

        <Text style={styles.helperText}>
          At least 8 characters, including a capital letter, a number, and a
          symbol.
        </Text>

        {/* Confirm New Password */}
        <Text style={styles.label}>Confirm New Password</Text>

        <Controller
          control={control}
          name="confirmPassword"
          render={({ field: { onChange, onBlur, value } }) => (
            <View style={styles.inputRow}>
              <TextInput
                style={styles.input}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                placeholder="Confirm your new password"
                placeholderTextColor={colors.secondaryText}
                secureTextEntry={!showConfirm}
                autoCapitalize="none"
                autoComplete="new-password"
              />

              <Pressable
                style={styles.eyeButton}
                onPress={() => setShowConfirm(!showConfirm)}
                accessibilityLabel={
                  showConfirm
                    ? "Hide confirmed password"
                    : "Show confirmed password"
                }
              >
                <Ionicons
                  name={showConfirm ? "eye-off-outline" : "eye-outline"}
                  size={22}
                  color={colors.secondaryText}
                />
              </Pressable>
            </View>
          )}
        />

        {errors.confirmPassword && (
          <Text style={styles.errorText}>{errors.confirmPassword.message}</Text>
        )}
      </View>

      {/* Display any errors returned by Supabase. */}
      {saveError ? <Text style={styles.errorText}>{saveError}</Text> : null}

      {/* Only enable Update Password when the form is valid. */}
      <Pressable
        style={[styles.saveButton, saveDisabled && styles.disabledButton]}
        onPress={() => handleSubmit(onSubmit)()}
        disabled={saveDisabled}
      >
        {saving ? (
          <ActivityIndicator color={colors.onPrimary} />
        ) : (
          <Text
            style={[
              styles.saveButtonText,
              saveDisabled && styles.disabledButtonText,
            ]}
          >
            Update Password
          </Text>
        )}
      </Pressable>

      {/* Return to Settings without updating the password. */}
      <Pressable
        style={styles.cancelButton}
        onPress={() => router.back()}
        disabled={saving}
      >
        <Text style={styles.cancelButtonText}>Cancel</Text>
      </Pressable>
    </ScrollView>
  );
};

export default ChangePassword;

// Use our shared TradeWay Light/Dark Mode colours.
const createStyles = (colors: typeof Colors.light) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },

    content: {
      padding: Spacing.large,
      paddingBottom: Spacing.section,
    },

    title: {
      fontFamily: Fonts.headingBold,
      fontSize: FontSizes.pageTitle,
      color: colors.text,
      marginBottom: Spacing.small,
    },

    subtitle: {
      fontFamily: Fonts.body,
      fontSize: FontSizes.body,
      color: colors.secondaryText,
      marginBottom: Spacing.section,
    },

    formCard: {
      backgroundColor: colors.surface,
      borderRadius: BorderRadius.card,
      padding: Spacing.large,
      marginBottom: Spacing.large,
    },

    label: {
      fontFamily: Fonts.headingSemiBold,
      fontSize: FontSizes.body,
      color: colors.text,
      marginBottom: Spacing.small,
    },

    inputRow: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.outline,
      borderRadius: BorderRadius.input,
      marginBottom: Spacing.medium,
    },

    input: {
      flex: 1,
      minHeight: ControlHeight,
      paddingHorizontal: Spacing.medium,
      fontFamily: Fonts.body,
      fontSize: FontSizes.body,
      color: colors.text,
    },

    eyeButton: {
      paddingHorizontal: Spacing.medium,
      minHeight: ControlHeight,
      justifyContent: "center",
    },

    errorText: {
      fontFamily: Fonts.body,
      fontSize: FontSizes.secondary,
      color: colors.error,
      marginBottom: Spacing.medium,
    },

    helperText: {
      fontFamily: Fonts.body,
      fontSize: FontSizes.secondary,
      color: colors.secondaryText,
      marginBottom: Spacing.large,
    },

    saveButton: {
      backgroundColor: colors.primary,
      minHeight: ControlHeight,
      borderRadius: BorderRadius.button,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: Spacing.small,
    },

    saveButtonText: {
      fontFamily: Fonts.headingSemiBold,
      fontSize: FontSizes.button,
      color: colors.onPrimary,
    },

    disabledButton: {
      backgroundColor: colors.outline,
      opacity: 0.6,
    },

    disabledButtonText: {
      color: colors.secondaryText,
    },

    cancelButton: {
      minHeight: ControlHeight,
      borderRadius: BorderRadius.button,
      backgroundColor: colors.surface,
      alignItems: "center",
      justifyContent: "center",
    },

    cancelButtonText: {
      fontFamily: Fonts.headingSemiBold,
      fontSize: FontSizes.button,
      color: colors.primary,
    },
  });
