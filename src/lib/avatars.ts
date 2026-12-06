import { File } from "expo-file-system";
import * as ImagePicker from "expo-image-picker";

import { supabase } from "./supabase";

// Open the photo library and upload an avatar to Supabase.
export const uploadAvatar = async (userId: string) => {
  // Request permission to access the device's photos.
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

  if (!permission.granted) {
    throw new Error("Photo library permission was not granted.");
  }

  // Allow the user to choose and crop a profile picture.
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.7,
  });

  // Stop if the user cancels image selection.
  if (result.canceled) {
    return null;
  }

  const image = result.assets[0];

  // Read the selected image directly from the device.
  const file = new File(image.uri);

  if (!file.exists) {
    throw new Error("The selected image could not be found.");
  }

  const arraybuffer = await file.arrayBuffer();

  // Use the image's actual format.
  const contentType = image.mimeType ?? "image/jpeg";

  const extension =
    contentType === "image/png"
      ? "png"
      : contentType === "image/webp"
        ? "webp"
        : "jpg";

  // Store each user's pictures in their own folder.
  const filePath = `${userId}/${Date.now()}.${extension}`;

  // Upload the image to the avatars bucket.
  const { error: uploadError } = await supabase.storage
    .from("avatars")
    .upload(filePath, arraybuffer, {
      contentType,
      upsert: false,
    });

  if (uploadError) {
    throw uploadError;
  }

  // Save the uploaded file path in the user's profile.
  const { data, error: profileError } = await supabase
    .from("profiles")
    .update({
      avatar_url: filePath,
    })
    .eq("id", userId)
    .select("id")
    .single();

  if (profileError || !data) {
    throw (
      profileError ?? new Error("Unable to save the avatar to your profile.")
    );
  }

  return filePath;
};

// Get a temporary URL to display the uploaded avatar.
export const getAvatarUrl = async (filePath: string | null) => {
  if (!filePath) {
    return null;
  }

  const { data, error } = await supabase.storage
    .from("avatars")
    .createSignedUrl(filePath, 3600);

  if (error) {
    throw error;
  }

  return data.signedUrl;
};
