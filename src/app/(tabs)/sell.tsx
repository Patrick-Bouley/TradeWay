import ChipSelect from "@/components/forms/ChipSelect";
import CategorySelector from "@/components/sell/CategorySelector";
import DraftSheet from "@/components/sell/DraftSheet";
import InputBox from "@/components/sell/InputBox";
import PhotoSelector from "@/components/sell/PhotoSelector";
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
import { useListingPhotos } from "@/hooks/useListingPhoto";
import {
  createListing,
  DraftListing,
  getMyDrafts,
  getProfileLocation,
} from "@/lib/sellListings";
import { ListingFormValues, listingSchema } from "@/schemas/listing";
import { listingDraftSchema } from "@/schemas/listingDraft";
import { Condition, CONDITIONS } from "@/types/listing";
import { Ionicons } from "@expo/vector-icons";
import { zodResolver } from "@hookform/resolvers/zod";
import { router, Tabs, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// empty form
// category and condition start unchosen
const EMPTY_FORM: Partial<ListingFormValues> = {
  title: "",
  description: "",
  price: "",
  category: undefined,
  condition: undefined,
  location: "",
};

const DESCRIPTION_LIMIT = 1000;

// turn an empty text box to null for the database
const checkTextNull = (value?: string) =>
  value && value.trim() ? value.trim() : null;

// sell tab
export default function Sell() {
  const { user } = useAuth();
  const { colors } = useTheme();
  const styles = createStyles(colors);

  const insets = useSafeAreaInsets();

  // selected photos and camera permissions
  const {
    photos,
    isFull,
    pickPhotoFromLibrary,
    takePhoto,
    removePhoto,
    makeCover,
    clearPhotos,
  } = useListingPhotos();

  // screen states
  const [openToOffers, setOpenToOffers] = useState(false);
  const [saving, setSaving] = useState<"publish" | "draft" | null>(null);
  const [saveError, setSaveError] = useState("");
  const [profileLocation, setProfileLocation] = useState("");
  const [drafts, setDrafts] = useState<DraftListing[]>([]);
  const [draftsOpen, setDraftsOpen] = useState(false);

  // listing form. validated by listed schema
  const {
    control,
    handleSubmit,
    reset,
    getValues,
    setValue,
    watch,
    formState: { isValid },
  } = useForm<ListingFormValues>({
    resolver: zodResolver(listingSchema),
    mode: "onChange", // check while typing, like the other team screens
    defaultValues: EMPTY_FORM,
  });

  // watch the description to update char count
  const description = watch("description") ?? "";

  // full pickup location with the profile's location.
  useEffect(() => {
    if (!user) return;

    getProfileLocation(user.id).then((location) => {
      setProfileLocation(location);

      // only fill it in if the user has not typed a location yet
      if (location && !getValues("location")) {
        setValue("location", location, { shouldValidate: true });
      }
    });
  }, [user?.id, getValues, setValue]);

  // reload drafts every time the sell tab is selected
  // so the draft count is updated correctly
  const loadDrafts = useCallback(() => {
    if (!user) return;
    getMyDrafts(user.id).then(setDrafts);
  }, [user?.id]);

  useFocusEffect(loadDrafts);

  // clear the form and reset screen after saving
  const resetScreen = () => {
    reset({ ...EMPTY_FORM, location: profileLocation }); // make form empty, but fill in location
    clearPhotos();
    setOpenToOffers(false);
    setSaveError("");
  };

  // listing is published only if validation passes
  const onPublish = async (values: ListingFormValues) => {
    if (!user || saving) return;

    // at least one photo is required
    if (photos.length === 0) {
      setSaveError("Add at least one photo before publishing.");
      return;
    }

    setSaving("publish");
    setSaveError("");

    try {
      const id = await createListing(
        user.id,
        {
          title: values.title.trim(),
          description: values.description.trim(),
          price: Number(values.price),
          category: values.category,
          condition: values.condition,
          location: checkTextNull(values.location),
          open_to_offers: openToOffers,
          status: "active",
        },
        photos,
      );

      resetScreen();

      Alert.alert("Listing published", "Your item is now visible to buyers.", [
        { text: "OK", style: "cancel" },
        { text: "View listing", onPress: () => router.push(`/listing/${id}`) },
      ]);
    } catch (error) {
      console.log("Error publishing listing:", error);
      setSaveError("Unable to publish your listing. Please try again.");
    } finally {
      setSaving(null);
    }
  };

  // save as a draft
  // use less less strict schema rules
  // saves inputted fields
  const onSaveDraft = async () => {
    if (!user || saving) return;

    const values = getValues();
    const result = listingDraftSchema.safeParse(values); // don't crash on error

    // Show the first problem, for example a price of 0.
    if (!result.success) {
      setSaveError(
        result.error.issues[0]?.message ?? "Please check your listing.",
      );
      return;
    }

    // An empty draft is not useful, so ask for a title or a photo first.
    if (!checkTextNull(values.title) && photos.length === 0) {
      setSaveError("Add a title or a photo before saving a draft.");
      return;
    }

    setSaving("draft");
    setSaveError("");

    try {
      const draft = result.data;

      await createListing(
        user.id,
        {
          title: checkTextNull(draft.title),
          description: checkTextNull(draft.description),
          price: checkTextNull(draft.price) ? Number(draft.price) : null,
          category: draft.category ?? null,
          condition: draft.condition ?? null,
          location: checkTextNull(draft.location),
          open_to_offers: openToOffers,
          status: "draft",
        },
        photos,
      );

      resetScreen();
      loadDrafts();

      Alert.alert("Draft saved", "You can finish it later from Drafts.");
    } catch (error) {
      console.log("Error saving draft:", error);
      setSaveError("Unable to save your draft. Please try again.");
    } finally {
      setSaving(null);
    }
  };

  // open a draft
  // open drafts can be published
  const openDraft = (id: string) => {
    setDraftsOpen(false);
    router.push(`/listing/edit/${id}`);
  };

  const isBusy = saving !== null;
  const publishDisabled = !isValid || photos.length === 0 || isBusy;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <Tabs.Screen options={{ headerShown: false }} />

      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Sell</Text>
          <Text style={styles.subtitle}>Create a new listing</Text>
        </View>

        <Pressable
          style={styles.draftsButton}
          onPress={() => setDraftsOpen(true)}
          accessibilityRole="button"
          accessibilityLabel={`Drafts, ${drafts.length} saved`}
        >
          <Ionicons
            name="document-text-outline"
            size={16}
            color={colors.primary}
          />
          <Text style={styles.draftsText}>Drafts ({drafts.length})</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        <PhotoSelector
          photos={photos}
          isFull={isFull}
          disabled={isBusy}
          onUpload={pickPhotoFromLibrary}
          onTakePhoto={takePhoto}
          onRemove={removePhoto}
          onMakeCover={makeCover}
        />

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
                      placeholder="0"
                      keyboardType="decimal-pad"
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
                  placeholder="Describe the item, its condition, size and anything a buyer should know."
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

          <View style={styles.divider} />

          <View style={styles.toggleRow}>
            <View style={styles.toggleText}>
              <Text style={styles.cardSubheading}>Open to offers</Text>
              <Text style={styles.helperText}>
                Buyers can send you a different price
              </Text>
            </View>

            <Switch
              value={openToOffers}
              onValueChange={setOpenToOffers}
              trackColor={{ false: colors.outline, true: colors.primary }}
              thumbColor={colors.background}
              accessibilityLabel="Open to offers"
            />
          </View>
        </View>

        {saveError ? <Text style={styles.saveError}>{saveError}</Text> : null}

        {photos.length === 0 && (
          <Text style={styles.publishHint}>
            Add at least one photo to publish.
          </Text>
        )}

        <Pressable
          style={[
            styles.publishButton,
            publishDisabled && styles.disabledButton,
          ]}
          onPress={() => handleSubmit(onPublish)()}
          disabled={publishDisabled}
          accessibilityRole="button"
        >
          {saving === "publish" ? (
            <ActivityIndicator color={colors.onPrimary} />
          ) : (
            <>
              <Ionicons
                name="checkmark"
                size={18}
                color={
                  publishDisabled ? colors.secondaryText : colors.onPrimary
                }
              />
              <Text
                style={[
                  styles.publishText,
                  publishDisabled && styles.disabledButtonText,
                ]}
              >
                Publish Listing
              </Text>
            </>
          )}
        </Pressable>

        <Pressable
          style={[styles.draftButton, isBusy && styles.disabledButton]}
          onPress={onSaveDraft}
          disabled={isBusy}
          accessibilityRole="button"
        >
          {saving === "draft" ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <Text style={styles.draftButtonText}>Save as Draft</Text>
          )}
        </Pressable>
      </ScrollView>

      <DraftSheet
        visible={draftsOpen}
        drafts={drafts}
        onClose={() => setDraftsOpen(false)}
        onOpenDraft={openDraft}
      />
    </View>
  );
}

const createStyles = (colors: typeof Colors.light) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },

    // Header
    header: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      paddingHorizontal: Spacing.large,
      paddingVertical: Spacing.medium,
      gap: Spacing.medium,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.outline,
    },
    title: {
      fontFamily: Fonts.headingBold,
      fontSize: FontSizes.pageTitle,
      color: colors.text,
    },
    subtitle: {
      fontFamily: Fonts.body,
      fontSize: FontSizes.secondary,
      color: colors.secondaryText,
      marginTop: 4,
    },
    draftsButton: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: Spacing.small,
      paddingHorizontal: Spacing.medium,
      paddingVertical: Spacing.small,
      borderRadius: BorderRadius.button,
      backgroundColor: colors.primaryContainer,
    },
    draftsText: {
      fontFamily: Fonts.headingSemiBold,
      fontSize: FontSizes.secondary,
      color: colors.primary,
    },

    // Scrolling content
    content: {
      paddingHorizontal: Spacing.large,
      paddingTop: Spacing.medium,
      paddingBottom: Spacing.section,
      gap: Spacing.large,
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

    // Fields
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

    // Open to offers
    divider: {
      height: 1,
      backgroundColor: colors.outline,
      marginVertical: Spacing.small,
    },
    toggleRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: Spacing.medium,
    },
    toggleText: {
      flex: 1,
      gap: 4,
    },

    // Bottom buttons
    saveError: {
      fontFamily: Fonts.body,
      fontSize: FontSizes.body,
      color: colors.error,
      textAlign: "center",
    },
    publishHint: {
      fontFamily: Fonts.body,
      fontSize: FontSizes.secondary,
      color: colors.secondaryText,
      textAlign: "center",
    },
    publishButton: {
      minHeight: ControlHeight,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: Spacing.small,
      paddingHorizontal: Spacing.large,
      backgroundColor: colors.primary,
      borderRadius: BorderRadius.button,
    },
    publishText: {
      fontFamily: Fonts.headingSemiBold,
      fontSize: FontSizes.button,
      color: colors.onPrimary,
    },
    draftButton: {
      minHeight: ControlHeight,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: Spacing.large,
      backgroundColor: colors.surface,
      borderRadius: BorderRadius.button,
      borderWidth: 1,
      borderColor: colors.outline,
    },
    draftButtonText: {
      fontFamily: Fonts.headingSemiBold,
      fontSize: FontSizes.button,
      color: colors.text,
    },
    disabledButton: {
      backgroundColor: colors.outline,
      opacity: 0.6,
    },
    disabledButtonText: {
      color: colors.secondaryText,
    },
  });
