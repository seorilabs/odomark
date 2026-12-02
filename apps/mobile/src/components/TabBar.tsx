import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { TabKey } from "../state/AppContext";
import { SPACE, usePalette } from "../theme/tokens";
import { Icon, type IconName } from "./Icon";

const TABS: { key: TabKey; icon: IconName }[] = [
  { key: "garage", icon: "garage" },
  { key: "history", icon: "history" },
  { key: "stats", icon: "stats" },
  { key: "settings", icon: "settings" },
];

export function TabBar({ active, onChange, label }: { active: TabKey; onChange: (tab: TabKey) => void; label: (tab: TabKey) => string }) {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  return (
    <View accessibilityRole="tablist" style={[styles.bar, { backgroundColor: p.surface, borderTopColor: p.line, paddingBottom: Math.max(insets.bottom, 4) }]}>
      {TABS.map((tab) => {
        const selected = tab.key === active;
        const color = selected ? p.brand : p.textMuted;
        return (
          <Pressable
            key={tab.key}
            testID={`tab-${tab.key}`}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={label(tab.key)}
            onPress={() => onChange(tab.key)}
            style={styles.tab}
          >
            <View style={[styles.indicator, { backgroundColor: selected ? p.brandSoft : "transparent" }]}>
              <Icon name={tab.icon} color={color} size={22} />
            </View>
            <Text style={[styles.label, { color, fontWeight: selected ? "700" : "500" }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
              {label(tab.key)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: "row", borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 6 },
  tab: { flex: 1, alignItems: "center", gap: 2, minHeight: 56, justifyContent: "center", paddingHorizontal: SPACE.xs },
  indicator: { width: 56, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center" },
  label: { fontSize: 12 },
});
