import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";

import { Fonts, FontSizes } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";

// The bottom tab bar. Each tab has an icon AND a text label.
export default function TabLayout() {
  const { colors } = useTheme();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.secondaryText,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.outline,
        },
        tabBarLabelStyle: {
          fontFamily: Fonts.headingSemiBold,
          fontSize: FontSizes.secondary,
        },
        headerStyle: { backgroundColor: colors.background },
        headerTitleStyle: { fontFamily: Fonts.headingBold, color: colors.text },
        headerShadowVisible: false,
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          headerShown: false,
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name="home"
              size={24}
              color={focused ? colors.primary : colors.secondaryText}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="browse"
        options={{
          title: "Browse",
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name="search"
              size={24}
              color={focused ? colors.primary : colors.secondaryText}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="sell"
        options={{
          title: "Sell",
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name="add-circle"
              size={24}
              color={focused ? colors.primary : colors.secondaryText}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="chats"
        options={{
          title: "Chats",
          headerShown: false, // the Chats screen draws its own header
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name="chatbubbles"
              size={24}
              color={focused ? colors.primary : colors.secondaryText}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name="person"
              size={24}
              color={focused ? colors.primary : colors.secondaryText}
            />
          ),
        }}
      />
    </Tabs>
  );
}
