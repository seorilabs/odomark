import { createContext, useContext } from "react";
import type { TextStyle } from "react-native";

/** "Service manual" look: warm paper, deep workshop green, status colours that never stand alone. */
export interface Palette {
  scheme: "light" | "dark";
  bg: string;
  surface: string;
  surfaceAlt: string;
  line: string;
  /** Outline of an input or an off switch: at least 3:1 against every surface. */
  control: string;
  brand: string;
  onBrand: string;
  brandSoft: string;
  text: string;
  textMuted: string;
  ok: string;
  soon: string;
  overdue: string;
  fuel: string;
  service: string;
  other: string;
  danger: string;
  scrim: string;
}

export const LIGHT: Palette = {
  scheme: "light",
  bg: "#F6F4EE",
  surface: "#FFFFFF",
  surfaceAlt: "#EFECE4",
  line: "#DDD8CC",
  control: "#857F72",
  brand: "#1E5B45",
  onBrand: "#FFFFFF",
  brandSoft: "#E1EDE7",
  text: "#1B1F23",
  textMuted: "#5F6468",
  ok: "#5B6B7A",
  soon: "#8A5A00",
  overdue: "#C2412D",
  fuel: "#1E5B45",
  service: "#B5762A",
  other: "#6E7F8F",
  danger: "#B3261E",
  scrim: "rgba(20, 23, 26, 0.45)",
};

export const DARK: Palette = {
  scheme: "dark",
  bg: "#14171A",
  surface: "#1D2125",
  surfaceAlt: "#262B30",
  line: "#2E3439",
  control: "#737A81",
  brand: "#5FB08F",
  onBrand: "#0D1F18",
  brandSoft: "#1F3A2F",
  text: "#E8E6E1",
  textMuted: "#A3A8AD",
  ok: "#9AA9B6",
  soon: "#E2A93A",
  overdue: "#E8705C",
  fuel: "#5FB08F",
  service: "#E0A25A",
  other: "#9AA9B6",
  danger: "#F2867B",
  scrim: "rgba(0, 0, 0, 0.6)",
};

export const SPACE = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const RADIUS = { sm: 8, md: 12, lg: 16, pill: 999 } as const;
export const MIN_TOUCH = 48;

export const TYPE = {
  display: { fontSize: 28, fontWeight: "700", letterSpacing: -0.3 },
  title: { fontSize: 20, fontWeight: "700" },
  heading: { fontSize: 16, fontWeight: "700" },
  body: { fontSize: 15, fontWeight: "400" },
  label: { fontSize: 13, fontWeight: "600" },
  caption: { fontSize: 12, fontWeight: "400" },
  overline: { fontSize: 11, fontWeight: "700", letterSpacing: 0.8, textTransform: "uppercase" },
} satisfies Record<string, TextStyle>;

export const TABULAR: TextStyle = { fontVariant: ["tabular-nums"] };

export const ThemeContext = createContext<Palette>(LIGHT);

export function usePalette(): Palette {
  return useContext(ThemeContext);
}
