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
} from "react-native";
import { z } from "zod";

import { FormField } from "@/components/FormField";
import { useAuth } from "@/context/AuthContext";

const signUpSchema = z
  .object({
    displayName: z.string().trim().min(1, "Enter your profile name."),
    username: z
      .string()
      .trim()
      .min(3, "At least 3 characters.")
      .max(30, "At most 30 characters.")
      .regex(/^[a-zA-Z0-9_]+$/, "Letters, numbers and underscores only."),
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

  // .refine() runs after every field passes and sees the whole form
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match.",
    path: ["confirmPassword"], // show the error under Confirm Password
  });

type SignUpForm = z.infer<typeof signUpSchema>;

export default function SignUp() {
  const { signUp } = useAuth();
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      displayName: "",
      username: "",
      location: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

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
      // When is email confirmation off, signUp() signs the user in immediately 
      // and AuthGuard redirects to Home.
    } catch (e) {
      setAuthError(e instanceof Error ? e.message : "Sign up failed.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.title}>Create Account</Text>

      <FormField
        control={control}
        name="displayName"
        label="Profile Name"
        error={errors.displayName?.message}
      />
      <FormField
        control={control}
        name="username"
        label="Username"
        error={errors.username?.message}
        autoCapitalize="none"
      />
      <FormField
        control={control}
        name="location"
        label="Location (optional)"
        error={errors.location?.message}
        placeholder="General area only, e.g. Calgary, AB"
      />
      <FormField
        control={control}
        name="email"
        label="Email"
        error={errors.email?.message}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
      />
      <FormField
        control={control}
        name="password"
        label="Password"
        error={errors.password?.message}
        secureTextEntry
        autoCapitalize="none"
      />
      <FormField
        control={control}
        name="confirmPassword"
        label="Confirm Password"
        error={errors.confirmPassword?.message}
        secureTextEntry
        autoCapitalize="none"
      />

      {authError ? <Text style={styles.authError}>{authError}</Text> : null}

      <Pressable
        style={styles.button}
        onPress={() => handleSubmit(onSubmit)()}
        disabled={isSubmitting}
      >
        {isSubmitting ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.buttonText}>Create TradeWay Account</Text>
        )}
      </Pressable>

      <Link href="/sign-in" replace style={styles.link}>
        Already have an account? Log in
      </Link>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: "center", padding: 16 },
  title: { fontSize: 28, fontWeight: "700", marginBottom: 24 },
  authError: { color: "#BA1A1A", marginBottom: 12 },
  button: {
    minHeight: 48,
    borderRadius: 12,
    backgroundColor: "#684A83",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  buttonText: { color: "#FFFFFF", fontSize: 14, fontWeight: "600" },
  link: { marginTop: 16, textAlign: "center", color: "#684A83" },
});
