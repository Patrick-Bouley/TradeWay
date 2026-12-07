import { supabase } from "@/lib/supabase";
import type { Listing } from "@/types/listing";

// Every screen gets its listing data from this file.
// This version talks to the Supabase "listings" table.

// Get each listing plus the seller's name from the profiles table.
const SELECT = "*, seller:profiles!seller_id(id, display_name, username)";

// The fields a screen is allowed to change.
export type ListingChanges = Omit<
  Partial<Listing>,
  "id" | "seller_id" | "seller" | "created_at"
>;

// The database can store empty (null) values for drafts.
// This fills them in so the screens always get real values.
function toListing(row: any): Listing {
  return {
    ...row,
    title: row.title ?? "",
    description: row.description ?? "",
    price: Number(row.price ?? 0),
    location: row.location ?? "",
    images: row.images ?? [],
    seller: row.seller ?? {
      id: row.seller_id,
      display_name: "Unknown seller",
      username: "unknown",
    },
  };
}

// Get all listings that are for sale, newest first.
export async function getActiveListings(): Promise<Listing[]> {
  const { data, error } = await supabase
    .from("listings")
    .select(SELECT)
    .eq("status", "active")
    .order("created_at", { ascending: false });

  if (error) {
    console.log("Could not load listings:", error.message);
    return [];
  }
  return data.map(toListing);
}

// Get one listing by its id (null if it doesn't exist).
export async function getListing(id: string): Promise<Listing | null> {
  const { data, error } = await supabase
    .from("listings")
    .select(SELECT)
    .eq("id", id)
    .maybeSingle();

  if (error) {
    console.log("Could not load listing:", error.message);
    return null;
  }
  return data ? toListing(data) : null;
}

// Change some fields on a listing. Throws an error if it fails.
export async function updateListing(
  id: string,
  changes: ListingChanges,
): Promise<void> {
  const { data, error } = await supabase
    .from("listings")
    .update(changes)
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) throw error;

  // Don't report success when no listing was updated.
  if (!data) {
    throw new Error("Listing not found or update not permitted.");
  }
}

// Get listings created by one user, including drafts and sold items.
export async function getMyListings(userId: string): Promise<Listing[]> {
  const { data, error } = await supabase
    .from("listings")
    .select(SELECT)
    .eq("seller_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    console.log("Could not load my listings:", error.message);
    throw error;
  }

  return data.map(toListing);
}

// Get the listings bookmarked by the signed-in user.
export async function getSavedListings(userId: string): Promise<Listing[]> {
  // First, find the listing IDs saved by this user.
  const { data: savedRows, error: savedError } = await supabase
    .from("saved_listings")
    .select("listing_id")
    .eq("user_id", userId);

  if (savedError) {
    console.log("Could not load saved items:", savedError.message);
    throw savedError;
  }

  // Avoid querying listings when nothing has been saved.
  if (!savedRows || savedRows.length === 0) {
    return [];
  }

  const listingIds = savedRows.map((row) => row.listing_id);

  // Get the actual listing details for those saved IDs.
  const { data, error } = await supabase
    .from("listings")
    .select(SELECT)
    .in("id", listingIds)
    .neq("status", "draft")
    .order("created_at", { ascending: false });

  if (error) {
    console.log("Could not load saved listings:", error.message);
    throw error;
  }

  return (data ?? []).map(toListing);
}
