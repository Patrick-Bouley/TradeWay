import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "expo-router";
import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { z } from "zod";

import { FormField } from "../components/FormField";
import {
  BorderRadius,
  Colors,
  ControlHeight,
  Fonts,
  FontSizes,
  Spacing,
} from "../constants/theme";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";

// Validate all fields before allowing account creation.
const signUpSchema = z
  .object({
    displayName: z.string().trim().min(1, "Enter your profile name."),

    username: z
      .string()
      .trim()
      .min(3, "At least 3 characters.")
      .max(30, "At most 30 characters.")
      .regex(/^[a-zA-Z0-9_]+$/, "Letters, numbers and underscores only."),

    // Location is optional.
    location: z.string().trim().optional(),

    email: z.string().trim().pipe(z.email("Enter a valid email.")),

    password: z
      .string()
      .min(8, "At least 8 characters.")
      .regex(/[A-Z]/, "Include at least 1 capital letter.")
      .regex(/[0-9]/, "Include at least 1 number.")
      .regex(/[^A-Za-z0-9]/, "Include at least 1 symbol."),

    confirmPassword: z.string().min(1, "Confirm your password."),
  })

  // Both passwords must match.
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match.",
    path: ["confirmPassword"],
  });

type SignUpForm = z.infer<typeof signUpSchema>;

export default function SignUp() {
  // Existing Supabase account creation function.
  const { signUp } = useAuth();

  // Use the selected Light or Dark Mode colours.
  const { colors } = useTheme();
  const styles = createStyles(colors);

  // Track Supabase errors and submission progress.
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Validate whenever the user changes an input.
  const {
    control,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm<SignUpForm>({
    resolver: zodResolver(signUpSchema),
    mode: "onChange",
    defaultValues: {
      displayName: "",
      username: "",
      location: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  // Send valid account information to Supabase.
  const onSubmit = async (data: SignUpForm) => {
    try {
      setAuthError(null);
      setIsSubmitting(true);

      await signUp({
        email: data.email,
        password: data.password,
        username: data.username,
        displayName: data.displayName,
        location: data.location,
      });

      // If Supabase provides a session, AuthGuard
      // redirects the new user to Home automatically.
      // Otherwise, email confirmation may be required.
      Alert.alert(
        "Registration Submitted",
        "If email confirmation is enabled, check your email before signing in.",
      );
    } catch (error) {
      setAuthError(
        error instanceof Error ? error.message : "Account creation failed.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Disable the button when invalid or while submitting.
  const buttonDisabled = !isValid || isSubmitting;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      {/* Page heading */}
      <Text style={styles.title}>Create an Account</Text>

      <Text style={styles.subtitle}>
        Join TradeWay to buy, sell, and connect.
      </Text>

      {/* Registration form */}
      <View style={styles.formCard}>
        <FormField
          control={control}
          name="displayName"
          label="Profile Name"
          error={errors.displayName?.message}
          placeholder="Enter your display name"
        />

        <FormField
          control={control}
          name="username"
          label="Username"
          error={errors.username?.message}
          placeholder="Choose a username"
          autoCapitalize="none"
        />

        <FormField
          control={control}
          name="location"
          label="Location (optional)"
          error={errors.location?.message}
          placeholder="General area, e.g. Calgary, AB"
        />

        <FormField
          control={control}
          name="email"
          label="Email"
          error={errors.email?.message}
          placeholder="Enter your email"
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
        />

        <FormField
          control={control}
          name="password"
          label="Password"
          error={errors.password?.message}
          placeholder="Create a password"
          secureTextEntry
          autoCapitalize="none"
          autoComplete="new-password"
        />

        <Text style={styles.passwordHint}>
          Use at least 8 characters, including a capital letter, a number, and a
          symbol.
        </Text>

        <FormField
          control={control}
          name="confirmPassword"
          label="Confirm Password"
          error={errors.confirmPassword?.message}
          placeholder="Enter your password again"
          secureTextEntry
          autoCapitalize="none"
          autoComplete="new-password"
        />

        {/* Errors returned by Supabase. */}
        {authError ? <Text style={styles.authError}>{authError}</Text> : null}

        {/* Create an account only when every field is valid. */}
        <Pressable
          style={[styles.button, buttonDisabled && styles.disabledButton]}
          onPress={() => handleSubmit(onSubmit)()}
          disabled={buttonDisabled}
        >
          {isSubmitting ? (
            <ActivityIndicator color={colors.onPrimary} />
          ) : (
            <Text
              style={[
                styles.buttonText,
                buttonDisabled && styles.disabledButtonText,
              ]}
            >
              Create Account
            </Text>
          )}
        </Pressable>
      </View>

      {/* Navigation back to Sign In */}
      <View style={styles.bottomRow}>
        <Text style={styles.subtitle}>Already have an account?</Text>

        <Link href="/sign-in" replace style={styles.linkText}>
          Sign In
        </Link>
      </View>
    </ScrollView>
  );
}

// Shared theme colours and TradeWay design constants.
const createStyles = (colors: typeof Colors.light) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },

    content: {
      flexGrow: 1,
      justifyContent: "center",
      padding: Spacing.large,
      paddingVertical: Spacing.section,
    },

    title: {
      fontFamily: Fonts.headingBold,
      fontSize: FontSizes.pageTitle,
      color: colors.text,
      textAlign: "center",
      marginBottom: Spacing.small,
    },

    subtitle: {
      fontFamily: Fonts.body,
      fontSize: FontSizes.body,
      color: colors.secondaryText,
      textAlign: "center",
    },

    formCard: {
      backgroundColor: colors.surface,
      borderRadius: BorderRadius.card,
      padding: Spacing.large,
      marginTop: Spacing.section,
    },

    passwordHint: {
      fontFamily: Fonts.body,
      fontSize: FontSizes.secondary,
      color: colors.secondaryText,
      marginBottom: Spacing.medium,
    },

    authError: {
      fontFamily: Fonts.body,
      fontSize: FontSizes.secondary,
      color: colors.error,
      marginBottom: Spacing.medium,
    },

    button: {
      backgroundColor: colors.primary,
      borderRadius: BorderRadius.button,
      minHeight: ControlHeight,
      alignItems: "center",
      justifyContent: "center",
      marginTop: Spacing.small,
    },

    buttonText: {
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

    bottomRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: Spacing.small,
      marginTop: Spacing.section,
    },

    linkText: {
      fontFamily: Fonts.headingSemiBold,
      fontSize: FontSizes.body,
      color: colors.primary,
    },
  });
