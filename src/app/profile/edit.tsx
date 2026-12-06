import { Ionicons } from "@expo/vector-icons";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { z } from "zod";
import { getAvatarUrl, uploadAvatar } from "../../lib/avatars";

import {
  BorderRadius,
  Colors,
  ControlHeight,
  Fonts,
  FontSizes,
  Spacing,
} from "../../constants/theme";

import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { supabase } from "../../lib/supabase";

// Validation rules for editing profile information.
const profileSchema = z.object({
  displayName: z.string().trim().min(1, "Profile name is required."),

  username: z
    .string()
    .trim()
    .min(3, "Username must have at least 3 characters.")
    .max(30, "Username cannot exceed 30 characters.")
    .regex(
      /^[a-zA-Z0-9_]+$/,
      "Only letters, numbers, and underscores are allowed.",
    ),

  location: z.string().trim(),

  bio: z.string().max(150, "Bio cannot exceed 150 characters."),
});

type ProfileForm = z.infer<typeof profileSchema>;

const EditProfile = () => {
  const router = useRouter();

  // Get the signed-in user and current theme.
  const { user } = useAuth();
  const { colors } = useTheme();
  const styles = createStyles(colors);

  // Track loading and database errors.
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  // Store the avatar image and upload progress.
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  // Manage and validate the editable profile fields.
  const {
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isValid, isDirty },
  } = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    mode: "onChange",
    defaultValues: {
      displayName: "",
      username: "",
      location: "",
      bio: "",
    },
  });

  // Watch the bio so its character count updates while typing.
  const bio = watch("bio");

  // Load existing profile information when Edit Profile opens.
  useEffect(() => {
    let active = true;

    const loadProfile = async () => {
      if (!user) {
        setLoading(false);
        setSaveError("You must be signed in to edit your profile.");
        return;
      }

      setLoading(true);

      const { data, error } = await supabase
        .from("profiles")
        .select("display_name, username, location, bio, avatar_url")
        .eq("id", user.id)
        .single();

      if (!active) return;

      if (error) {
        console.log("Error loading profile:", error.message);
        setSaveError("Unable to load your profile.");
      } else {
        // Fill the form with the saved Supabase values.
        reset({
          displayName: data.display_name ?? "",
          username: data.username ?? "",
          location: data.location ?? "",
          bio: data.bio ?? "",
        });

        setSaveError("");

        // Get a display URL for the saved profile picture.
        try {
          const imageUrl = await getAvatarUrl(data.avatar_url);

          if (active) {
            setAvatarUrl(imageUrl);
          }
        } catch (error) {
          console.log("Error loading avatar:", error);

          if (active) {
            setAvatarUrl(null);
          }
        }
      }

      // Finish loading after retrieving the profile and avatar.
      if (active) {
        setLoading(false);
      }
    };

    loadProfile();

    return () => {
      active = false;
    };
  }, [user?.id, reset]);

  // Save valid changes to the current user's profile.
  const onSubmit = async (values: ProfileForm) => {
    if (!user || saving) return;

    setSaving(true);
    setSaveError("");

    const { data, error } = await supabase
      .from("profiles")
      .update({
        display_name: values.displayName.trim(),
        username: values.username.trim(),
        location: values.location.trim(),
        bio: values.bio.trim(),
      })
      .eq("id", user.id)
      .select("id")
      .single();

    if (error || !data) {
      console.log("Error saving profile:", error?.message);

      // A username may already belong to another account.
      if (error?.code === "23505") {
        setSaveError("That username is already taken.");
      } else {
        setSaveError("Unable to save your changes. Please try again.");
      }
    } else {
      // Return to Profile, which refreshes when focused.
      router.back();
    }

    setSaving(false);
  };

  // Select and upload a new profile picture.
  const handleUploadAvatar = async () => {
    // Make sure someone is signed in and an upload isn't already running.
    if (!user || uploadingAvatar) return;

    setUploadingAvatar(true);

    try {
      // Open the photo library and upload the selected image.
      const filePath = await uploadAvatar(user.id);

      // Do nothing if the user cancels image selection.
      if (!filePath) return;

      // Get a temporary URL to display the uploaded photo.
      const imageUrl = await getAvatarUrl(filePath);
      setAvatarUrl(imageUrl);

      Alert.alert("Photo Updated", "Your profile picture has been saved.");
    } catch (error) {
      console.log("Error uploading avatar:", error);

      Alert.alert(
        "Upload Failed",
        error instanceof Error
          ? error.message
          : "Unable to upload your profile picture.",
      );
    } finally {
      setUploadingAvatar(false);
    }
  };

  // Only enable Save when the form is valid and modified.
  const saveDisabled = loading || saving || !isValid || !isDirty;

  if (loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.helperText}>Loading profile...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      {/* Profile picture section */}
      <View style={styles.photoCard}>
        <View style={styles.avatar}>
          {avatarUrl ? (
            <Image source={{ uri: avatarUrl }} style={styles.avatarImage} />
          ) : (
            <Ionicons name="person-outline" size={34} color={colors.primary} />
          )}
        </View>

        <Pressable
          style={styles.photoButton}
          onPress={handleUploadAvatar}
          disabled={uploadingAvatar}
        >
          {uploadingAvatar ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <Ionicons name="camera-outline" size={14} color={colors.primary} />
          )}

          <Text style={styles.photoButtonText}>
            {uploadingAvatar ? "Uploading..." : "Upload Photo"}
          </Text>
        </Pressable>
      </View>

      {/* Profile information form */}
      <View style={styles.formCard}>
        {/* Display name */}
        <Text style={styles.label}>Profile Name</Text>

        <Controller
          control={control}
          name="displayName"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              style={styles.input}
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              placeholder="Enter your name"
              placeholderTextColor={colors.secondaryText}
            />
          )}
        />

        {errors.displayName && (
          <Text style={styles.errorText}>{errors.displayName.message}</Text>
        )}

        {/* Username */}
        <Text style={styles.label}>Username</Text>

        <Controller
          control={control}
          name="username"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              style={styles.input}
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              placeholder="Enter your username"
              placeholderTextColor={colors.secondaryText}
              autoCapitalize="none"
            />
          )}
        />

        {errors.username && (
          <Text style={styles.errorText}>{errors.username.message}</Text>
        )}

        {/* Location */}
        <Text style={styles.label}>Location</Text>

        <Controller
          control={control}
          name="location"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              style={styles.input}
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              placeholder="Enter your city or area"
              placeholderTextColor={colors.secondaryText}
            />
          )}
        />

        <Text style={styles.helperText}>
          Only your general area will be shown to other users.
        </Text>

        {/* Bio */}
        <View style={styles.bioHeader}>
          <Text style={styles.label}>Bio</Text>
          <Text style={styles.helperText}>Optional</Text>
        </View>

        <Controller
          control={control}
          name="bio"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              style={[styles.input, styles.bioInput]}
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              placeholder="Tell others a little about yourself"
              placeholderTextColor={colors.secondaryText}
              multiline
              textAlignVertical="top"
              maxLength={150}
            />
          )}
        />

        <Text style={styles.characterCount}>{bio?.length ?? 0} / 150</Text>

        {errors.bio && (
          <Text style={styles.errorText}>{errors.bio.message}</Text>
        )}
      </View>

      {/* Show database errors without losing entered values. */}
      {saveError ? <Text style={styles.errorText}>{saveError}</Text> : null}

      {/* Save changes only when the form is valid and modified. */}
      <Pressable
        style={[styles.saveButton, saveDisabled && styles.disabledButton]}
        onPress={() => handleSubmit(onSubmit)()}
        disabled={saveDisabled}
      >
        {saving ? (
          <ActivityIndicator color={colors.onPrimary} />
        ) : (
          <>
            <Ionicons
              name="checkmark"
              size={18}
              color={saveDisabled ? colors.secondaryText : colors.onPrimary}
            />
            <Text
              style={[
                styles.saveButtonText,
                saveDisabled && styles.disabledButtonText,
              ]}
            >
              Save Changes
            </Text>
          </>
        )}
      </Pressable>

      {/* Cancel without saving */}
      <Pressable
        style={styles.cancelButton}
        onPress={() => router.back()}
        disabled={saving}
      >
        <Text style={styles.cancelButtonText}>Cancel</Text>
      </Pressable>
    </ScrollView>
  );
};

export default EditProfile;

const createStyles = (colors: typeof Colors.light) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      padding: Spacing.large,
      paddingBottom: Spacing.section,
    },
    // Profile picture
    photoCard: {
      backgroundColor: colors.surface,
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
      borderColor: colors.outline,
      backgroundColor: colors.primaryContainer,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: Spacing.medium,
    },
    // Display the uploaded image inside the circular avatar.
    avatarImage: {
      width: "100%",
      height: "100%",
      borderRadius: 42,
    },
    photoButton: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.small,
      backgroundColor: colors.primaryContainer,
      paddingHorizontal: Spacing.large,
      paddingVertical: Spacing.small,
      borderRadius: BorderRadius.button,
    },
    photoButtonText: {
      fontFamily: Fonts.headingSemiBold,
      fontSize: FontSizes.secondary,
      color: colors.primary,
    },
    // Form fields
    formCard: {
      backgroundColor: colors.surface,
      borderRadius: BorderRadius.card,
      padding: Spacing.large,
      marginBottom: Spacing.medium,
    },
    label: {
      fontFamily: Fonts.headingSemiBold,
      fontSize: FontSizes.body,
      color: colors.text,
      marginBottom: Spacing.small,
    },
    input: {
      backgroundColor: colors.background,
      borderRadius: BorderRadius.input,
      minHeight: ControlHeight,
      paddingHorizontal: Spacing.medium,
      marginBottom: Spacing.medium,
      fontFamily: Fonts.body,
      fontSize: FontSizes.body,
      color: colors.text,
    },
    helperText: {
      fontFamily: Fonts.body,
      fontSize: FontSizes.secondary,
      color: colors.secondaryText,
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
      color: colors.secondaryText,
      textAlign: "right",
    },
    // Action buttons
    saveButton: {
      backgroundColor: colors.primary,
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
      color: colors.onPrimary,
    },
    cancelButton: {
      backgroundColor: colors.surface,
      minHeight: ControlHeight,
      borderRadius: BorderRadius.button,
      alignItems: "center",
      justifyContent: "center",
    },
    cancelButtonText: {
      fontFamily: Fonts.headingSemiBold,
      fontSize: FontSizes.button,
      color: colors.primary,
    },
    // Center the loading indicator.
    centered: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      padding: Spacing.large,
    },
    // Show validation or database errors.
    errorText: {
      fontFamily: Fonts.body,
      fontSize: FontSizes.secondary,
      color: colors.error,
      marginBottom: Spacing.medium,
    },
    // Grey out the Save Changes button when unavailable.
    disabledButton: {
      backgroundColor: colors.outline,
      opacity: 0.6,
    },
    disabledButtonText: {
      color: colors.secondaryText,
    },
  });
