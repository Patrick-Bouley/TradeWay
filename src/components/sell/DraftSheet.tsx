import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  BorderRadius,
  Colors,
  Fonts,
  FontSizes,
  Spacing,
} from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { DraftListing } from "../../lib/sellListings";

type Props = {
  visible: boolean;
  drafts: DraftListing[];
  onClose: () => void;
  onOpenDraft: (id: string) => void;
};

// pop up list of the saved drafts, opened by the "Drafts" button.
// tapping a draft opens it in edit listing
export default function DraftsSheet({
  visible,
  drafts,
  onClose,
  onOpenDraft,
}: Props) {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        {/* Tap outside the sheet to close it */}
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close drafts"
        />

        <View
          style={[
            styles.sheet,
            { paddingBottom: Spacing.section + insets.bottom },
          ]}
        >
          <View style={styles.headerRow}>
            <Text style={styles.title}>Drafts</Text>

            <Pressable
              onPress={onClose}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Close drafts"
            >
              <Ionicons name="close" size={22} color={colors.text} />
            </Pressable>
          </View>

          {drafts.length === 0 ? (
            <Text style={styles.empty}>
              You have no drafts. Tap Save as Draft to finish a listing later.
            </Text>
          ) : (
            <FlatList
              data={drafts}
              keyExtractor={(draft) => draft.id}
              ItemSeparatorComponent={() => (
                <View style={{ height: Spacing.small }} />
              )}
              renderItem={({ item }) => (
                <Pressable
                  style={styles.row}
                  onPress={() => onOpenDraft(item.id)}
                  accessibilityRole="button"
                >
                  {item.images.length > 0 ? (
                    <Image
                      source={{ uri: item.images[0] }}
                      style={styles.thumb}
                      contentFit="cover"
                    />
                  ) : (
                    <View style={[styles.thumb, styles.noThumb]}>
                      <Ionicons
                        name="image-outline"
                        size={20}
                        color={colors.secondaryText}
                      />
                    </View>
                  )}

                  <View style={styles.rowText}>
                    <Text style={styles.rowTitle} numberOfLines={1}>
                      {item.title || "Untitled draft"}
                    </Text>

                    <Text style={styles.rowDate}>
                      Saved {new Date(item.created_at).toLocaleDateString()}
                    </Text>
                  </View>

                  <Ionicons
                    name="chevron-forward"
                    size={18}
                    color={colors.secondaryText}
                  />
                </Pressable>
              )}
            />
          )}
        </View>
      </View>
    </Modal>
  );
}

const createStyles = (colors: typeof Colors.light) =>
  StyleSheet.create({
    // The dark layer behind the sheet
    backdrop: {
      flex: 1,
      justifyContent: "flex-end",
      backgroundColor: "rgba(0, 0, 0, 0.4)",
    },

    sheet: {
      maxHeight: "70%",
      backgroundColor: colors.background,
      borderTopLeftRadius: BorderRadius.card,
      borderTopRightRadius: BorderRadius.card,
      paddingHorizontal: Spacing.large,
      paddingTop: Spacing.large,
      paddingBottom: Spacing.section,
      gap: Spacing.medium,
    },

    // drafts on the left, X on the right
    headerRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: Spacing.small,
    },

    title: {
      fontFamily: Fonts.headingBold,
      fontSize: FontSizes.sectionHeading,
      color: colors.text,
    },

    empty: {
      fontFamily: Fonts.body,
      fontSize: FontSizes.body,
      color: colors.secondaryText,
      textAlign: "center",
      paddingVertical: Spacing.section,
      lineHeight: 20,
    },

    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.medium,
      padding: Spacing.medium,
      backgroundColor: colors.surface,
      borderRadius: BorderRadius.card,
    },

    // draft cover photo.
    thumb: {
      width: 48,
      height: 48,
      borderRadius: BorderRadius.input,
    },

    // placeholder when draft has no photo.
    noThumb: {
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.surfaceVariant,
    },

    // The title and date column.
    rowText: {
      flex: 1,
      gap: 4,
    },

    rowTitle: {
      fontFamily: Fonts.headingSemiBold,
      fontSize: FontSizes.body,
      color: colors.text,
    },

    rowDate: {
      fontFamily: Fonts.body,
      fontSize: FontSizes.secondary,
      color: colors.secondaryText,
    },
  });
