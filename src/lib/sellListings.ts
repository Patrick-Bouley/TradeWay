import { File } from "expo-file-system";
import type { Category, Condition } from "../types/listing";
import type { ListingChanges } from "./listings";
import { supabase } from "./supabase";

export const LISTING_IMAGES = "listing-images";

export const MAX_LISTING_IMAGES = 5;

// values the sell screen sends when creating a new listing
// drafts can have null values, but published listings must have real values for all fields.
export type NewListing = {
  title: string | null;
  description: string | null;
  price: number | null;
  category: Category | null;
  condition: Condition | null;
  location: string | null;
  open_to_offers: boolean;
  status: "draft" | "active";
};

// used for a summary of drafts
export type DraftListing = {
  id: string;
  title: string | null;
  images: string[];
  created_at: string;
};

// figure out the type of image
function imageType(uri: string): { extension: string; type: string } {
  const extension = uri.split("?")[0].split(".").pop()?.toLowerCase() ?? "jpg";

  switch (extension) {
    case "png":
      return { extension, type: "image/png" };

    default:
      return { extension: "jpg", type: "image/jpeg" };
  }
}

async function uploadPhoto(
  userId: string,
  uri: string,
  index: number,
): Promise<{ path: string; url: string }> {
  const { extension, type } = imageType(uri);

  // path is under each users own folder
  const path = `${userId}/${Date.now()}-${index}.${extension}`;

  const bytes = await new File(uri).bytes();

  if (bytes.length === 0) {
    throw new Error("The photo could not be read.");
  }

  const { error } = await supabase.storage
    .from(LISTING_IMAGES)
    .upload(path, bytes, { contentType: type, upsert: false });

  if (error) throw error;

  // anyone signed in can view the photo with this URL.
  const { data } = supabase.storage.from(LISTING_IMAGES).getPublicUrl(path);

  return { path, url: data.publicUrl };
}

// remove photos that were uploaded,
// used when saving the listing fails
async function removePhotos(paths: string[]) {
  if (paths.length === 0) return;

  const { error } = await supabase.storage.from(LISTING_IMAGES).remove(paths);

  if (error) console.log("Could not remove photos:", error.message);
}

// upload the photos, then create the listing row.
// returns the new listing's id
export async function createListing(
  userId: string,
  listing: NewListing,
  photoUris: string[],
): Promise<string> {
  const uploaded: { path: string; url: string }[] = [];

  try {
    // upload in order -> first is cover photo
    for (let i = 0; i < photoUris.length; i++) {
      uploaded.push(await uploadPhoto(userId, photoUris[i], i));
    }

    // seller_id and created_at are filled in by the database.
    const { data, error } = await supabase
      .from("listings")
      .insert({
        ...listing,
        images: uploaded.map((photo) => photo.url),
      })
      .select("id")
      .single();

    if (error) throw error;

    return data.id as string;
  } catch (error) {
    // remove any photos if the listing creation failed
    await removePhotos(uploaded.map((photo) => photo.path));
    throw error;
  }
}

// Update a listing and its photos.
// Existing photo URLs are kept, and only new local photos are uploaded.
export async function updateListingPhotos(
  userId: string,
  listingId: string,
  changes: ListingChanges,
  photoUris: string[],
): Promise<void> {
  const uploaded: { path: string; url: string }[] = [];
  const finalUrls: string[] = [];

  try {
    // Keep photos in the order chosen by the user.
    for (let i = 0; i < photoUris.length; i++) {
      const uri = photoUris[i];

      // Photos already stored in Supabase don't need uploading again.
      if (uri.startsWith("https://") || uri.startsWith("http://")) {
        finalUrls.push(uri);
      } else {
        // Upload any new gallery or camera photos.
        const photo = await uploadPhoto(userId, uri, i);
        uploaded.push(photo);
        finalUrls.push(photo.url);
      }
    }

    // Update the listing only after all new photos have uploaded.
    const { data, error } = await supabase
      .from("listings")
      .update({
        ...changes,
        images: finalUrls,
      })
      .eq("id", listingId)
      .eq("seller_id", userId)
      .select("id")
      .maybeSingle();

    if (error) throw error;

    // A missing row or denied update should not count as success.
    if (!data) {
      throw new Error("Listing could not be updated.");
    }
  } catch (error) {
    // If saving fails, remove any newly uploaded photos.
    await removePhotos(uploaded.map((photo) => photo.path));
    throw error;
  }
}

// load the signed-in user's drafts
// drafts are summaries of the listings
export async function getMyDrafts(userId: string): Promise<DraftListing[]> {
  const { data, error } = await supabase
    .from("listings")
    .select("id, title, images, created_at")
    .eq("seller_id", userId)
    .eq("status", "draft")
    .order("created_at", { ascending: false });

  if (error) {
    console.log("Could not load drafts:", error.message);
    return [];
  }

  return data.map((row) => ({ ...row, images: row.images ?? [] }));
}

// load the location saved on the user's profile.
export async function getProfileLocation(userId: string): Promise<string> {
  const { data, error } = await supabase
    .from("profiles")
    .select("location")
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    console.log("Could not load profile location:", error.message);
    return "";
  }

  if (data === null || data === undefined) {
    return "";
  }
  if (data.location === null || data.location === undefined) {
    return "";
  }
  return data.location;
}
