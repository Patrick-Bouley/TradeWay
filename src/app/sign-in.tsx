import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "expo-router";
import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  ActivityIndicator,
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

// Validate the email and password entered by the user.
const signInSchema = z.object({
  email: z.string().trim().pipe(z.email("Enter a valid email.")),
  password: z.string().min(1, "Enter your password."),
});

type SignInForm = z.infer<typeof signInSchema>;

export default function SignIn() {
  // Get the Supabase authentication function.
  const { signIn } = useAuth();

  // Get the selected Light or Dark Mode colours.
  const { colors } = useTheme();
  const styles = createStyles(colors);

  // Store authentication errors and the submission status.
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Manage form values and validate whenever a field changes.
  const {
    control,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm<SignInForm>({
    resolver: zodResolver(signInSchema),
    mode: "onChange",
    defaultValues: {
      email: "",
      password: "",
    },
  });

  // Sign in with Supabase once the form passes validation.
  const onSubmit = async (data: SignInForm) => {
    try {
      setAuthError(null);
      setIsSubmitting(true);

      await signIn(data.email, data.password);

      // AuthContext updates the session.
      // AuthGuard will redirect the signed-in user to Home.
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "Sign in failed.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // The button is disabled if the form is invalid or submitting.
  const buttonDisabled = !isValid || isSubmitting;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      {/* Page heading */}
      <Text style={styles.title}>Welcome Back</Text>

      <Text style={styles.subtitle}>Sign in to your TradeWay account.</Text>

      {/* Sign In form */}
      <View style={styles.formCard}>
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
          placeholder="Enter your password"
          secureTextEntry
          autoCapitalize="none"
          autoComplete="current-password"
        />

        {/* Show errors returned by Supabase. */}
        {authError ? <Text style={styles.authError}>{authError}</Text> : null}

        {/* Only allow Sign In when both fields are valid. */}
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
              Sign In
            </Text>
          )}
        </Pressable>
      </View>

      {/* Navigation to Sign Up */}
      <View style={styles.bottomRow}>
        <Text style={styles.subtitle}>Don't have an account?</Text>

        <Link href="/sign-up" style={styles.linkText}>
          Sign Up
        </Link>
      </View>
    </ScrollView>
  );
}

// Styles change automatically with the selected theme.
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
      paddingBottom: Spacing.section,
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
