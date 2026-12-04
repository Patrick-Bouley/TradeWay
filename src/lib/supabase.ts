import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import { AppState } from "react-native";

// EXPO_PUBLIC_ variables are set when the app is built
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "";
const supabaseKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

// One database client for the whole app.
export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    storage: AsyncStorage,     // save the session on the phone
    autoRefreshToken: true,    // get a new token before the old one expires
    persistSession: true,      // reload the saved session on startup
    detectSessionInUrl: false, // browser-only feature, not needed on mobile
  },
});

// Only refresh tokens while the app is open on screen.
AppState.addEventListener("change", (state) => {
  if (state === "active") {
    supabase.auth.startAutoRefresh();
  } else {
    supabase.auth.stopAutoRefresh();
  }
});