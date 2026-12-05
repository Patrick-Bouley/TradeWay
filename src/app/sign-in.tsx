import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "expo-router";
import { useState } from "react";
import { useForm } from "react-hook-form";
import {
    ActivityIndicator,
    Pressable,
    StyleSheet,
    Text,
    View,
} from "react-native";
import { z } from "zod";

import { FormField } from "@/components/FormField";
import { useAuth } from "@/context/AuthContext";

const signInSchema = z.object({
  email: z.string().trim().pipe(z.email("Enter a valid email.")),
  password: z.string().min(1, "Enter your password."),
});

type SignInForm = z.infer<typeof signInSchema>;

export default function SignIn() {
  const { signIn } = useAuth();
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (data: SignInForm) => {
    try {
      setAuthError(null);
      setIsSubmitting(true);
      await signIn(data.email, data.password);
    } catch (e) {
      setAuthError(e instanceof Error ? e.message : "Sign in failed.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Sign In</Text>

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

      {authError ? <Text style={styles.authError}>{authError}</Text> : null}

      <Pressable
        style={styles.button}
        onPress={() => handleSubmit(onSubmit)()}
        disabled={isSubmitting}
      >
        {isSubmitting ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.buttonText}>Sign In</Text>
        )}
      </Pressable>

      <Link href="/sign-up" replace style={styles.link}>
        Don't have an account? Sign up
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", padding: 16 },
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
