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

// Validation rules for the Sign In form.
const signInSchema = z.object({
  email: z
    .string()
    .min(1, "Email is required.")
    .email("Enter a valid email address."),

  password: z.string().min(1, "Password is required."),
});

type SignInValues = z.infer<typeof signInSchema>;

const SignIn = () => {
  const router = useRouter();
  const { colors } = useTheme();
  const styles = createStyles(colors);

  // React Hook Form manages the values and validation errors.
  const {
    control,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    mode: "onChange",
    defaultValues: {
      email: "",
      password: "",
    },
  });

  // Temporary submission until Supabase Auth is connected.
  const onSubmit = (values: SignInValues) => {
    Alert.alert(
      "Form Validated",
      "Sign In validation passed. Authentication will be connected later.",
    );
  };

  return (
    <>
      <Stack.Screen options={{ title: "Sign In" }} />

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        {/* Page heading */}
        <Text style={styles.title}>Welcome Back</Text>
        <Text style={styles.subtitle}>Sign in to your TradeWay account.</Text>

        <View style={styles.formCard}>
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
                placeholder="Enter your password"
                placeholderTextColor={colors.secondaryText}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                secureTextEntry
                autoCapitalize="none"
                autoComplete="current-password"
              />
            )}
          />

          {errors.password && (
            <Text style={styles.errorText}>{errors.password.message}</Text>
          )}

          {/* Only allow Sign In when the form is valid. */}
          <Pressable
            style={[styles.button, !isValid && styles.disabledButton]}
            onPress={() => handleSubmit(onSubmit)()}
            disabled={!isValid}
          >
            <Text
              style={[styles.buttonText, !isValid && styles.disabledButtonText]}
            >
              Sign In
            </Text>
          </Pressable>
        </View>

        {/* Navigation to Sign Up */}
        <View style={styles.bottomRow}>
          <Text style={styles.subtitle}>Don't have an account?</Text>

          <Pressable onPress={() => router.push("/sign-up")}>
            <Text style={styles.linkText}>Sign Up</Text>
          </Pressable>
        </View>
      </ScrollView>
    </>
  );
};

export default SignIn;

// Styles use the selected Light or Dark Mode palette.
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
