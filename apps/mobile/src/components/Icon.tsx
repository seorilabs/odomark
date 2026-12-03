import React from "react";
import { View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";

export type IconName =
  | "garage"
  | "history"
  | "stats"
  | "settings"
  | "fuel"
  | "wrench"
  | "receipt"
  | "bell"
  | "plus"
  | "close"
  | "chevronLeft"
  | "chevronRight"
  | "import"
  | "export"
  | "file"
  | "trash"
  | "edit"
  | "car";

/** Line icons on a 24px grid, 2px stroke. Decorative unless a label is passed by the caller. */
export function Icon({ name, size = 22, color }: { name: IconName; size?: number; color: string }) {
  const stroke = { stroke: color, strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" };
  return (
    <View aria-hidden style={{ width: size, height: size }}>
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === "garage" && (
        <>
          <Path d="M3 10.5 12 4l9 6.5V20H3z" {...stroke} />
          <Path d="M7 20v-6h10v6M7 17h10" {...stroke} />
        </>
      )}
      {name === "history" && (
        <>
          <Path d="M8 6h12M8 12h12M8 18h12" {...stroke} />
          <Circle cx="4" cy="6" r="1" fill={color} />
          <Circle cx="4" cy="12" r="1" fill={color} />
          <Circle cx="4" cy="18" r="1" fill={color} />
        </>
      )}
      {name === "stats" && <Path d="M4 20V10M10 20V4M16 20v-7M22 20H2" {...stroke} />}
      {name === "settings" && (
        <>
          <Circle cx="12" cy="12" r="3" {...stroke} />
          <Path
            d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"
            {...stroke}
          />
        </>
      )}
      {name === "fuel" && (
        <>
          <Path d="M4 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M3 21h12M4 10h10" {...stroke} />
          <Path d="M14 8h2a2 2 0 0 1 2 2v6a1.5 1.5 0 0 0 3 0V8l-3-3" {...stroke} />
        </>
      )}
      {name === "wrench" && <Path d="M14.7 6.3a4 4 0 0 0 5 5l-9.4 9.4a2.1 2.1 0 0 1-3-3l9.4-9.4a4 4 0 0 1-2-2zM14.7 6.3 17 4" {...stroke} />}
      {name === "receipt" && (
        <>
          <Path d="M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2z" {...stroke} />
          <Path d="M9 8h6M9 12h6" {...stroke} />
        </>
      )}
      {name === "bell" && (
        <>
          <Path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" {...stroke} />
          <Path d="M13.7 21a2 2 0 0 1-3.4 0" {...stroke} />
        </>
      )}
      {name === "plus" && <Path d="M12 5v14M5 12h14" {...stroke} />}
      {name === "close" && <Path d="M6 6l12 12M18 6 6 18" {...stroke} />}
      {name === "chevronLeft" && <Path d="M15 18l-6-6 6-6" {...stroke} />}
      {name === "chevronRight" && <Path d="M9 18l6-6-6-6" {...stroke} />}
      {name === "import" && <Path d="M12 3v12M7 10l5 5 5-5M4 21h16" {...stroke} />}
      {name === "export" && <Path d="M12 15V3M7 8l5-5 5 5M4 21h16" {...stroke} />}
      {name === "file" && (
        <>
          <Path d="M14 3H6v18h12V7z" {...stroke} />
          <Path d="M14 3v4h4M9 13h6M9 17h6" {...stroke} />
        </>
      )}
      {name === "trash" && <Path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" {...stroke} />}
      {name === "edit" && <Path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4" {...stroke} />}
      {name === "car" && (
        <>
          <Path d="M4.5 16.5H3a1 1 0 0 1-1-1V13l2.6-4.4A2 2 0 0 1 6.3 7.5h7.4a2 2 0 0 1 1.5.7L18.5 12H21a1 1 0 0 1 1 1v2.5a1 1 0 0 1-1 1h-1.5M8.5 16.5h7M2.5 12h16" {...stroke} />
          <Circle cx="6.5" cy="16.5" r="2" {...stroke} />
          <Circle cx="17.5" cy="16.5" r="2" {...stroke} />
        </>
      )}
    </Svg>
    </View>
  );
}
