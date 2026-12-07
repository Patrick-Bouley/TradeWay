import PhotoSelector from "@/components/sell/PhotoSelector";
import { useListingPhotos } from "@/hooks/useListingPhoto";
import { updateListingPhotos } from "@/lib/sellListings";
import { Ionicons } from "@expo/vector-icons";
import { zodResolver } from "@hookform/resolvers/zod";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import ChipSelect from "@/components/forms/ChipSelect";
import CategorySelector from "@/components/sell/CategorySelector";
import InputBox from "@/components/sell/InputBox";
import {
  BorderRadius,
  Colors,
  ControlHeight,
  Fonts,
  FontSizes,
  Spacing,
} from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { getListing, updateListing } from "@/lib/listings";
import { listingSchema, type ListingFormValues } from "@/schemas/listing";
import { CONDITIONS, type Condition, type Listing } from "@/types/listing";

const DESCRIPTION_LIMIT = 1000;

// This screen loads the listing, then shows the form once it has it.
export default function EditListing() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const { session } = useAuth();

  const [listing, setListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getListing(id)
      .then(setListing)
      .catch((error) => {
        console.log("Could not load listing:", error);
        setListing(null);
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  // Only the seller can edit. (The database RLS rules also enforce this.)
  if (!listing || listing.seller_id !== session?.user.id) {
    return (
      <View style={styles.center}>
        <Text style={styles.message}>
          This listing is unavailable or you do not have permission to edit it.
        </Text>
      </View>
    );
  }

  return <EditForm listing={listing} />;
}

// The form itself. It only runs once we have a listing to fill it with.
function EditForm({ listing }: { listing: Listing }) {
  const { colors } = useTheme();
  const styles = createStyles(colors);

  // Load existing photos and allow the user to edit them.
  const {
    photos,
    isFull,
    pickPhotoFromLibrary,
    takePhoto,
    removePhoto,
    makeCover,
  } = useListingPhotos(listing.images);

  const {
    control,
    handleSubmit,
    watch,
    formState: { isValid, isSubmitting },
  } = useForm<ListingFormValues>({
    resolver: zodResolver(listingSchema), // checks the values with our Zod rules
    mode: "onChange", // check while typing
    defaultValues: {
      title: listing.title,
      description: listing.description,
      price: String(listing.price),
      category: listing.category,
      condition: listing.condition,
      location: listing.location,
    },
  });

  // Watch the description to update the character count.
  const description = watch("description") ?? "";

  // Runs only when every field is valid.
  async function onSave(values: ListingFormValues) {
    // Published listings need at least one photo.
    if (photos.length === 0 && listing.status !== "sold") {
      Alert.alert(
        "Photo required",
        "Add at least one photo before publishing or saving this listing.",
      );
      return;
    }

    try {
      await updateListingPhotos(
        listing.seller_id,
        listing.id,
        {
          ...values,
          price: Number(values.price),

          // A draft is published, but a sold listing stays sold.
          status: listing.status === "draft" ? "active" : listing.status,
        },
        photos,
      );

      router.back();
    } catch (error) {
      console.log("Could not update listing:", error);
      Alert.alert("Could not save", "Please try again.");
    }
  }

  function onMarkSold() {
    Alert.alert(
      "Mark as sold?",
      "People will no longer be able to contact you about this item.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Mark as sold",
          onPress: async () => {
            try {
              await updateListing(listing.id, { status: "sold" });
              router.back();
            } catch {
              Alert.alert("Could not update", "Please try again.");
            }
          },
        },
      ],
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        {/* Screen heading */}
        <View style={styles.pageHeader}>
          <Text style={styles.pageTitle}>Edit Listing</Text>
          <Text style={styles.pageSubtitle}>
            Update your item's information
          </Text>
        </View>

        {/* Edit existing photos or add new ones */}
        <PhotoSelector
          photos={photos}
          isFull={isFull}
          disabled={isSubmitting}
          onUpload={pickPhotoFromLibrary}
          onTakePhoto={takePhoto}
          onRemove={removePhoto}
          onMakeCover={makeCover}
        />

        {/* Item details */}
        <View style={styles.card}>
          <Text style={styles.cardHeading}>Item Details</Text>

          <Text style={styles.label}>Title</Text>
          <Controller
            control={control}
            name="title"
            render={({ field, fieldState }) => (
              <>
                <InputBox
                  icon="pricetag-outline"
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  placeholder="What are you selling?"
                  accessibilityLabel="Title"
                  maxLength={80}
                  hasError={!!fieldState.error}
                />

                {fieldState.error && (
                  <Text style={styles.errorText}>
                    {fieldState.error.message}
                  </Text>
                )}
              </>
            )}
          />

          {/* Price and category */}
          <View style={styles.row}>
            <View style={styles.priceColumn}>
              <Text style={styles.label}>Price</Text>

              <Controller
                control={control}
                name="price"
                render={({ field, fieldState }) => (
                  <>
                    <InputBox
                      prefix="$"
                      suffix="CAD"
                      value={field.value}
                      onChangeText={field.onChange}
                      onBlur={field.onBlur}
                      keyboardType="decimal-pad"
                      placeholder="0"
                      accessibilityLabel="Price in Canadian dollars"
                      hasError={!!fieldState.error}
                    />

                    {fieldState.error && (
                      <Text style={styles.errorText}>
                        {fieldState.error.message}
                      </Text>
                    )}
                  </>
                )}
              />
            </View>

            <View style={styles.categoryColumn}>
              <Text style={styles.label}>Category</Text>

              <Controller
                control={control}
                name="category"
                render={({ field, fieldState }) => (
                  <>
                    <CategorySelector
                      value={field.value}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      hasError={!!fieldState.error}
                    />

                    {fieldState.error && (
                      <Text style={styles.errorText}>
                        {fieldState.error.message}
                      </Text>
                    )}
                  </>
                )}
              />
            </View>
          </View>

          {/* Condition */}
          <Text style={styles.label}>Condition</Text>
          <Controller
            control={control}
            name="condition"
            render={({ field, fieldState }) => (
              <View style={styles.group}>
                <ChipSelect
                  options={CONDITIONS}
                  value={field.value}
                  onChange={(value) => field.onChange(value as Condition)}
                />

                {fieldState.error && (
                  <Text style={styles.errorText}>
                    {fieldState.error.message}
                  </Text>
                )}
              </View>
            )}
          />

          {/* Description */}
          <Text style={styles.label}>Description</Text>
          <Controller
            control={control}
            name="description"
            render={({ field, fieldState }) => (
              <>
                <InputBox
                  multiline
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  placeholder="Describe your item..."
                  accessibilityLabel="Description"
                  maxLength={DESCRIPTION_LIMIT}
                  hasError={!!fieldState.error}
                />

                <Text style={styles.counter}>
                  {description.length} / {DESCRIPTION_LIMIT}
                </Text>

                {fieldState.error && (
                  <Text style={styles.errorText}>
                    {fieldState.error.message}
                  </Text>
                )}
              </>
            )}
          />
        </View>

        {/* Pickup location */}
        <View style={styles.card}>
          <View style={styles.labelRow}>
            <Text style={styles.cardSubheading}>Pickup Location</Text>
            <Text style={styles.helperText}>General area</Text>
          </View>

          <Controller
            control={control}
            name="location"
            render={({ field, fieldState }) => (
              <>
                <InputBox
                  icon="location-outline"
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  placeholder="e.g. Beltline, Calgary, AB"
                  accessibilityLabel="Pickup location"
                  maxLength={80}
                  hasError={!!fieldState.error}
                />

                {fieldState.error && (
                  <Text style={styles.errorText}>
                    {fieldState.error.message}
                  </Text>
                )}
              </>
            )}
          />

          <Text style={styles.helperText}>
            City or neighbourhood only. Never share your full street address.
          </Text>
        </View>

        {/* Save or publish button */}
        <Pressable
          accessibilityRole="button"
          disabled={!isValid || isSubmitting}
          onPress={() => handleSubmit(onSave)()}
          style={[
            styles.publishButton,
            (!isValid || isSubmitting) && styles.disabledButton,
          ]}
        >
          {isSubmitting ? (
            <ActivityIndicator color={colors.onPrimary} />
          ) : (
            <>
              <Ionicons
                name="checkmark"
                size={18}
                color={!isValid ? colors.secondaryText : colors.onPrimary}
              />

              <Text
                style={[
                  styles.publishText,
                  !isValid && styles.disabledButtonText,
                ]}
              >
                {listing.status === "draft"
                  ? "Publish Listing"
                  : "Save Changes"}
              </Text>
            </>
          )}
        </Pressable>

        {/* Mark an active listing as sold */}
        {listing.status === "active" && (
          <Pressable
            accessibilityRole="button"
            disabled={isSubmitting}
            onPress={onMarkSold}
            style={[styles.soldButton, isSubmitting && styles.disabledButton]}
          >
            <Ionicons
              name="checkmark-circle-outline"
              size={18}
              color={colors.error}
            />

            <Text style={styles.soldButtonText}>Mark as Sold</Text>
          </Pressable>
        )}

        {/* Return without saving */}
        <Pressable
          accessibilityRole="button"
          disabled={isSubmitting}
          onPress={() => router.back()}
          style={styles.cancelButton}
        >
          <Text style={styles.cancelText}>Cancel</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const PHOTO_SIZE = 76;

const createStyles = (colors: typeof Colors.light) =>
  StyleSheet.create({
    // Main screen
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    center: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      padding: Spacing.large,
      backgroundColor: colors.background,
    },
    message: {
      fontFamily: Fonts.headingSemiBold,
      fontSize: FontSizes.cardTitle,
      color: colors.text,
      textAlign: "center",
    },

    // Scrolling content
    content: {
      paddingHorizontal: Spacing.large,
      paddingTop: Spacing.medium,
      paddingBottom: Spacing.section * 2,
      gap: Spacing.large,
    },

    // Page heading
    pageHeader: {
      gap: 4,
      paddingBottom: Spacing.small,
    },
    pageTitle: {
      fontFamily: Fonts.headingBold,
      fontSize: FontSizes.pageTitle,
      color: colors.text,
    },
    pageSubtitle: {
      fontFamily: Fonts.body,
      fontSize: FontSizes.secondary,
      color: colors.secondaryText,
    },

    // Cards
    card: {
      backgroundColor: colors.surface,
      borderRadius: BorderRadius.card,
      padding: Spacing.large,
      gap: Spacing.medium,
    },
    cardHeading: {
      fontFamily: Fonts.headingBold,
      fontSize: FontSizes.sectionHeading,
      color: colors.text,
    },
    cardSubheading: {
      fontFamily: Fonts.headingSemiBold,
      fontSize: FontSizes.cardTitle,
      color: colors.text,
    },

    // Existing photos
    photoGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: Spacing.small,
    },
    photoTile: {
      width: PHOTO_SIZE,
      height: PHOTO_SIZE,
      borderRadius: BorderRadius.input,
      overflow: "hidden",
      backgroundColor: colors.surfaceVariant,
    },
    photo: {
      width: "100%",
      height: "100%",
    },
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
    noPhotos: {
      minHeight: 110,
      alignItems: "center",
      justifyContent: "center",
      gap: Spacing.small,
      backgroundColor: colors.surfaceVariant,
      borderRadius: BorderRadius.input,
    },

    // Form fields
    label: {
      fontFamily: Fonts.bodySemiBold,
      fontSize: FontSizes.body,
      color: colors.text,
    },
    labelRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      gap: Spacing.small,
    },
    row: {
      flexDirection: "row",
      gap: Spacing.medium,
    },
    priceColumn: {
      flex: 2,
      minWidth: 0,
      gap: Spacing.small,
    },
    categoryColumn: {
      flex: 3,
      minWidth: 0,
      gap: Spacing.small,
    },
    group: {
      gap: Spacing.small,
    },
    counter: {
      fontFamily: Fonts.body,
      fontSize: FontSizes.secondary,
      color: colors.secondaryText,
      textAlign: "right",
    },
    helperText: {
      fontFamily: Fonts.body,
      fontSize: FontSizes.secondary,
      color: colors.secondaryText,
      lineHeight: 18,
    },
    errorText: {
      fontFamily: Fonts.body,
      fontSize: FontSizes.secondary,
      color: colors.error,
    },

    // Save and publish button
    publishButton: {
      minHeight: ControlHeight,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: Spacing.small,
      paddingHorizontal: Spacing.large,
      borderRadius: BorderRadius.button,
      backgroundColor: colors.primary,
    },
    publishText: {
      fontFamily: Fonts.headingSemiBold,
      fontSize: FontSizes.button,
      color: colors.onPrimary,
    },

    // Mark as sold button
    soldButton: {
      minHeight: ControlHeight,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: Spacing.small,
      borderWidth: 1,
      borderColor: colors.error,
      borderRadius: BorderRadius.button,
      backgroundColor: colors.surface,
    },
    soldButtonText: {
      fontFamily: Fonts.headingSemiBold,
      fontSize: FontSizes.button,
      color: colors.error,
    },

    // Cancel button
    cancelButton: {
      minHeight: ControlHeight,
      alignItems: "center",
      justifyContent: "center",
    },
    cancelText: {
      fontFamily: Fonts.headingSemiBold,
      fontSize: FontSizes.button,
      color: colors.secondaryText,
    },

    // Disabled buttons
    disabledButton: {
      backgroundColor: colors.outline,
      opacity: 0.6,
    },
    disabledButtonText: {
      color: colors.secondaryText,
    },
  });
