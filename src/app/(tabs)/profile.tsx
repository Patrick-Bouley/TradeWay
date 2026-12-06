import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { getAvatarUrl } from "../../lib/avatars";
import { getMyListings, getSavedListings } from "../../lib/listings";

import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import {
  BorderRadius,
  Colors,
  Fonts,
  FontSizes,
  Spacing,
} from "../../constants/theme";

import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { supabase } from "../../lib/supabase";

// Information we retrieve from the profiles table.
type ProfileData = {
  id: string;
  username: string;
  display_name: string;
  location: string | null;
  bio: string | null;
  avatar_url: string | null;
};

const Profile = () => {
  const router = useRouter();

  // Get the signed-in user and the selected theme.
  const { user } = useAuth();
  const { colors } = useTheme();
  const styles = createStyles(colors);

  // Store the profile information retrieved from Supabase.
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  // Store the URL used to display the user's profile picture.
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  // Store the user's active and sold listing counts.
  const [activeListings, setActiveListings] = useState(0);
  const [soldListings, setSoldListings] = useState(0);
  const [savedListings, setSavedListings] = useState(0);

  // Load the current user's profile whenever this screen is opened.
  useFocusEffect(
    useCallback(() => {
      let active = true;

      const loadProfile = async () => {
        if (!user) {
          setProfile(null);
          setLoading(false);
          setAvatarUrl(null);
          return;
        }

        setLoading(true);
        setErrorMessage("");

        // Retrieve only the profile matching the signed-in user's ID.
        const { data, error } = await supabase
          .from("profiles")
          .select("id, username, display_name, location, bio, avatar_url")
          .eq("id", user.id)
          .single();

        // Ignore the result if this screen is no longer active.
        if (!active) return;

        if (error) {
          console.log("Error loading profile:", error.message);
          setErrorMessage("Unable to load your profile.");
          setProfile(null);
          setAvatarUrl(null);
        } else {
          setProfile(data);

          // Get a temporary URL for the saved avatar.
          try {
            const imageUrl = await getAvatarUrl(data.avatar_url);

            if (active) {
              setAvatarUrl(imageUrl);
            }
          } catch (error) {
            console.log("Error loading profile avatar:", error);

            if (active) {
              setAvatarUrl(null);
            }
          }
        }

        setLoading(false);
      };

      loadProfile();

      // Avoid updating the screen after navigating away.
      return () => {
        active = false;
      };
    }, [user?.id]),
  );

  // Refresh listing counts whenever Profile becomes active.
  useFocusEffect(
    useCallback(() => {
      let active = true;

      const loadListingCounts = async () => {
        // Clear all counts if nobody is signed in.
        if (!user) {
          setActiveListings(0);
          setSoldListings(0);
          setSavedListings(0);
          return;
        }

        try {
          // Retrieve the user's listings and saved items.
          const [listings, saved] = await Promise.all([
            getMyListings(user.id),
            getSavedListings(user.id),
          ]);

          const activeCount = listings.filter(
            (listing) => listing.status === "active",
          ).length;

          const soldCount = listings.filter(
            (listing) => listing.status === "sold",
          ).length;

          // Only update the counts while Profile is active.
          if (active) {
            setActiveListings(activeCount);
            setSoldListings(soldCount);
            setSavedListings(saved.length);
          }
        } catch (error) {
          console.log("Error loading listing counts:", error);

          if (active) {
            setActiveListings(0);
            setSoldListings(0);
            setSavedListings(0);
          }
        }
      };

      loadListingCounts();

      return () => {
        active = false;
      };
    }, [user?.id]),
  );

  // Display the saved information or a fallback for empty fields.
  const displayName = profile?.display_name || "No display name";
  const username = profile?.username ? `@${profile.username}` : "";
  const location = profile?.location || "No location added yet";
  const bio = profile?.bio || "No bio added yet";

  // These will be connected when listing data is ready.

  // Show a loading indicator while Supabase retrieves the profile.
  if (loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.secondaryText}>Loading profile...</Text>
      </View>
    );
  }

  // Show an error instead of displaying incorrect placeholder data.
  if (errorMessage) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Text style={styles.errorText}>{errorMessage}</Text>
        <Text style={styles.secondaryText}>
          Return to this tab to try loading again.
        </Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* TradeWay header */}
      <View style={styles.header}>
        <View style={styles.brand}>
          <Ionicons
            name="storefront-outline"
            size={20}
            color={colors.primary}
          />
          <Text style={styles.brandText}>TradeWay</Text>
        </View>

        <Pressable onPress={() => router.push("/profile/settings")}>
          <Ionicons name="settings-outline" size={22} color={colors.text} />
        </Pressable>
      </View>

      {/* Main profile card */}
      <View style={styles.profileCard}>
        {/* Display the user's saved profile picture. */}
        <View style={styles.avatar}>
          {avatarUrl ? (
            <Image source={{ uri: avatarUrl }} style={styles.avatarImage} />
          ) : (
            <Ionicons name="person-outline" size={32} color={colors.primary} />
          )}

          <View style={styles.cameraIcon}>
            <Ionicons name="camera" size={12} color={colors.onPrimary} />
          </View>
        </View>

        <View style={styles.nameRow}>
          <Text style={styles.displayName}>{displayName}</Text>
        </View>

        <Text style={styles.username}>{username}</Text>

        <View style={styles.locationRow}>
          <Ionicons name="location-outline" size={12} color={colors.primary} />
          <Text style={styles.secondaryText}>{location}</Text>
        </View>

        <Text style={styles.bio}>{bio}</Text>

        <Pressable
          style={styles.editButton}
          onPress={() => router.push("/profile/edit")}
        >
          <Ionicons name="pencil" size={14} color={colors.onPrimary} />
          <Text style={styles.editButtonText}>Edit Profile</Text>
        </Pressable>
      </View>

      {/* Activity summary */}
      <View style={styles.activityCard}>
        <View style={styles.activityHeader}>
          <View style={styles.activityTitleRow}>
            <Ionicons
              name="stats-chart-outline"
              size={16}
              color={colors.primary}
            />
            <Text style={styles.sectionTitle}>Activity Summary</Text>
          </View>

          <Text style={styles.secondaryText}>All time</Text>
        </View>

        <View style={styles.summaryRow}>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryNumber}>{activeListings}</Text>
            <Text style={styles.summaryLabel}>Active</Text>
          </View>

          <View style={styles.summaryItem}>
            <Text style={styles.summaryNumber}>{soldListings}</Text>
            <Text style={styles.summaryLabel}>Sold</Text>
          </View>

          <View style={styles.summaryItem}>
            <Text style={styles.summaryNumber}>{savedListings}</Text>
            <Text style={styles.summaryLabel}>Saved</Text>
          </View>
        </View>
      </View>

      {/* My Listings navigation */}
      <Pressable
        style={styles.menuCard}
        onPress={() => router.push("/profile/my-listings")}
      >
        <View style={styles.menuIcon}>
          <Ionicons name="albums-outline" size={21} color={colors.primary} />
        </View>

        <View style={styles.menuTextContainer}>
          <Text style={styles.menuTitle}>My Listings</Text>
          <Text style={styles.secondaryText}>
            {activeListings} active · {soldListings} sold items
          </Text>
        </View>

        <Text style={styles.menuBadge}>Manage</Text>
        <Ionicons
          name="chevron-forward"
          size={16}
          color={colors.secondaryText}
        />
      </Pressable>

      {/* Saved Listings navigation */}
      <Pressable
        style={styles.menuCard}
        onPress={() => router.push("/profile/saved-listings")}
      >
        <View style={styles.menuIcon}>
          <Ionicons name="heart-outline" size={21} color={colors.primary} />
        </View>

        <View style={styles.menuTextContainer}>
          <Text style={styles.menuTitle}>Saved Listings</Text>
          <Text style={styles.secondaryText}>
            {savedListings} bookmarked items
          </Text>
        </View>

        <Text style={styles.menuBadge}>{savedListings} items</Text>
        <Ionicons
          name="chevron-forward"
          size={16}
          color={colors.secondaryText}
        />
      </Pressable>
    </ScrollView>
  );
};

export default Profile;

// All colours and measurements come from our theme constants.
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
    // Header (This might be temp till we make an actual header/navbar component)
    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: Spacing.large,
    },
    brand: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.small,
    },
    brandText: {
      fontFamily: Fonts.headingSemiBold,
      fontSize: FontSizes.cardTitle,
      color: colors.text,
    },
    // Profile information
    profileCard: {
      backgroundColor: colors.surface,
      borderRadius: BorderRadius.card,
      padding: Spacing.large,
      alignItems: "center",
      marginBottom: Spacing.medium,
    },
    avatar: {
      width: 76,
      height: 76,
      borderRadius: 38,
      backgroundColor: colors.primaryContainer,
      borderWidth: 1,
      borderColor: colors.outline,
      justifyContent: "center",
      alignItems: "center",
      marginBottom: Spacing.medium,
    },
    // Keep the photo circular inside the Profile avatar.
    avatarImage: {
      width: "100%",
      height: "100%",
      borderRadius: 38,
    },
    cameraIcon: {
      position: "absolute",
      right: 0,
      bottom: 0,
      width: 22,
      height: 22,
      borderRadius: 11,
      backgroundColor: colors.primary,
      justifyContent: "center",
      alignItems: "center",
    },
    nameRow: {
      flexDirection: "row",
      alignItems: "center",
    },
    displayName: {
      fontFamily: Fonts.headingBold,
      fontSize: FontSizes.cardTitle,
      color: colors.text,
    },
    username: {
      fontFamily: Fonts.body,
      fontSize: FontSizes.secondary,
      color: colors.secondaryText,
      marginTop: 2,
    },
    locationRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      marginTop: Spacing.small,
    },
    secondaryText: {
      fontFamily: Fonts.body,
      fontSize: FontSizes.secondary,
      color: colors.secondaryText,
    },
    bio: {
      fontFamily: Fonts.body,
      fontSize: FontSizes.secondary,
      color: colors.secondaryText,
      textAlign: "center",
      lineHeight: 18,
      marginTop: Spacing.small,
      marginBottom: Spacing.medium,
    },
    editButton: {
      backgroundColor: colors.primary,
      borderRadius: BorderRadius.button,
      minHeight: 40,
      width: "100%",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: Spacing.small,
    },
    editButtonText: {
      fontFamily: Fonts.headingSemiBold,
      fontSize: FontSizes.button,
      color: colors.onPrimary,
    },
    // Activity Summary
    activityCard: {
      backgroundColor: colors.surface,
      borderRadius: BorderRadius.card,
      padding: Spacing.medium,
      marginBottom: Spacing.medium,
    },
    activityHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: Spacing.medium,
    },
    activityTitleRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.small,
    },
    sectionTitle: {
      fontFamily: Fonts.headingSemiBold,
      fontSize: FontSizes.body,
      color: colors.text,
    },
    summaryRow: {
      flexDirection: "row",
      backgroundColor: colors.background,
      borderRadius: BorderRadius.input,
      paddingVertical: Spacing.medium,
    },
    summaryItem: {
      flex: 1,
      alignItems: "center",
    },
    summaryNumber: {
      fontFamily: Fonts.headingBold,
      fontSize: FontSizes.cardTitle,
      color: colors.primary,
    },
    summaryLabel: {
      fontFamily: Fonts.body,
      fontSize: FontSizes.secondary,
      color: colors.secondaryText,
    },
    // My Listings and Saved Listings
    menuCard: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.surface,
      borderRadius: BorderRadius.card,
      padding: Spacing.medium,
      marginBottom: Spacing.medium,
      gap: Spacing.small,
      minHeight: 72,
    },
    menuIcon: {
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: colors.surfaceVariant,
      justifyContent: "center",
      alignItems: "center",
    },
    menuTextContainer: {
      flex: 1,
      gap: 4,
    },
    menuTitle: {
      fontFamily: Fonts.headingSemiBold,
      fontSize: FontSizes.body,
      color: colors.text,
    },
    menuBadge: {
      fontFamily: Fonts.body,
      fontSize: 10,
      color: colors.primary,
      backgroundColor: colors.primaryContainer,
      paddingHorizontal: Spacing.small,
      paddingVertical: 4,
      borderRadius: BorderRadius.button,
    },
    centered: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      padding: Spacing.large,
      gap: Spacing.medium,
    },
    errorText: {
      fontFamily: Fonts.body,
      fontSize: FontSizes.body,
      color: colors.error,
      textAlign: "center",
    },
  });
