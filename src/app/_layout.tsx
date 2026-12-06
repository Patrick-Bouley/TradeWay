import { useFonts } from "expo-font";
import { SplashScreen, Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";

import { Inter_400Regular, Inter_600SemiBold, Inter_700Bold } from "@expo-google-fonts/inter";
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from "@expo-google-fonts/plus-jakarta-sans";

import { Fonts } from "@/constants/theme";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { ThemeProvider, useTheme } from "@/context/ThemeContext";

// Keep the splash screen showing until we are ready.
SplashScreen.preventAutoHideAsync();

// The outer layout: loads fonts and wraps the app in the theme and auth providers.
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

// The inner layout: decides which screens the user is allowed to see.
function RootNavigator({ fontsLoaded }: { fontsLoaded: boolean }) {
  const { session, isLoading } = useAuth();
  const { theme, colors } = useTheme();

  const ready = fontsLoaded && !isLoading;

  // Hide the splash screen once the fonts and the saved session are loaded.
  useEffect(() => {
    if (ready) SplashScreen.hide();
  }, [ready]);

  // While loading, show nothing. This stops the sign-in screen flashing on launch.
  if (!ready) return null;

  const isSignedIn = session !== null;

  return (
    <>
      <StatusBar style={theme === "dark" ? "light" : "dark"} />

      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.primary,
          headerTitleStyle: { fontFamily: Fonts.headingSemiBold, color: colors.text },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        {/* Only visible when signed OUT */}
        <Stack.Protected guard={!isSignedIn}>
          <Stack.Screen name="sign-in" options={{ headerShown: false }} />
          <Stack.Screen name="sign-up" options={{ headerShown: false }} />
        </Stack.Protected>

        {/* Only visible when signed IN. Screens outside (tabs) open on top of
            the tab bar, so the tab bar is hidden and a back button shows. */}
        <Stack.Protected guard={isSignedIn}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="listing/[id]" options={{ title: "Listing" }} />
          <Stack.Screen name="listing/edit/[id]" options={{ title: "Edit Listing" }} />
          <Stack.Screen name="chat/[id]" options={{ title: "Chat" }} />
          <Stack.Screen name="profile/edit" options={{ title: "Edit Profile" }} />
          <Stack.Screen name="profile/my-listings" options={{ title: "My Listings" }} />
          <Stack.Screen name="profile/saved-listings" options={{ title: "Saved Listings" }} />
          <Stack.Screen name="profile/settings" options={{ title: "Settings" }} />
        </Stack.Protected>
      </Stack>
    </>
  );
}
