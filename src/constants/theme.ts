/*
 * TradeWay Theme Constants
 *
 * This file stores the colours and styling values used throughout the app.
 * Keeping them here helps us maintain a consistent design across screens.
 *
 * Light and Dark Mode use the same colour names, but different hex values.
 * When we implement ThemeContext, it will determine which palette to use.
 *
 * Use these constants instead of hardcoding colours and spacing in each screen.
 * These can be changed as we develop and actually see how things look
 * but it should be a matter of changing things here compared to every individual file
 */

export const Colors = {
  light: {
    // Main TradeWay colour. Used for important buttons, icons, and selected tabs.
    primary: "#684A83",

    // Main background colour behind the content of each screen.
    background: "#F7F3FA",

    // Background for cards, forms, and grouped sections.
    surface: "#E8DCF2",

    // Slightly different surface colour for separating smaller sections.
    surfaceVariant: "#DFD0EB",

    // Used for highlighted areas, such as the profile picture background.
    primaryContainer: "#EADBFC",

    // Another container colour for secondary cards or highlighted information.
    secondaryContainer: "#E8DEF8",

    // Used for borders around inputs, cards, and other elements.
    outline: "#C5B2D6",

    // Main text colour for titles, headings, and important information.
    text: "#302638",

    // Less important text, such as descriptions, hints, and subtitles.
    secondaryText: "#5F5568",

    // Text and icons placed on buttons using the primary colour.
    onPrimary: "#FFFFFF",

    // Used to show a successful action or positive status.
    success: "#2E7D32",

    // Used for warnings or information that needs attention.
    warning: "#ED6C02",

    // Used for validation errors and failed actions.
    error: "#BA1A1A",
  },

  dark: {
    // Lighter primary colour so buttons and icons are visible in Dark Mode.
    primary: "#C4A7E7",

    // Main background for screens when Dark Mode is enabled.
    background: "#19151F",

    // Dark background for cards, forms, and grouped sections.
    surface: "#2B2332",

    // Alternative surface colour for separating smaller sections.
    surfaceVariant: "#362D3F",

    // Container colour for highlighted areas in Dark Mode.
    primaryContainer: "#50445E",

    // Secondary container colour for other cards or grouped information.
    secondaryContainer: "#3D3446",

    // Used for borders and outlines in Dark Mode.
    outline: "#50445E",

    // Main text colour for readable headings and important information.
    text: "#FFFFFF",

    // Less important text, such as descriptions and subtitles.
    secondaryText: "#B7A9C0",

    // Text and icons displayed on primary-coloured buttons in Dark Mode.
    onPrimary: "#19151F",

    // Positive status or successful actions.
    success: "#81C784",

    // Warnings or information requiring attention.
    warning: "#FFB74D",

    // Validation errors and failed actions.
    error: "#E57373",
  },
};

/*
 * Spacing
 *
 * Use these values for margins, padding, and gaps.
 * This helps keep the distance between elements consistent.
 */
export const Spacing = {
  small: 8, // Small gaps between related items, icons, or text.
  medium: 12, // Spacing inside smaller cards or between form elements.
  large: 16, // Standard screen margins and padding inside larger cards.
  section: 24, // Larger gaps between sections of a screen.
};

/*
 * Border Radius
 *
 * Controls how rounded the corners of an element are.
 * Larger values make the corners more rounded.
 */
export const BorderRadius = {
  input: 12, // Text inputs, search fields, and dropdowns.
  button: 12, // Buttons and other pressable controls.
  card: 16, // Profile cards, listing cards, and grouped sections.
  smallBadge: 6, // Compact status badges.
  thumbnail: 8, // Small listing images in chat cards.
};

/*
 * Font Families
 *
 * Plus Jakarta Sans is used for headings, titles, and buttons.
 * Inter is used for body text, descriptions, and chat messages.
 *
 * Each font weight has its own name so screens can use the
 * correct version without needing to load fonts themselves.
 */
export const Fonts = {
  heading: "PlusJakartaSans",
  headingSemiBold: "PlusJakartaSansSemiBold",
  headingBold: "PlusJakartaSansBold",

  body: "Inter",
  bodySemiBold: "InterSemiBold",
  bodyBold: "InterBold",
};

/*
 * Font Sizes
 *
 * Standard font sizes used for different types of text.
 * These follow the typography sizes planned in Phase 2.
 *
 * Plus Jakarta Sans will be used for headings and buttons.
 * Inter will be used for body text and descriptions.
 * The actual font files will be loaded separately later.
 */
export const FontSizes = {
  pageTitle: 28, // Main page titles, such as "Profile" or "Browse".
  sectionHeading: 20, // Main headings separating sections of a screen.
  smallHeading: 18, // Smaller headings inside sections.
  cardTitle: 16, // Titles on listings, profile cards, and similar items.
  body: 14, // General text, descriptions, and information.
  secondary: 12, // Smaller subtitles, hints, and less important text.
  button: 14, // Text displayed inside buttons.
  badge: 11, // Smaller text for unread badges.

  // Chat-specific text sizes.
  chatName: 16, // Name of the person in the chat.
  chatMessage: 14, // Text inside sent and received message bubbles.
  chatPreview: 12, // Short message preview on the Chats screen.
  chatTime: 10, // Timestamps shown above messages.
};

/*
 * Control Height
 *
 * Minimum height used for buttons and text inputs.
 * This keeps interactive elements large enough to tap on mobile devices.
 */
export const ControlHeight = 48;
