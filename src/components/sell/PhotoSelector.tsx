import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { Pressable, StyleSheet, Text, View } from "react-native";

import {
  BorderRadius,
  Colors,
  ControlHeight,
  Fonts,
  FontSizes,
  Spacing,
} from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { MAX_LISTING_IMAGES } from "../../lib/sellListings";

type Props = {
  photos: string[];
  isFull: boolean;
  disabled?: boolean;
  onUpload: () => void;
  onTakePhoto: () => void;
  onRemove: (uri: string) => void;
  onMakeCover: (uri: string) => void;
};

// The "Photos" card at the top of the Sell screen (Figures 13.1 and 13.2).
export default function PhotoSelector({
  photos,
  isFull,
  disabled,
  onUpload,
  onTakePhoto,
  onRemove,
  onMakeCover,
}: Props) {
  const { colors } = useTheme();
  const styles = createStyles(colors);

  return (
    <View style={styles.card}>
      {/* Heading row with the photo counter */}
      <View style={styles.headerRow}>
        <Text style={styles.heading}>Photos</Text>
        <Text style={styles.counter}>
          {photos.length} / {MAX_LISTING_IMAGES}
        </Text>
      </View>

      <View style={styles.grid}>
        {photos.map((uri, index) => (
          <Pressable
            key={uri}
            style={styles.tile}
            // long press any photo makes it the cover
            onLongPress={() => onMakeCover(uri)}
            accessibilityLabel={
              index === 0 ? "Cover photo" : `Photo ${index + 1}`
            }
            accessibilityHint="Long press to make this the cover photo"
          >
            <Image source={{ uri }} style={styles.image} contentFit="cover" />

            <Pressable
              style={styles.removeButton}
              onPress={() => onRemove(uri)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={`Remove photo ${index + 1}`}
              disabled={disabled}
            >
              <Ionicons name="close" size={14} color={colors.text} />
            </Pressable>

            {index === 0 && (
              <View style={styles.coverBadge}>
                <Text style={styles.coverText}>Cover</Text>
              </View>
            )}
          </Pressable>
        ))}

        {!isFull && (
          <Pressable
            style={[styles.tile, styles.addTile]}
            onPress={onUpload}
            accessibilityRole="button"
            accessibilityLabel="Add photos"
            disabled={disabled}
          >
            <Ionicons name="add" size={24} color={colors.primary} />
            <Text style={styles.addText}>Add</Text>
          </Pressable>
        )}

        {photos.length < 3 && <View style={[styles.tile, styles.emptyTile]} />}
      </View>

      <View style={styles.buttonRow}>
        <Pressable
          style={[
            styles.button,
            styles.outlineButton,
            (isFull || disabled) && styles.disabled,
          ]}
          onPress={onUpload}
          disabled={isFull || disabled}
          accessibilityRole="button"
        >
          <Ionicons name="arrow-up-outline" size={18} color={colors.text} />
          <Text style={[styles.buttonText, { color: colors.text }]}>
            Upload Photo
          </Text>
        </Pressable>

        <Pressable
          style={[
            styles.button,
            styles.filledButton,
            (isFull || disabled) && styles.disabled,
          ]}
          onPress={onTakePhoto}
          disabled={isFull || disabled}
          accessibilityRole="button"
        >
          <Ionicons name="camera-outline" size={18} color={colors.onPrimary} />
          <Text style={[styles.buttonText, { color: colors.onPrimary }]}>
            Take Photo
          </Text>
        </Pressable>
      </View>

      <Text style={styles.hint}>
        The first photo is your cover. Long press a photo to make it the cover.
        Add up to {MAX_LISTING_IMAGES} photos.
      </Text>
    </View>
  );
}

const TILE_SIZE = 76;

const createStyles = (colors: typeof Colors.light) =>
  StyleSheet.create({
    // the photo card
    card: {
      backgroundColor: colors.surface,
      borderRadius: BorderRadius.card,
      padding: Spacing.large,
      gap: Spacing.medium,
    },

    // photos on the left, count on the right.
    headerRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    heading: {
      fontFamily: Fonts.headingBold,
      fontSize: FontSizes.sectionHeading,
      color: colors.text,
    },
    counter: {
      fontFamily: Fonts.body,
      fontSize: FontSizes.secondary,
      color: colors.secondaryText,
    },

    // the row of photo tiles
    grid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: Spacing.small,
    },

    // photo tile
    tile: {
      width: TILE_SIZE,
      height: TILE_SIZE,
      overflow: "hidden",
      borderRadius: BorderRadius.input,
      backgroundColor: colors.surfaceVariant,
    },

    // the photo inside a tile
    image: {
      width: "100%",
      height: "100%",
    },

    // The x button on a photo.
    removeButton: {
      position: "absolute",
      top: 4,
      right: 4,
      width: 22,
      height: 22,
      borderRadius: 11,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.background,
    },

    // cover label on the first photo
    coverBadge: {
      position: "absolute",
      bottom: 4,
      left: 4,
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: 6,
      backgroundColor: colors.primary,
    },
    coverText: {
      fontFamily: Fonts.bodySemiBold,
      fontSize: 10,
      color: colors.onPrimary,
    },

    // add tile
    addTile: {
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1.5,
      borderStyle: "dashed",
      borderColor: colors.primary,
      backgroundColor: colors.background,
    },
    addText: {
      fontFamily: Fonts.body,
      fontSize: FontSizes.secondary,
      color: colors.primary,
    },

    // empty placeholder tile
    emptyTile: {
      borderWidth: 1,
      borderStyle: "dashed",
      borderColor: colors.outline,
      backgroundColor: "transparent",
    },

    // upload and take photo buttons
    buttonRow: {
      flexDirection: "row",
      gap: Spacing.small,
    },
    button: {
      flex: 1,
      minHeight: ControlHeight,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      borderRadius: BorderRadius.button,
    },

    // upload photo
    outlineButton: {
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.outline,
    },

    // take photo
    filledButton: {
      backgroundColor: colors.primary,
    },

    // text colour for each button is set in the component
    buttonText: {
      fontFamily: Fonts.headingSemiBold,
      fontSize: FontSizes.secondary,
    },

    // fade buttons when full or saving
    disabled: {
      opacity: 0.5,
    },

    // let user know first photo is cover
    hint: {
      fontFamily: Fonts.body,
      fontSize: FontSizes.secondary,
      color: colors.secondaryText,
      lineHeight: 18,
    },
  });
