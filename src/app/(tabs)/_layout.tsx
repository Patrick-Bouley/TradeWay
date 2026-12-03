import { Tabs } from "expo-router";

const TabLayout = () => {
  return (
    <Tabs>
      <Tabs.Screen
        name="index"
        options={{ title: "Home" }}
      />

      <Tabs.Screen
        name="browse"
        options={{ title: "Browse" }}
      />

      <Tabs.Screen
        name="sell"
        options={{ title: "Sell" }}
      />

      <Tabs.Screen
        name="Conversations"
        options={{ title: "Conversations" }}
      />

      <Tabs.Screen
        name="profile"
        options={{ title: "Profile" }}
      />
    </Tabs>
  );
};

export default TabLayout;