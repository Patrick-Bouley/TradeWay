# TradeWay

TradeWay is a mobile marketplace application developed as a team project using **Expo, React Native, TypeScript, and Supabase**. Users can create and manage listings, browse items posted by other users, save items they are interested in, and contact sellers through listing-specific conversations.

## Features

- **Authentication:** Sign up, sign in, sign out, and persistent sessions using Supabase Auth.
- **Home:** Greeting, active listings belonging to the current user, saved-listing count, *Fresh near you* listings from other sellers, and up to five recent conversations.
- **Browse:** Browse active listings, search by keyword, and apply listing filters. Browse can include the signed-in user's own items.
- **Sell:** Publish listings with photos, item details, category, condition, location, price, and an *Open to offers* option. Save incomplete listings as drafts.
- **My Listings:** Manage active, sold, and draft listings; edit listing information and photos.
- **Saved Listings:** Save and remove listings for later viewing.
- **Chats:** Start a conversation from a listing, exchange messages with the buyer or seller, view unread indicators, filter conversations by Buying, Selling, or Unread, and permanently delete a conversation for both participants after confirmation.
- **Profile and Settings:** View and edit profile details and avatars, change password, toggle light/dark mode, and save notification preferences.

**Current scope:** Notification preference switches are stored in Supabase, but the app does not implement actual push, email, or SMS notifications. Some settings are placeholders or local-only controls. Chat messages are saved in Supabase; the chat screen polls for updates while open.

## Tech Stack

| Area | Technology |
| --- | --- |
| Mobile application | React Native, Expo SDK 58, TypeScript |
| Navigation | Expo Router (tabs and stack routes) |
| Backend | Supabase Auth, PostgreSQL, Row Level Security (RLS), Storage |
| Forms and validation | React Hook Form, Zod |
| Photos | Expo Image Picker, Expo File System, Supabase Storage |
| Preferences and sessions | React Context and AsyncStorage |

## Requirements

- Node.js and npm
- Expo Go on a compatible device **or** an Android/iOS emulator or supported development build
- A Supabase project with the expected database schema, Storage buckets, and access policies
- Network access to Supabase

## Getting Started

1. Clone the repository and open its root directory.
2. Install dependencies:

   ```bash
   npm ci
   ```

3. In the project root, create `.env.local` with your Supabase project URL and **publishable** key:

   ```dotenv
   EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
   ```

   Obtain these from your Supabase project's API settings. Use the project API URL, **not** a `supabase.com/dashboard/project/...` link. Never put a service-role or secret key in an `EXPO_PUBLIC_` variable. The `.env.local` file is excluded from Git.

4. Ensure the Supabase schema and policies described below are configured.
5. Start Expo:

   ```bash
   npx expo start --clear
   ```

6. Open the application using the Expo terminal options and sign in or create an account.

**Other commands**

```bash
npm run android       # Start the Android target
npm run ios           # Start the iOS target (requires a supported environment)
npm run web           # Start the web target
npx tsc --noEmit      # Check TypeScript
```

This project intentionally does **not** include custom Expo icon or splash-screen assets; `app.json` does not reference an `assets/` folder.

## Supabase Database

TradeWay uses five application tables:

| Table | Purpose |
| --- | --- |
| `profiles` | User names, location, bio, avatar URL, and notification preferences |
| `listings` | Item details, images, prices, statuses, and `open_to_offers` |
| `saved_listings` | Listings saved by individual users |
| `conversations` | One buyer/seller conversation for each listing and buyer |
| `messages` | Messages, sender IDs, timestamps, and `read_at` receipts |

The expected database setup also includes:

- A sign-up trigger that creates a profile when a Supabase Auth user registers.
- RLS policies limiting listing changes to their sellers, saved listings to their owners, and conversations/messages to the relevant buyer and seller.
- The `public.delete_conversation(p_conversation_id uuid)` database function, which deletes a conversation and its messages only when the authenticated caller is a participant.
- Public `listing-images` and `avatars` Storage buckets, with write access restricted to the user's own folder.

### SQL files in this repository

- `database/chat_specific.sql`: Updates chat-specific permissions and the conversation deletion function **in an existing database** with the required tables.
- `database/create.sql`: **Not yet a complete fresh-database installation script in this archive.** It begins partway through a policy and does not include the table creation statements. Replace it with the full consolidated create script before using it to initialize a new Supabase project.

**Do not run the existing-database update script on an empty project or rerun a full create script on a populated project.** The live Supabase project may have additional data or schema changes that are not represented by an incomplete SQL export.

## Application Structure

```text
TradeWay/
├── database/              # SQL setup and existing-database updates
├── src/
│   ├── app/               # Expo Router screens and navigation
│   │   ├── (tabs)/        # Home, Browse, Sell, Chats, Profile
│   │   ├── chats/         # Conversation detail
│   │   ├── listing/       # Listing detail and editing
│   │   └── profile/       # Profile editing, listings, settings
│   ├── components/        # Reusable cards, forms, chat and listing UI
│   ├── constants/         # Shared theme values
│   ├── context/           # Authentication and appearance context
│   ├── hooks/             # Listing photo helpers
│   ├── lib/               # Supabase, listings, chats, avatars, filters
│   ├── schemas/           # Listing and draft validation
│   └── types/             # Shared TypeScript types
├── app.json
├── package.json
└── README.md
```

## Suggested Functional Tests

1. Create two user accounts and verify profile creation, sign-in, sign-out, and session persistence.
2. Publish a listing from Account A; verify it appears in Browse, but not Account A's *Fresh near you* section. Verify Account B can see it there.
3. Edit the listing and its photos, save a draft, mark a listing as sold, and check My Listings status filters.
4. Save and unsave a listing; confirm Saved Listings updates correctly.
5. Use Account B to contact Account A about the listing, exchange messages in both directions, and check unread indicators and Home's recent chats.
6. Delete the conversation and verify it disappears for both users. Confirm an unrelated account cannot access it.
7. Change profile details, update a password, and restart the app to confirm saved preferences persist.
8. Check light/dark appearance, empty states, validation errors, and permission failures.

## Notes

- A listing deletion cascades to its saved-listing records, associated conversations, and their messages in the expected database schema.
- Deleting database listing rows does **not** automatically remove previously uploaded image objects from Supabase Storage.
- Photos in demo listings should be images the team is permitted to use.
- The app requires a working Supabase configuration; the repository does not include live account credentials or database contents.
