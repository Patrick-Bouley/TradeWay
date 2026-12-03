import { zodResolver } from "@hookform/resolvers/zod";
import { Stack, useRouter } from "expo-router";
import { Controller, useForm } from "react-hook-form";
import {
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
} from "../constants/theme";
import { useTheme } from "../context/ThemeContext";

// Validation rules for creating an account.
const signUpSchema = z
  .object({
    displayName: z
      .string()
      .trim()
      .min(2, "Display name must be at least 2 characters."),

    username: z
      .string()
      .trim()
      .min(3, "Username must be at least 3 characters.")
      .regex(/^[a-zA-Z0-9_]+$/, "Use only letters, numbers, and underscores."),

    email: z
      .string()
      .trim()
      .min(1, "Email is required.")
      .email("Enter a valid email address."),

    password: z.string().min(8, "Password must be at least 8 characters."),

    confirmPassword: z.string().min(1, "Please confirm your password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

type SignUpValues = z.infer<typeof signUpSchema>;

const SignUp = () => {
  const router = useRouter();
  const { colors } = useTheme();
  const styles = createStyles(colors);

  const {
    control,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    mode: "onChange",
    defaultValues: {
      displayName: "",
      username: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  // Temporary submission until Supabase Auth is ready.
  const onSubmit = (values: SignUpValues) => {
    Alert.alert(
      "Form Validated",
      "Sign Up validation passed. Account creation will be connected later.",
    );
  };

  return (
    <>
      <Stack.Screen options={{ title: "Sign Up" }} />

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>Create an Account</Text>
        <Text style={styles.subtitle}>
          Join TradeWay to buy, sell, and connect.
        </Text>

        <View style={styles.formCard}>
          {/* Display Name */}
          <Text style={styles.label}>Display Name</Text>

          <Controller
            control={control}
            name="displayName"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextInput
                style={styles.input}
                placeholder="Enter your display name"
                placeholderTextColor={colors.secondaryText}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
              />
            )}
          />

          {errors.displayName && (
            <Text style={styles.errorText}>{errors.displayName.message}</Text>
          )}

          {/* Username */}
          <Text style={styles.label}>Username</Text>

          <Controller
            control={control}
            name="username"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextInput
                style={styles.input}
                placeholder="Enter a username"
                placeholderTextColor={colors.secondaryText}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                autoCapitalize="none"
              />
            )}
          />

          {errors.username && (
            <Text style={styles.errorText}>{errors.username.message}</Text>
          )}

          {/* Email */}
          <Text style={styles.label}>Email</Text>

          <Controller
            control={control}
            name="email"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextInput
                style={styles.input}
                placeholder="Enter your email"
                placeholderTextColor={colors.secondaryText}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
              />
            )}
          />

          {errors.email && (
            <Text style={styles.errorText}>{errors.email.message}</Text>
          )}

          {/* Password */}
          <Text style={styles.label}>Password</Text>

          <Controller
            control={control}
            name="password"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextInput
                style={styles.input}
                placeholder="Create a password"
                placeholderTextColor={colors.secondaryText}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                secureTextEntry
                autoCapitalize="none"
                autoComplete="new-password"
              />
            )}
          />

          {errors.password && (
            <Text style={styles.errorText}>{errors.password.message}</Text>
          )}

          {/* Confirm Password */}
          <Text style={styles.label}>Confirm Password</Text>

          <Controller
            control={control}
            name="confirmPassword"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextInput
                style={styles.input}
                placeholder="Enter your password again"
                placeholderTextColor={colors.secondaryText}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                secureTextEntry
                autoCapitalize="none"
                autoComplete="new-password"
              />
            )}
          />

          {errors.confirmPassword && (
            <Text style={styles.errorText}>
              {errors.confirmPassword.message}
            </Text>
          )}

          {/* Only allow account creation when all fields are valid. */}
          <Pressable
            style={[styles.button, !isValid && styles.disabledButton]}
            onPress={() => handleSubmit(onSubmit)()}
            disabled={!isValid}
          >
            <Text
              style={[styles.buttonText, !isValid && styles.disabledButtonText]}
            >
              Create Account
            </Text>
          </Pressable>
        </View>

        {/* Return to Sign In */}
        <View style={styles.bottomRow}>
          <Text style={styles.subtitle}>Already have an account?</Text>

          <Pressable onPress={() => router.replace("/sign-in")}>
            <Text style={styles.linkText}>Sign In</Text>
          </Pressable>
        </View>
      </ScrollView>
    </>
  );
};

export default SignUp;

// The same design values as Sign In.
const createStyles = (colors: typeof Colors.light) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },

    content: {
      padding: Spacing.large,
      paddingTop: Spacing.section,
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

    label: {
      fontFamily: Fonts.headingSemiBold,
      fontSize: FontSizes.body,
      color: colors.text,
      marginBottom: Spacing.small,
    },

    input: {
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.outline,
      borderRadius: BorderRadius.input,
      minHeight: ControlHeight,
      paddingHorizontal: Spacing.medium,
      marginBottom: Spacing.medium,
      fontFamily: Fonts.body,
      fontSize: FontSizes.body,
      color: colors.text,
    },

    errorText: {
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

    // Appearance of the button when the form is invalid.
    disabledButton: {
      backgroundColor: colors.outline,
      opacity: 0.6,
    },

    disabledButtonText: {
      color: colors.secondaryText,
    },

    bottomRow: {
      flexDirection: "row",
      justifyContent: "center",
      alignItems: "center",
      gap: Spacing.small,
      marginTop: Spacing.section,
    },

    linkText: {
      fontFamily: Fonts.headingSemiBold,
      fontSize: FontSizes.body,
      color: colors.primary,
    },
  });
