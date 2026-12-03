import { Stack } from "expo-router";

/**
 * Stack for the conversation detail area, outside the (tabs) group.
 *
 * Contains only the detail page — the conversations list is a regular tab
 * in (tabs) and is not part of this stack. Because this whole branch sits
 * outside the tab navigator, the detail screen renders without the bottom
 * tab bar. Headers are hidden at both levels: the screen draws its own
 * custom header per the design (guide.md).
 */
const ConversationDetailLayout = () => {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="[id]" options={{ headerShown: false }} />
    </Stack>
  );
};

export default ConversationDetailLayout;
