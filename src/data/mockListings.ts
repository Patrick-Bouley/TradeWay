import type { Listing } from "@/types/listing";

// Fake listings so we can build the screens before Supabase is ready.
// Delete this file once lib/listings.ts uses the real database.

const me = { id: "user-me", display_name: "You (test user)", username: "testuser" };
const ava = { id: "user-ava", display_name: "Ava Chen", username: "avac" };
const noah = { id: "user-noah", display_name: "Noah Singh", username: "noahs" };

const photo = (name: string) => `https://picsum.photos/seed/${name}/600/600`;

export const MOCK_LISTINGS: Listing[] = [
  {
    id: "1",
    seller_id: ava.id,
    seller: ava,
    title: "Mountain bike, 21 speed",
    description: "Lightly used with new brake pads. Great for trails or commuting.",
    price: 240,
    category: "Sports",
    condition: "Good",
    status: "active",
    location: "Calgary, NW",
    images: [photo("bike1"), photo("bike2")],
    created_at: "2026-11-27T15:00:00Z",
  },
  {
    id: "2",
    seller_id: me.id,
    seller: me,
    title: "Desk lamp with USB port",
    description: "Dimmable LED lamp with three colour settings. Works perfectly.",
    price: 25,
    category: "Home",
    condition: "Like New",
    status: "active",
    location: "Calgary, SE",
    images: [photo("lamp1")],
    created_at: "2026-11-26T12:00:00Z",
  },
  {
    id: "3",
    seller_id: noah.id,
    seller: noah,
    title: "Intro to Algorithms textbook",
    description: "Some highlighting in the first chapters, otherwise clean.",
    price: 45,
    category: "Books",
    condition: "Fair",
    status: "active",
    location: "Calgary, NE",
    images: [photo("book1")],
    created_at: "2026-11-25T09:30:00Z",
  },
  {
    id: "4",
    seller_id: ava.id,
    seller: ava,
    title: "Wireless headphones",
    description: "Noise cancelling with a 30 hour battery. Comes with case and cable.",
    price: 90,
    category: "Electronics",
    condition: "Like New",
    status: "active",
    location: "Calgary, SW",
    images: [photo("phones1"), photo("phones2")],
    created_at: "2026-11-24T18:45:00Z",
  },
  {
    id: "5",
    seller_id: me.id,
    seller: me,
    title: "Winter jacket, size M",
    description: "Warm and waterproof. Worn for two seasons.",
    price: 60,
    category: "Clothing",
    condition: "Good",
    status: "sold",
    location: "Calgary, NW",
    images: [photo("jacket1")],
    created_at: "2026-11-20T10:00:00Z",
  },
];
