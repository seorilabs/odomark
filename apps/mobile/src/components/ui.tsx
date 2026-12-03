import React, { type ComponentRef, type ReactNode, type Ref } from "react";
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { MIN_TOUCH, RADIUS, SPACE, TABULAR, TYPE, usePalette } from "../theme/tokens";
import { spaceToPress } from "./a11y";
import { Icon, type IconName } from "./Icon";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

export function Button({
  label,
  onPress,
  variant = "primary",
  icon,
  disabled,
  testID,
  accessibilityHint,
  style,
  compact,
  iconOnly,
  ref,
}: {
  ref?: Ref<ComponentRef<typeof View>>;
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: IconName;
  disabled?: boolean;
  testID?: string;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
  compact?: boolean;
  /** Show only the icon; `label` is still announced by screen readers. */
  iconOnly?: boolean;
}) {
  const p = usePalette();
  const bg = variant === "primary" ? p.brand : variant === "secondary" ? p.surface : "transparent";
  const fg = variant === "primary" ? p.onBrand : variant === "danger" ? p.danger : variant === "ghost" ? p.brand : p.text;
  const border = variant === "secondary" ? p.line : variant === "danger" ? p.danger : "transparent";
  return (
    <Pressable
      ref={ref}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        compact && styles.buttonCompact,
        { backgroundColor: bg, borderColor: border, opacity: disabled ? 0.45 : pressed ? 0.8 : 1 },
        style,
      ]}
    >
      {icon ? <Icon name={icon} size={iconOnly ? 24 : 20} color={fg} /> : null}
      {iconOnly ? null : (
        <Text style={[TYPE.heading, { color: fg, fontSize: compact ? 14 : 16, textAlign: "center", flexShrink: 1 }]} numberOfLines={2}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}

export function IconButton({ icon, label, onPress, testID, color }: { icon: IconName; label: string; onPress: () => void; testID?: string; color?: string }) {
  const p = usePalette();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [styles.iconButton, { opacity: pressed ? 0.6 : 1 }]}
    >
      <Icon name={icon} color={color ?? p.text} />
    </Pressable>
  );
}

export function Chip({
  label,
  selected,
  onPress,
  testID,
  tone,
  multi,
  action,
  disabled,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  testID?: string;
  tone?: string;
  /** Shown but locked, such as units once a vehicle has records. */
  disabled?: boolean;
  /** Several chips of the group can be on at once (a checkbox rather than a radio). */
  multi?: boolean;
  /** The chip does something instead of choosing a value, such as "+ Add vehicle". */
  action?: boolean;
}) {
  const p = usePalette();
  const accent = tone ?? p.brand;
  return (
    <Pressable
      testID={testID}
      accessibilityRole={action ? "button" : multi ? "checkbox" : "radio"}
      aria-checked={action ? undefined : selected}
      aria-disabled={disabled || undefined}
      disabled={disabled}
      accessibilityLabel={label}
      onPress={onPress}
      {...(action || disabled ? {} : spaceToPress(onPress))}
      style={({ pressed }) => [
        styles.chip,
        { borderColor: selected ? accent : p.line, backgroundColor: selected ? p.brandSoft : p.surface, opacity: pressed ? 0.8 : 1 },
      ]}
    >
      <Text style={[TYPE.label, { color: selected ? (tone ?? p.text) : p.text }]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

/** Equal-width single choice for a short fixed set, such as a time period. Labels wrap to two lines. */
export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  testID,
  label,
}: {
  options: readonly { key: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  testID: string;
  /** Names the group for screen readers. */
  label?: string;
}) {
  const p = usePalette();
  return (
    <View role="radiogroup" aria-label={label} style={[styles.segmented, { backgroundColor: p.surfaceAlt, borderColor: p.line }]}>
      {options.map((o) => {
        const selected = o.key === value;
        return (
          <Pressable
            key={String(o.key)}
            testID={`${testID}-${o.key}`}
            accessibilityRole="radio"
            aria-checked={selected}
            accessibilityLabel={o.label}
            onPress={() => onChange(o.key)}
            {...spaceToPress(() => onChange(o.key))}
            style={[styles.segment, selected ? { backgroundColor: p.surface, borderColor: p.brand } : { borderColor: "transparent" }]}
          >
            <Text numberOfLines={2} style={[TYPE.label, { color: selected ? p.brand : p.textMuted, textAlign: "center" }]}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** A row of chips. Give `role` and `label` when the chips form one choice, so screen readers name the group. */
export function ChipRow({ children, wrap, role, label }: { children: ReactNode; wrap?: boolean; role?: "radiogroup" | "group"; label?: string }) {
  return (
    <View role={role} aria-label={label} style={[styles.chipRow, wrap ? styles.wrap : null]}>
      {children}
    </View>
  );
}

export function Card({ children, style, testID }: { children: ReactNode; style?: StyleProp<ViewStyle>; testID?: string }) {
  const p = usePalette();
  return (
    <View testID={testID} style={[styles.card, { backgroundColor: p.surface, borderColor: p.line }, style]}>
      {children}
    </View>
  );
}

export function SectionLabel({ children }: { children: string }) {
  const p = usePalette();
  return (
    <Text accessibilityRole="header" style={[TYPE.overline, { color: p.textMuted, marginTop: SPACE.lg, marginBottom: SPACE.sm }]}>
      {children}
    </Text>
  );
}

export function ScreenTitle({ title, right }: { title: string; right?: ReactNode }) {
  const p = usePalette();
  return (
    <View style={styles.screenTitle}>
      <Text accessibilityRole="header" style={[TYPE.title, { color: p.text, flex: 1 }]} numberOfLines={1}>
        {title}
      </Text>
      {right}
    </View>
  );
}

export function ListRow({
  icon,
  title,
  subtitle,
  value,
  onPress,
  testID,
  tone,
  accessibilityLabel,
}: {
  icon?: IconName;
  title: string;
  subtitle?: string;
  value?: string;
  onPress?: () => void;
  testID?: string;
  tone?: string;
  accessibilityLabel?: string;
}) {
  const p = usePalette();
  const content = (
    <>
      {icon ? (
        <View style={[styles.rowIcon, { backgroundColor: p.surfaceAlt }]}>
          <Icon name={icon} size={20} color={tone ?? p.text} />
        </View>
      ) : null}
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[TYPE.body, { color: tone === p.danger ? p.danger : p.text, fontWeight: "600" }]}>{title}</Text>
        {subtitle ? <Text style={[TYPE.caption, { color: p.textMuted }]}>{subtitle}</Text> : null}
      </View>
      {value ? <Text style={[TYPE.body, TABULAR, { color: p.text, fontWeight: "600" }]}>{value}</Text> : null}
    </>
  );
  if (!onPress) {
    return <View style={styles.row}>{content}</View>;
  }
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? [title, subtitle, value].filter(Boolean).join(", ")}
      onPress={onPress}
      style={({ pressed }) => [styles.row, { opacity: pressed ? 0.7 : 1 }]}
    >
      {content}
    </Pressable>
  );
}

export function Divider() {
  const p = usePalette();
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: p.line }} />;
}

export function ProgressBar({ value, color, label }: { value: number; color: string; label: string }) {
  const p = usePalette();
  const clamped = Math.max(0, Math.min(1, value));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
      style={[styles.track, { backgroundColor: p.surfaceAlt }]}
    >
      <View style={[styles.fill, { width: `${clamped * 100}%`, backgroundColor: color }]} />
    </View>
  );
}

export function EmptyState({ icon, title, body, children }: { icon: IconName; title: string; body: string; children?: ReactNode }) {
  const p = usePalette();
  return (
    <View style={styles.empty}>
      <View style={[styles.emptyIcon, { backgroundColor: p.brandSoft }]}>
        <Icon name={icon} size={32} color={p.brand} />
      </View>
      <Text accessibilityRole="header" style={[TYPE.heading, { color: p.text, textAlign: "center" }]}>
        {title}
      </Text>
      <Text style={[TYPE.body, { color: p.textMuted, textAlign: "center" }]}>{body}</Text>
      {children ? <View style={{ alignSelf: "stretch", gap: SPACE.sm, marginTop: SPACE.sm }}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  segmented: { flexDirection: "row", borderRadius: RADIUS.md, borderWidth: 1, padding: 3, gap: 3 },
  segment: { flex: 1, minHeight: MIN_TOUCH, borderRadius: RADIUS.md - 3, borderWidth: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  button: {
    minHeight: 52,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: SPACE.lg,
    paddingVertical: SPACE.sm,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: SPACE.sm,
  },
  buttonCompact: { minHeight: MIN_TOUCH, paddingHorizontal: SPACE.md },
  iconButton: { minWidth: MIN_TOUCH, minHeight: MIN_TOUCH, alignItems: "center", justifyContent: "center" },
  chip: { minHeight: 44, paddingHorizontal: 14, borderRadius: RADIUS.pill, borderWidth: 1, justifyContent: "center" },
  chipRow: { flexDirection: "row", gap: SPACE.sm, paddingVertical: 4 },
  wrap: { flexWrap: "wrap" },
  card: { borderRadius: RADIUS.lg, borderWidth: 1, padding: SPACE.lg, gap: SPACE.sm },
  screenTitle: { flexDirection: "row", alignItems: "center", minHeight: 56, paddingHorizontal: SPACE.lg, gap: SPACE.sm },
  row: { flexDirection: "row", alignItems: "center", gap: SPACE.md, minHeight: 56, paddingVertical: SPACE.sm },
  rowIcon: { width: 36, height: 36, borderRadius: RADIUS.sm, alignItems: "center", justifyContent: "center" },
  track: { height: 8, borderRadius: 4, overflow: "hidden" },
  fill: { height: 8, borderRadius: 4 },
  empty: { alignItems: "center", gap: SPACE.sm, paddingVertical: SPACE.xl, paddingHorizontal: SPACE.lg },
  emptyIcon: { width: 64, height: 64, borderRadius: 32, alignItems: "center", justifyContent: "center", marginBottom: SPACE.sm },
});
