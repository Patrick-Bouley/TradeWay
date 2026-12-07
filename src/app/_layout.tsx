import { useFonts } from "expo-font";
import { SplashScreen, Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";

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

import { Fonts } from "@/constants/theme";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { ThemeProvider, useTheme } from "@/context/ThemeContext";

// Keep the splash screen visible while the app loads.
SplashScreen.preventAutoHideAsync();

// Load fonts and provide the shared theme and authentication.
export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Inter: Inter_400Regular,
    InterSemiBold: Inter_600SemiBold,
    InterBold: Inter_700Bold,

    PlusJakartaSans: PlusJakartaSans_400Regular,
    PlusJakartaSansSemiBold: PlusJakartaSans_600SemiBold,
    PlusJakartaSansBold: PlusJakartaSans_700Bold,
  });

  return (
    <ThemeProvider>
      <AuthProvider>
        <RootNavigator fontsLoaded={fontsLoaded} />
      </AuthProvider>
    </ThemeProvider>
  );
}

// Manage navigation based on the user's authentication session.
function RootNavigator({ fontsLoaded }: { fontsLoaded: boolean }) {
  const { session, isLoading } = useAuth();
  const { theme, colors } = useTheme();

  // Wait until fonts and the saved Supabase session have loaded.
  const ready = fontsLoaded && !isLoading;

  useEffect(() => {
    if (ready) {
      SplashScreen.hideAsync();
    }
  }, [ready]);

  // Prevent authentication screens from flashing during startup.
  if (!ready) {
    return null;
  }

  const isSignedIn = session !== null;

  return (
    <>
      {/* Match the status bar icons to Light/Dark Mode. */}
      <StatusBar style={theme === "dark" ? "light" : "dark"} />

      <Stack
        screenOptions={{
          // Show only the back arrow, with no label, on every phone.
          headerBackButtonDisplayMode: "minimal",
          headerStyle: {
            backgroundColor: colors.background,
          },
          headerTintColor: colors.primary,
          headerTitleStyle: {
            fontFamily: Fonts.headingSemiBold,
            color: colors.text,
          },
          headerShadowVisible: false,
          contentStyle: {
            backgroundColor: colors.background,
          },
        }}
      >
        {/* Authentication screens: only accessible when signed out. */}
        <Stack.Protected guard={!isSignedIn}>
          <Stack.Screen name="sign-in" options={{ headerShown: false }} />
          <Stack.Screen name="sign-up" options={{ headerShown: false }} />
        </Stack.Protected>

        {/* Main application screens: only accessible when signed in. */}
        <Stack.Protected guard={isSignedIn}>
          {/* Bottom tab navigation */}
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />

          {/* Listing screens */}
          <Stack.Screen name="listing/[id]" options={{ title: "Listing" }} />
          <Stack.Screen
            name="listing/edit/[id]"
            options={{ title: "Edit Listing" }}
          />

          {/* Conversations are outside the bottom tab navigator. */}
          <Stack.Screen name="chats" options={{ headerShown: false }} />

          {/* Profile screens */}
          <Stack.Screen
            name="profile/edit"
            options={{ title: "Edit Profile" }}
          />
          <Stack.Screen
            name="profile/my-listings"
            options={{ title: "My Listings" }}
          />
          <Stack.Screen
            name="profile/saved-listings"
            options={{ title: "Saved Listings" }}
          />
          <Stack.Screen
            name="profile/settings"
            options={{ title: "Settings" }}
          />
        </Stack.Protected>
      </Stack>
    </>
  );
}
