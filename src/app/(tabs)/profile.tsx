import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { BorderRadius, Colors, Fonts, FontSizes, Spacing,} from "../../constants/theme";

const Profile = () => {
  const router = useRouter();

  // Light Mode for now. ThemeContext will handle this later.
  const colors = Colors.light;

  // Placeholder data until we connect the user profile to Supabase.
  const displayName = "Maya Lin";
  const username = "@mayalin_trades";
  const location = "Brooklyn, NY";
  const bio =
    "Vintage book collector, mid century decor enthusiast, and weekend plant propagator. Always happy to bundle!";

  const activeListings = 0;
  const soldListings = 0;
  const savedListings = 0;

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
        {/* Temporary avatar until profile pictures are added */}
        <View style={styles.avatar}>
          <Ionicons name="person-outline" size={32} color={colors.primary} />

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
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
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
    color: Colors.light.text,
  },
  // Profile information
  profileCard: {
    backgroundColor: Colors.light.surface,
    borderRadius: BorderRadius.card,
    padding: Spacing.large,
    alignItems: "center",
    marginBottom: Spacing.medium,
  },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: Colors.light.primaryContainer,
    borderWidth: 1,
    borderColor: Colors.light.outline,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: Spacing.medium,
  },
  cameraIcon: {
    position: "absolute",
    right: 0,
    bottom: 0,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.light.primary,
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
    color: Colors.light.text,
  },
  username: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.secondary,
    color: Colors.light.secondaryText,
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
    color: Colors.light.secondaryText,
  },
  bio: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.secondary,
    color: Colors.light.secondaryText,
    textAlign: "center",
    lineHeight: 18,
    marginTop: Spacing.small,
    marginBottom: Spacing.medium,
  },
  editButton: {
    backgroundColor: Colors.light.primary,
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
    color: Colors.light.onPrimary,
  },
  // Activity Summary
  activityCard: {
    backgroundColor: Colors.light.surface,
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
    color: Colors.light.text,
  },
  summaryRow: {
    flexDirection: "row",
    backgroundColor: Colors.light.background,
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
    color: Colors.light.primary,
  },
  summaryLabel: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.secondary,
    color: Colors.light.secondaryText,
  },
  // My Listings and Saved Listings
  menuCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.light.surface,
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
    backgroundColor: Colors.light.surfaceVariant,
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
    color: Colors.light.text,
  },
  menuBadge: {
    fontFamily: Fonts.body,
    fontSize: 10,
    color: Colors.light.primary,
    backgroundColor: Colors.light.primaryContainer,
    paddingHorizontal: Spacing.small,
    paddingVertical: 4,
    borderRadius: BorderRadius.button,
  },
});
