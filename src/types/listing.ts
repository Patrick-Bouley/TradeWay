// The shapes of our listing data. They match the "listings" table in the Phase 2 plan.

export const CATEGORIES = [
  "Electronics",
  "Furniture",
  "Clothing",
  "Books",
  "Sports",
  "Home",
  "Toys",
  "Other",
] as const;

export const CONDITIONS = ["New", "Like New", "Good", "Fair"] as const;

export const SORT_OPTIONS = [
  "Newest",
  "Price: low to high",
  "Price: high to low",
] as const;

export type Category = (typeof CATEGORIES)[number];
export type Condition = (typeof CONDITIONS)[number];
export type SortOption = (typeof SORT_OPTIONS)[number];
export type ListingStatus = "draft" | "active" | "sold";

// The person selling the item (comes from the profiles table later).
export type Seller = {
  id: string;
  display_name: string;
  username: string;
};

export type Listing = {
  id: string;
  seller_id: string;
  seller: Seller;
  title: string;
  description: string;
  price: number;
  category: Category;
  condition: Condition;
  status: ListingStatus;
  location: string;
  images: string[]; // list of photo URLs
  created_at: string;
};

// Everything the filter panel and search bar can change.
export type Filters = {
  search: string;
  category: Category | null;
  condition: Condition | null;
  minPrice: string; // text, because it comes from a text box
  maxPrice: string;
  sort: SortOption;
};

export const DEFAULT_FILTERS: Filters = {
  search: "",
  category: null,
  condition: null,
  minPrice: "",
  maxPrice: "",
  sort: "Newest",
};
