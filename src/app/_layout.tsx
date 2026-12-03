import { useFonts } from "expo-font";
import { Stack } from "expo-router";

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

// Our shared theme constants and context.
import { Fonts } from "../constants/theme";
import { ThemeProvider, useTheme } from "../context/ThemeContext";

// This handles the colours of the Root Stack headers.
// It needs to be inside ThemeProvider to access useTheme().
const ThemedStack = () => {
  const { colors } = useTheme();

  return (
    <Stack
      screenOptions={{
        headerStyle: {
          backgroundColor: colors.background,
        },
        headerTintColor: colors.text,
        headerTitleStyle: {
          fontFamily: Fonts.headingSemiBold,
        },
      }}
    >
      {/* Hide the extra header above the main tabs. */}
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
    </Stack>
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
    <ThemeProvider>
      <ThemedStack />
    </ThemeProvider>
  );
}
