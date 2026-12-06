
import { Tabs } from "expo-router";

import { useTheme } from "../../context/ThemeContext";
import { Fonts, FontSizes } from "../../constants/theme";

const TabLayout = () => {
  // Get the currently selected Light or Dark Mode colours.
  const { colors } = useTheme();

  return (
    <Tabs
      screenOptions={{
        // Colour of the currently selected tab.
        tabBarActiveTintColor: colors.primary,

        // Colour of the tabs that are not selected.
        tabBarInactiveTintColor: colors.secondaryText,

        // Background and border of the bottom navigation bar.
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.outline,
        },

        // Use our shared font styling for the tab labels.
        tabBarLabelStyle: {
          fontFamily: Fonts.headingSemiBold,
          fontSize: FontSizes.secondary,
        },

        // Style the temporary navigation headers as well.
        headerStyle: {
          backgroundColor: colors.background,
        },
        headerTintColor: colors.text,
        headerTitleStyle: {
          fontFamily: Fonts.headingSemiBold,
        },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Home" }} />
      <Tabs.Screen name="browse" options={{ title: "Browse" }} />
      <Tabs.Screen name="sell" options={{ title: "Sell" }} />
      <Tabs.Screen name="chats" options={{ title: "Chats" }} />
      <Tabs.Screen name="profile" options={{ title: "Profile" }} />
    </Tabs>
  );
};

export default TabLayout;
