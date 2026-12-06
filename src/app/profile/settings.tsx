import { Ionicons } from "@expo/vector-icons";
import { Stack, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { useAuth } from "../../context/AuthContext";
import { supabase } from "../../lib/supabase";

import {
  BorderRadius,
  Colors,
  ControlHeight,
  Fonts,
  FontSizes,
  Spacing,
} from "../../constants/theme";
import { useTheme } from "../../context/ThemeContext";

const Settings = () => {
  // Get the current theme, the function to change it, and its colours.
  const { theme, setTheme, colors } = useTheme();
  const styles = createStyles(colors);

  // Get the signed-in user.
  const { user } = useAuth();

  // Notification preferences saved in Supabase.
  const [messages, setMessages] = useState(false);
  const [savedItems, setSavedItems] = useState(false);
  const [listingRefresh, setListingRefresh] = useState(false);

  // Weekly Picks is still a temporary local setting.
  const [weeklyPicks, setWeeklyPicks] = useState(false);

  // Track loading, saving, and errors.
  const [loadingPreferences, setLoadingPreferences] = useState(true);
  const [savingPreference, setSavingPreference] = useState(false);
  const [preferenceError, setPreferenceError] = useState("");

  // Temporary notification delivery preference.
  const [delivery, setDelivery] = useState("Push");

  // Get the sign-out function from our authentication context.
  const { signOut } = useAuth();

  const router = useRouter();

  // Load notification preferences when Settings opens.
  useEffect(() => {
    let active = true;

    const loadPreferences = async () => {
      if (!user) {
        setLoadingPreferences(false);
        return;
      }

      setLoadingPreferences(true);

      const { data, error } = await supabase
        .from("profiles")
        .select(
          "message_notifications, saved_listing_notifications, listing_activity_notifications",
        )
        .eq("id", user.id)
        .single();

      // Ignore results if this screen has been closed.
      if (!active) return;

      if (error) {
        console.log("Error loading notifications:", error.message);
        setPreferenceError("Unable to load notification preferences.");
      } else {
        // Use the saved values instead of hardcoded defaults.
        setMessages(data.message_notifications ?? false);
        setSavedItems(data.saved_listing_notifications ?? false);
        setListingRefresh(data.listing_activity_notifications ?? false);
        setPreferenceError("");
      }

      setLoadingPreferences(false);
    };

    loadPreferences();

    return () => {
      active = false;
    };
  }, [user?.id]);

  // These are the three notification columns in Supabase.
  type PreferenceField =
    | "message_notifications"
    | "saved_listing_notifications"
    | "listing_activity_notifications";

  // Update a notification preference in Supabase.
  const updatePreference = async (field: PreferenceField, enabled: boolean) => {
    if (!user || loadingPreferences || savingPreference) return;

    // Find the correct switch and remember its previous value.
    const previousValue =
      field === "message_notifications"
        ? messages
        : field === "saved_listing_notifications"
          ? savedItems
          : listingRefresh;

    const setValue =
      field === "message_notifications"
        ? setMessages
        : field === "saved_listing_notifications"
          ? setSavedItems
          : setListingRefresh;

    // Update the switch immediately.
    setValue(enabled);
    setSavingPreference(true);
    setPreferenceError("");

    try {
      const { data, error } = await supabase
        .from("profiles")
        .update({ [field]: enabled })
        .eq("id", user.id)
        .select("id")
        .single();

      if (error || !data) {
        throw error ?? new Error("Profile was not updated.");
      }
    } catch (error) {
      console.log("Error saving notification preference:", error);

      // Restore the previous value if saving fails.
      setValue(previousValue);
      setPreferenceError("Unable to save your preference.");
    } finally {
      setSavingPreference(false);
    }
  };

  // These settings are not connected to Supabase yet.
  const showComingSoon = () => {
    Alert.alert("Coming Soon", "This is a placeholder feature for now.");
  };

  // Sign out of the current account.
  const handleLogout = async () => {
    try {
      await signOut();
    } catch (error) {
      console.log("Error signing out:", error);

      Alert.alert("Logout Failed", "Unable to sign out. Please try again.");
    }
  };

  return (
    <>
      <Stack.Screen options={{ title: "Settings" }} />

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
      >
        {/* Appearance */}
        <Text style={styles.sectionLabel}>APPEARANCE</Text>

        <View style={styles.appearanceCard}>
          <View style={styles.rowLeft}>
            <View style={styles.iconCircle}>
              <Ionicons name="moon-outline" size={20} color={colors.primary} />
            </View>

            <Text style={styles.rowTitle}>Dark Mode</Text>
          </View>

          <Switch
            value={theme === "dark"}
            onValueChange={(enabled) => setTheme(enabled ? "dark" : "light")}
            trackColor={{
              false: colors.outline,
              true: colors.primary,
            }}
            thumbColor={colors.onPrimary}
          />
        </View>

        {/* Notifications */}
        <Text style={styles.sectionLabel}>NOTIFICATIONS</Text>
        {preferenceError ? (
          <Text style={styles.preferenceError}>{preferenceError}</Text>
        ) : null}

        <View style={styles.settingsCard}>
          <View style={styles.settingRow}>
            <View style={styles.rowLeft}>
              <View style={styles.iconCircle}>
                <Ionicons
                  name="chatbubble-outline"
                  size={19}
                  color={colors.primary}
                />
              </View>

              <View style={styles.textContainer}>
                <Text style={styles.rowTitle}>Messages & Offers</Text>
                <Text style={styles.rowDescription}>
                  Instant alerts when buyers message
                </Text>
              </View>
            </View>

            <Switch
              value={messages}
              onValueChange={(enabled) =>
                updatePreference("message_notifications", enabled)
              }
              disabled={loadingPreferences || savingPreference}
              trackColor={{
                false: colors.outline,
                true: colors.primary,
              }}
              thumbColor={colors.onPrimary}
            />
          </View>

          <View style={styles.settingRow}>
            <View style={styles.rowLeft}>
              <View style={styles.iconCircle}>
                <Ionicons
                  name="notifications-outline"
                  size={19}
                  color={colors.primary}
                />
              </View>

              <View style={styles.textContainer}>
                <Text style={styles.rowTitle}>Saved Items Updates</Text>
                <Text style={styles.rowDescription}>
                  Price drop alerts and sold notices
                </Text>
              </View>
            </View>

            <Switch
              value={savedItems}
              onValueChange={(enabled) =>
                updatePreference("saved_listing_notifications", enabled)
              }
              disabled={loadingPreferences || savingPreference}
              trackColor={{
                false: colors.outline,
                true: colors.primary,
              }}
              thumbColor={colors.onPrimary}
            />
          </View>

          <View style={styles.settingRow}>
            <View style={styles.rowLeft}>
              <View style={styles.iconCircle}>
                <Ionicons
                  name="heart-outline"
                  size={19}
                  color={colors.primary}
                />
              </View>

              <View style={styles.textContainer}>
                <Text style={styles.rowTitle}>Weekly Picks</Text>
                <Text style={styles.rowDescription}>
                  Items we think you'll love
                </Text>
              </View>
            </View>

            <Switch
              value={weeklyPicks}
              onValueChange={setWeeklyPicks}
              trackColor={{
                false: colors.outline,
                true: colors.primary,
              }}
              thumbColor={colors.onPrimary}
            />
          </View>

          <View style={styles.settingRow}>
            <View style={styles.rowLeft}>
              <View style={styles.iconCircle}>
                <Ionicons
                  name="refresh-outline"
                  size={19}
                  color={colors.primary}
                />
              </View>

              <View style={styles.textContainer}>
                <Text style={styles.rowTitle}>Listing Refresh</Text>
                <Text style={styles.rowDescription}>
                  Prompts to update unsold items
                </Text>
              </View>
            </View>

            <Switch
              value={listingRefresh}
              onValueChange={(enabled) =>
                updatePreference("listing_activity_notifications", enabled)
              }
              disabled={loadingPreferences || savingPreference}
              trackColor={{
                false: colors.outline,
                true: colors.primary,
              }}
              thumbColor={colors.onPrimary}
            />
          </View>

          {/* Notification Delivery */}
          <View style={styles.deliveryHeading}>
            <View style={styles.iconCircle}>
              <Ionicons name="mail-outline" size={19} color={colors.primary} />
            </View>

            <View>
              <Text style={styles.rowTitle}>Notification Delivery</Text>
              <Text style={styles.rowDescription}>
                Choose how alerts reach you
              </Text>
            </View>
          </View>

          <View style={styles.deliveryOptions}>
            {["Push", "SMS Text", "Email"].map((option) => (
              <Pressable
                key={option}
                style={[
                  styles.deliveryButton,
                  delivery === option && styles.selectedDelivery,
                ]}
                onPress={() => setDelivery(option)}
              >
                <Ionicons
                  name={
                    option === "Push"
                      ? "notifications-outline"
                      : option === "SMS Text"
                        ? "chatbox-outline"
                        : "mail-outline"
                  }
                  size={17}
                  color={delivery === option ? colors.onPrimary : colors.text}
                />

                <Text
                  style={[
                    styles.deliveryText,
                    delivery === option && styles.selectedDeliveryText,
                  ]}
                >
                  {option}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Account and Security */}
        <Text style={styles.sectionLabel}>ACCOUNT & SECURITY</Text>

        <View style={styles.settingsCard}>
          <Pressable
            style={styles.accountRow}
            onPress={() => router.push("/profile/change-password")}
          >
            <View style={styles.iconCircle}>
              <Ionicons name="key-outline" size={19} color={colors.primary} />
            </View>

            <View style={styles.textContainer}>
              <Text style={styles.rowTitle}>Change Password</Text>
              <Text style={styles.rowDescription}>
                Update your account credentials
              </Text>
            </View>

            <Ionicons
              name="chevron-forward"
              size={18}
              color={colors.secondaryText}
            />
          </Pressable>

          <View style={styles.divider} />

          <Pressable style={styles.accountRow} onPress={showComingSoon}>
            <View style={styles.iconCircle}>
              <Ionicons
                name="shield-checkmark-outline"
                size={19}
                color={colors.primary}
              />
            </View>

            <View style={styles.textContainer}>
              <Text style={styles.rowTitle}>Privacy & Safety</Text>
              <Text style={styles.rowDescription}>
                Learn how your information is shared
              </Text>
            </View>

            <Ionicons
              name="chevron-forward"
              size={18}
              color={colors.secondaryText}
            />
          </Pressable>
        </View>

        {/* Log Out */}
        <View style={styles.logoutCard}>
          <View style={styles.signedInRow}>
            <Ionicons
              name="person-circle-outline"
              size={17}
              color={colors.primary}
            />

            <Text style={styles.rowDescription}>
              Signed in as example@email.com
            </Text>
          </View>

          <Pressable style={styles.logoutButton} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={17} color={colors.primary} />

            <Text style={styles.logoutText}>Log Out of TradeWay</Text>
          </Pressable>
        </View>
      </ScrollView>
    </>
  );
};

export default Settings;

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
    sectionLabel: {
      fontFamily: Fonts.headingSemiBold,
      fontSize: FontSizes.secondary,
      color: colors.primary,
      marginBottom: Spacing.small,
      marginTop: Spacing.medium,
    },
    // Shared card styling
    settingsCard: {
      backgroundColor: colors.surface,
      borderRadius: BorderRadius.card,
      padding: Spacing.medium,
      marginBottom: Spacing.large,
    },
    // Appearance
    appearanceCard: {
      backgroundColor: colors.surface,
      borderRadius: BorderRadius.card,
      padding: Spacing.medium,
      minHeight: ControlHeight,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: Spacing.large,
    },
    // Shared rows
    settingRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingVertical: Spacing.small,
      minHeight: 58,
    },
    rowLeft: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.small,
      flex: 1,
    },
    iconCircle: {
      width: 34,
      height: 34,
      borderRadius: 17,
      backgroundColor: colors.surfaceVariant,
      justifyContent: "center",
      alignItems: "center",
    },
    textContainer: {
      flex: 1,
    },
    rowTitle: {
      fontFamily: Fonts.headingSemiBold,
      fontSize: FontSizes.body,
      color: colors.text,
    },
    rowDescription: {
      fontFamily: Fonts.body,
      fontSize: FontSizes.secondary,
      color: colors.secondaryText,
      marginTop: 3,
    },
    // Notification Delivery
    deliveryHeading: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.small,
      paddingTop: Spacing.small,
      marginBottom: Spacing.small,
    },
    deliveryOptions: {
      flexDirection: "row",
      backgroundColor: colors.surfaceVariant,
      borderRadius: BorderRadius.button,
      padding: 4,
    },
    deliveryButton: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: Spacing.small,
      borderRadius: BorderRadius.button,
      gap: 3,
    },
    selectedDelivery: {
      backgroundColor: colors.primary,
    },
    deliveryText: {
      fontFamily: Fonts.body,
      fontSize: FontSizes.secondary,
      color: colors.text,
    },
    selectedDeliveryText: {
      color: colors.onPrimary,
    },
    // Account and Security
    accountRow: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: Spacing.medium,
      gap: Spacing.small,
      minHeight: 64,
    },
    divider: {
      height: 1,
      backgroundColor: colors.outline,
      opacity: 0.4,
    },
    // Log Out
    logoutCard: {
      backgroundColor: colors.surface,
      borderRadius: BorderRadius.card,
      padding: Spacing.medium,
      marginTop: Spacing.small,
    },
    signedInRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.small,
      marginBottom: Spacing.medium,
    },
    logoutButton: {
      borderWidth: 1,
      borderColor: colors.outline,
      borderRadius: BorderRadius.button,
      minHeight: ControlHeight,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: Spacing.small,
    },
    logoutText: {
      fontFamily: Fonts.headingSemiBold,
      fontSize: FontSizes.button,
      color: colors.primary,
    },
    preferenceError: {
      fontFamily: Fonts.body,
      fontSize: FontSizes.secondary,
      color: colors.error,
      marginBottom: Spacing.medium,
    },
  });
