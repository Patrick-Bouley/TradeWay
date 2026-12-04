import { useFonts } from "expo-font";
import { Stack, useRouter, useSegments } from "expo-router";
import { ReactNode, useEffect } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import {
  Inter_400Regular,
  Inter_600SemiBold,
  Inter_700Bold,
} from "@expo-google-fonts/inter";

import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from "@expo-google-fonts/plus-jakarta-sans";

import { AuthProvider, useAuth } from "@/context/AuthContext";

const AuthGuard = ({children}: {children: ReactNode}) => {
  const { session, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return; // wait until the saved session has loaded

    // listing, chat, and profile are protected screens, but outside of (tabs)
    // so check for the public screens instead of checking for (tabs).
    const onAuthScreen = segments[0] === "sign-in" || segments[0] === "sign-up";

    if (!session && !onAuthScreen) {
      router.replace("/sign-in"); // signed out on a protected screen
    } else if (session && onAuthScreen) {
      router.replace("/"); // signed in but still on Sign In / Sign Up
    }
  }, [session, isLoading, segments]);

  return (
    <>
      {children}
      {/* Cover the screen while the session loads so Home never flashes */}
      {isLoading ? (
        <View style={styles.loading}>
          <ActivityIndicator size="large" />
        </View>
      ) : null}
    </>
  );
};


export default function RootLayout() {
  // Load all shared fonts before displaying the app.
  const [fontsLoaded] = useFonts({
    Inter: Inter_400Regular,
    InterSemiBold: Inter_600SemiBold,
    InterBold: Inter_700Bold,

    PlusJakartaSans: PlusJakartaSans_400Regular,
    PlusJakartaSansSemiBold: PlusJakartaSans_600SemiBold,
    PlusJakartaSansBold: PlusJakartaSans_700Bold,
  });

  // Wait until the fonts are loaded before displaying screens.
  if (!fontsLoaded) {
    return null;
  }

  return (
    <AuthProvider>
      <AuthGuard>
        <Stack>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="sign-in" options={{ headerShown: false }} />
          <Stack.Screen name="sign-up" options={{ headerShown: false }} />
        </Stack>
      </AuthGuard>
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
  position: "absolute",
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
  justifyContent: "center",
  alignItems: "center",
  backgroundColor: "#F7F3FA",
},
});

