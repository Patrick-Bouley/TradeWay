// TEMPORARY stand-in so the navigation works.
// with the real version. useTheme() must keep returning { theme, setTheme, colors }.
import { createContext, useContext, useState, type ReactNode } from "react";
import { useColorScheme } from "react-native";

import { Colors } from "@/constants/theme";

type Theme = "light" | "dark";

type ThemeValue = {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  colors: typeof Colors.light;
};

const ThemeContext = createContext<ThemeValue>({
  theme: "light",
  setTheme: () => {},
  colors: Colors.light,
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  // Start with the phone's own light/dark setting.
  const systemTheme = useColorScheme() === "dark" ? "dark" : "light";
  const [theme, setTheme] = useState<Theme>(systemTheme);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, colors: Colors[theme] }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
