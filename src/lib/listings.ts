import { MOCK_LISTINGS } from "@/data/mockListings";
import type { Listing } from "@/types/listing";

// Every screen gets its listing data from this file.
// Right now it uses fake data. When the Supabase tables are ready, only
// the code inside these functions changes. The screens stay the same.

let listings = [...MOCK_LISTINGS];

// Get all listings that are for sale.
export async function getActiveListings(): Promise<Listing[]> {
  return listings.filter((listing) => listing.status === "active");
}

// Get one listing by its id (null if it doesn't exist).
export async function getListing(id: string): Promise<Listing | null> {
  return listings.find((listing) => listing.id === id) ?? null;
}

// Change some fields on a listing.
export async function updateListing(
  id: string,
  changes: Partial<Listing>,
): Promise<void> {
  listings = listings.map((listing) =>
    listing.id === id ? { ...listing, ...changes } : listing,
  );
}
