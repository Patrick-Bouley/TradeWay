import { Pressable, StyleSheet, Text, View } from "react-native";

import { useAuth } from "@/context/AuthContext";

export default function Home() {
  const { user, signOut } = useAuth();

  return (
    <View style={styles.container}>
      <Text>Temp Home Page</Text>

      {/* user?. because user is null when signed out */}
      {user?.email ? (
        <Text style={styles.email}>Signed in as {user.email}</Text>
      ) : null}

      {/* TEMPORARY: move this to profile/settings.tsx once Settings is built */}
      <Pressable style={styles.button} onPress={signOut}>
        <Text style={styles.buttonText}>Sign Out</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
  },
  email: { fontSize: 16 },
  button: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
    backgroundColor: "#684A83",
  },
  buttonText: { color: "#FFFFFF", fontWeight: "600" },
});
