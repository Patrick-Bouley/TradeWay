import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useState,
} from "react";

import { Colors } from "../constants/theme";

// The two theme options supported by TradeWay.
type Theme = "light" | "dark";

// Information shared with every screen.
type ThemeContextType = {
  theme: Theme;
  setTheme: (newTheme: Theme) => void;
  colors: typeof Colors.light;
};

// Create the context that will hold the shared theme.
const ThemeContext = createContext<ThemeContextType | null>(null);

// Key used to save the selected theme on the device.
const THEME_KEY = "tradeway.theme";

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  // Start with Light Mode until the saved preference loads.
  const [theme, setThemeState] = useState<Theme>("light");
  const [loading, setLoading] = useState(true);

  // Load the saved theme when the app starts.
  useEffect(() => {
    const loadTheme = async () => {
      try {
        const savedTheme = await AsyncStorage.getItem(THEME_KEY);

        if (savedTheme === "light" || savedTheme === "dark") {
          setThemeState(savedTheme);
        }
      } catch (error) {
        console.log("Error loading theme:", error);
      } finally {
        setLoading(false);
      }
    };

    loadTheme();
  }, []);

  // Change the theme and save the new selection.
  const setTheme = (newTheme: Theme) => {
    setThemeState(newTheme);

    AsyncStorage.setItem(THEME_KEY, newTheme).catch((error) => {
      console.log("Error saving theme:", error);
    });
  };

  // Select the matching colour palette.
  const colors = Colors[theme];

  // Wait for the saved preference to load.
  if (loading) {
    return null;
  }

  return (
    <ThemeContext.Provider value={{ theme, setTheme, colors }}>
      {children}
    </ThemeContext.Provider>
  );
};

// Screens use this hook to access the shared theme.
export const useTheme = () => {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error("useTheme must be used inside ThemeProvider");
  }

  return context;
};
