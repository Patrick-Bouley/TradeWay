// TEMPORARY stand-in so the navigation works.
// with the real Supabase version. useAuth() must keep returning
// { session, isLoading }.
import { createContext, useContext, type ReactNode } from "react";

type Session = { user: { id: string } };

type AuthValue = {
  session: Session | null; // null means signed out
  isLoading: boolean; // true while the saved session is being read
};

// For testing: pretend the user "user-me" is signed in.
const value: AuthValue = {
  session: { user: { id: "user-me" } },
  isLoading: false,
};

const AuthContext = createContext<AuthValue>(value);

export function AuthProvider({ children }: { children: ReactNode }) {
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
