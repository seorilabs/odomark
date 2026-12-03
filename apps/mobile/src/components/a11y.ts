import { Platform } from "react-native";

type KeyEvent = { key?: string; nativeEvent?: { key?: string }; preventDefault?: () => void };

/**
 * RN Web presses only button roles with the space bar. Tabs, switches, radios and checkboxes take
 * Space too (WAI-ARIA keyboard patterns), so this adds it on the web. Spread the result on a Pressable.
 */
export function spaceToPress(onPress: () => void): { onKeyDown?: (event: KeyEvent) => void } {
  if (Platform.OS !== "web") return {};
  return {
    onKeyDown: (event) => {
      const key = event.key ?? event.nativeEvent?.key;
      if (key !== " " && key !== "Spacebar") return;
      event.preventDefault?.();
      onPress();
    },
  };
}

/** ARIA attributes RN does not type for native views but RN Web passes to the DOM. */
export function webOnly(props: Record<string, unknown>): Record<string, unknown> {
  return Platform.OS === "web" ? props : {};
}
