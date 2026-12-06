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
import FormTextField from "@/components/forms/FormTextField";
import {
  BorderRadius,
  ControlHeight,
  Fonts,
  FontSizes,
  Spacing,
} from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { getListing, updateListing } from "@/lib/listings";
import { listingSchema, type ListingFormValues } from "@/schemas/listing";
import { CATEGORIES, CONDITIONS, type Listing } from "@/types/listing";

// This screen loads the listing, then shows the form once it has it.
export default function EditListing() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const { session } = useAuth();

  const [listing, setListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getListing(id).then((result) => {
      setListing(result);
      setLoading(false);
    });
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
        <Text style={[styles.message, { color: colors.text }]}>
          You can only edit your own listings.
        </Text>
      </View>
    );
  }

  return <EditForm listing={listing} />;
}

// The form itself. It only runs once we have a listing to fill it with.
function EditForm({ listing }: { listing: Listing }) {
  const { colors } = useTheme();

  const {
    control,
    handleSubmit,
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

  // Runs only when every field is valid.
  async function onSave(values: ListingFormValues) {
    try {
      await updateListing(listing.id, {
        ...values,
        price: Number(values.price),
        status: "active", // saving a draft also publishes it
      });
      router.back();
    } catch {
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
    <ScrollView
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <FormTextField control={control} name="title" label="Title" />
      <FormTextField
        control={control}
        name="description"
        label="Description"
        multiline
      />
      <FormTextField
        control={control}
        name="price"
        label="Price ($)"
        keyboardType="decimal-pad"
      />

      <Text style={[styles.label, { color: colors.text }]}>Category</Text>
      <Controller
        control={control}
        name="category"
        render={({ field, fieldState }) => (
          <View style={styles.group}>
            <ChipSelect
              options={CATEGORIES}
              value={field.value}
              onChange={field.onChange}
            />
            {fieldState.error && (
              <Text style={[styles.error, { color: colors.error }]}>
                {fieldState.error.message}
              </Text>
            )}
          </View>
        )}
      />

      <Text style={[styles.label, { color: colors.text }]}>Condition</Text>
      <Controller
        control={control}
        name="condition"
        render={({ field, fieldState }) => (
          <View style={styles.group}>
            <ChipSelect
              options={CONDITIONS}
              value={field.value}
              onChange={field.onChange}
            />
            {fieldState.error && (
              <Text style={[styles.error, { color: colors.error }]}>
                {fieldState.error.message}
              </Text>
            )}
          </View>
        )}
      />

      <FormTextField
        control={control}
        name="location"
        label="Location (general area only)"
      />

      {/* The button is disabled while the form is invalid, so it can't be submitted. */}
      <Pressable
        accessibilityRole="button"
        disabled={!isValid || isSubmitting}
        onPress={() => handleSubmit(onSave)()}
        style={[
          styles.button,
          { backgroundColor: colors.primary, opacity: isValid ? 1 : 0.5 },
        ]}
      >
        <Text style={[styles.buttonText, { color: colors.onPrimary }]}>
          {listing.status === "draft" ? "Publish" : "Save changes"}
        </Text>
      </Pressable>

      {listing.status === "active" && (
        <Pressable
          accessibilityRole="button"
          onPress={onMarkSold}
          style={[styles.button, { borderColor: colors.error, borderWidth: 1 }]}
        >
          <Text style={[styles.buttonText, { color: colors.error }]}>
            Mark as sold
          </Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.large,
  },
  message: {
    fontFamily: Fonts.headingSemiBold,
    fontSize: FontSizes.cardTitle,
    textAlign: "center",
  },
  content: { padding: Spacing.large, paddingBottom: Spacing.section * 2 },
  label: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: FontSizes.body,
    marginBottom: Spacing.small,
  },
  group: { marginBottom: Spacing.large },
  error: {
    fontFamily: Fonts.body,
    fontSize: FontSizes.secondary,
    marginTop: 4,
  },
  button: {
    minHeight: ControlHeight,
    borderRadius: BorderRadius.button,
    alignItems: "center",
    justifyContent: "center",
    marginTop: Spacing.medium,
  },
  buttonText: { fontFamily: Fonts.headingSemiBold, fontSize: FontSizes.button },
});
