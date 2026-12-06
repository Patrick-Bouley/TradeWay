import type { Filters, Listing } from "@/types/listing";

// Takes the list of listings and the current filters,
// and returns only the listings that match (in the chosen order).
export function filterListings(listings: Listing[], filters: Filters): Listing[] {
  const search = filters.search.trim().toLowerCase();
  const minPrice = Number(filters.minPrice);
  const maxPrice = Number(filters.maxPrice);

  const results = listings.filter((listing) => {
    // Search matches the title or the description.
    const text = (listing.title + " " + listing.description).toLowerCase();
    if (search && !text.includes(search)) return false;

    if (filters.category && listing.category !== filters.category) return false;
    if (filters.condition && listing.condition !== filters.condition) return false;

    // An empty price box means "no limit".
    if (filters.minPrice && listing.price < minPrice) return false;
    if (filters.maxPrice && listing.price > maxPrice) return false;

    return true;
  });

  // Sort a copy so the original list isn't changed.
  return [...results].sort((a, b) => {
    if (filters.sort === "Price: low to high") return a.price - b.price;
    if (filters.sort === "Price: high to low") return b.price - a.price;
    return b.created_at.localeCompare(a.created_at); // newest first
  });
}
