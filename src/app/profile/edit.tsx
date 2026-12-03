import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import {
  BorderRadius,
  Colors,
  ControlHeight,
  Fonts,
  FontSizes,
  Spacing,
} from "../../constants/theme";

const EditProfile = () => {
  const router = useRouter();

  // Use Light Mode until ThemeContext is implemented.
  const colors = Colors.light;

  // Temporary profile information until Supabase is connected.
  const [displayName, setDisplayName] = useState("Maya Lin");
  const [username, setUsername] = useState("mayalin_trades");
  const [location, setLocation] = useState("Brooklyn, NY");
  const [bio, setBio] = useState(
    "Vintage book collector, mid century decor enthusiast, and weekend plant propagator. Always happy to bundle!",
  );

  // Temporary Save button until we connect the profile to Supabase.
  const handleSave = () => {
    Alert.alert(
      "Not connected yet",
      "Profile changes will be saved once Supabase is connected.",
    );
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      {/* Profile picture section */}
      <View style={styles.photoCard}>
        <View style={styles.avatar}>
          <Ionicons name="person-outline" size={34} color={colors.primary} />
        </View>

        <Pressable
          style={styles.photoButton}
          onPress={() =>
            Alert.alert(
              "Coming soon",
              "Profile photo uploading is not set up yet.",
            )
          }
        >
          <Ionicons name="camera-outline" size={14} color={colors.primary} />
          <Text style={styles.photoButtonText}>Upload Photo</Text>
        </Pressable>
      </View>

      {/* Profile information form */}
      <View style={styles.formCard}>
        <Text style={styles.label}>Profile Name</Text>
        <TextInput
          style={styles.input}
          value={displayName}
          onChangeText={setDisplayName}
          placeholder="Enter your name"
          placeholderTextColor={colors.secondaryText}
        />

        <Text style={styles.label}>Username</Text>
        <TextInput
          style={styles.input}
          value={username}
          onChangeText={setUsername}
          placeholder="Enter your username"
          placeholderTextColor={colors.secondaryText}
          autoCapitalize="none"
        />

        <Text style={styles.label}>Location</Text>
        <TextInput
          style={styles.input}
          value={location}
          onChangeText={setLocation}
          placeholder="Enter your city or area"
          placeholderTextColor={colors.secondaryText}
        />

        <Text style={styles.helperText}>
          Only your general area will be shown to other users.
        </Text>

        <View style={styles.bioHeader}>
          <Text style={styles.label}>Bio</Text>
          <Text style={styles.helperText}>Optional</Text>
        </View>

        <TextInput
          style={[styles.input, styles.bioInput]}
          value={bio}
          onChangeText={setBio}
          placeholder="Tell others a little about yourself"
          placeholderTextColor={colors.secondaryText}
          multiline
          textAlignVertical="top"
          maxLength={150}
        />

        <Text style={styles.characterCount}>{bio.length} / 150</Text>
      </View>

      {/* Form buttons */}
      <Pressable style={styles.saveButton} onPress={handleSave}>
        <Ionicons name="checkmark" size={18} color={colors.onPrimary} />
        <Text style={styles.saveButtonText}>Save Changes</Text>
      </Pressable>

      <Pressable style={styles.cancelButton} onPress={() => router.back()}>
        <Text style={styles.cancelButtonText}>Cancel</Text>
      </Pressable>
    </ScrollView>
  );
};

export default EditProfile;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },

  content: {
    padding: Spacing.large,
    paddingBottom: Spacing.section,
  },

  // Profile picture
  photoCard: {
    backgroundColor: Colors.light.surface,
    borderRadius: BorderRadius.card,
    padding: Spacing.large,
    alignItems: "center",
    marginBottom: Spacing.medium,
  },

  avatar: {
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 1,
    borderColor: Colors.light.outline,
    backgroundColor: Colors.light.primaryContainer,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.medium,
  },

  photoButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.small,
    backgroundColor: Colors.light.primaryContainer,
    paddingHorizontal: Spacing.large,
    paddingVertical: Spacing.small,
    borderRadius: BorderRadius.button,
  },

  photoButtonText: {
    fontFamily: Fonts.headingSemiBold,
    fontSize: FontSizes.secondary,
    color: Colors.light.primary,
  },

  // Form fields
  formCard: {
    backgroundColor: Colors.light.surface,
    borderRadius: BorderRadius.card,
    padding: Spacing.large,
    marginBottom: Spacing.medium,
  },

  label: {
    fontFamily: Fonts.headingSemiBold,
    fontSize: FontSizes.body,
    color: Colors.light.text,
    marginBottom: Spacing.small,
  },

  input: {
    backgroundColor: Colors.light.background,
    borderRadius: BorderRadius.input,
    minHeight: ControlHeight,
    paddingHorizontal: Spacing.medium,
    marginBottom: Spacing.medium,
    fontFamily: Fonts.body,
    fontSize: FontSizes.body,
    color: Colors.light.text,
  },

  helperText: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.secondary,
    color: Colors.light.secondaryText,
    marginBottom: Spacing.medium,
  },

  bioHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  bioInput: {
    height: 110,
    paddingTop: Spacing.medium,
    marginBottom: Spacing.small,
  },

  characterCount: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.secondary,
    color: Colors.light.secondaryText,
    textAlign: "right",
  },

  // Action buttons
  saveButton: {
    backgroundColor: Colors.light.primary,
    minHeight: ControlHeight,
    borderRadius: BorderRadius.button,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.small,
    marginBottom: Spacing.small,
  },

  saveButtonText: {
    fontFamily: Fonts.headingSemiBold,
    fontSize: FontSizes.button,
    color: Colors.light.onPrimary,
  },

  cancelButton: {
    backgroundColor: Colors.light.surface,
    minHeight: ControlHeight,
    borderRadius: BorderRadius.button,
    alignItems: "center",
    justifyContent: "center",
  },

  cancelButtonText: {
    fontFamily: Fonts.headingSemiBold,
    fontSize: FontSizes.button,
    color: Colors.light.primary,
  },
});
