import React, { useMemo, useState } from "react";
import { Modal, Platform, Pressable, StyleSheet, Text, TextInput, View, type KeyboardTypeOptions } from "react-native";
import { addMonths, isIsoDate } from "@seorilabs/product-core";
import { MIN_TOUCH, RADIUS, SPACE, TABULAR, TYPE, usePalette } from "../theme/tokens";
import { spaceToPress, webOnly } from "./a11y";
import { Icon } from "./Icon";
import { Button, IconButton } from "./ui";

export function TextField({
  label,
  value,
  onChangeText,
  error,
  warning,
  hint,
  suffix,
  keyboardType,
  placeholder,
  testID,
  autoFocus,
  maxLength,
  multiline,
  autoCapitalize,
}: {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  error?: string | null;
  /** Shown in place of the hint when the value is allowed but unusual. */
  warning?: string | null;
  hint?: string | null;
  suffix?: string;
  keyboardType?: KeyboardTypeOptions;
  placeholder?: string;
  testID?: string;
  autoFocus?: boolean;
  maxLength?: number;
  multiline?: boolean;
  autoCapitalize?: "none" | "sentences" | "words" | "characters";
}) {
  const p = usePalette();
  const [focused, setFocused] = useState(false);
  const border = error ? p.overdue : focused ? p.brand : p.control;
  const messageId = testID ? `${testID}-message` : undefined;
  const message = error ?? warning ?? hint ?? null;
  return (
    <View style={styles.field}>
      <Text style={[TYPE.label, { color: p.text }]} nativeID={testID ? `${testID}-label` : undefined}>
        {label}
      </Text>
      <View style={[styles.inputWrap, { borderColor: border, backgroundColor: p.surface }]}>
        <TextInput
          testID={testID}
          accessibilityLabel={label}
          accessibilityHint={message ?? undefined}
          {...webOnly({ "aria-invalid": error ? true : undefined, "aria-describedby": message ? messageId : undefined })}
          value={value}
          onChangeText={onChangeText}
          keyboardType={keyboardType}
          placeholder={placeholder}
          placeholderTextColor={p.textMuted}
          onFocus={(event) => {
            setFocused(true);
            // On the web the browser scrolls only far enough to show the input, which can leave
            // its message under the sheet footer. Centre it instead. Native sheets avoid the keyboard.
            if (Platform.OS === "web") (event.target as unknown as { scrollIntoView?: (o: object) => void }).scrollIntoView?.({ block: "center" });
          }}
          onBlur={() => setFocused(false)}
          autoFocus={autoFocus}
          maxLength={maxLength}
          multiline={multiline}
          autoCapitalize={autoCapitalize}
          style={[styles.input, TABULAR, { color: p.text }, multiline ? styles.multiline : null]}
        />
        {suffix ? <Text style={[TYPE.label, { color: p.textMuted }]}>{suffix}</Text> : null}
      </View>
      {error ? (
        <Text nativeID={messageId} accessibilityLiveRegion="polite" style={[TYPE.caption, { color: p.overdue }]}>
          {error}
        </Text>
      ) : warning ? (
        <Text nativeID={messageId} accessibilityLiveRegion="polite" style={[TYPE.caption, { color: p.soon, fontWeight: "600" }]} testID={testID ? `${testID}-warning` : undefined}>
          {warning}
        </Text>
      ) : hint ? (
        <Text nativeID={messageId} style={[TYPE.caption, { color: p.textMuted }]}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

export function ToggleRow({ label, hint, value, onValueChange, testID }: { label: string; hint?: string; value: boolean; onValueChange: (v: boolean) => void; testID?: string }) {
  const p = usePalette();
  const toggle = () => onValueChange(!value);
  // One focus stop with one name and state: the whole row is the switch, the drawn switch is decoration.
  return (
    <Pressable
      testID={testID}
      accessibilityRole="switch"
      aria-checked={value}
      accessibilityLabel={label}
      accessibilityHint={hint}
      onPress={toggle}
      {...spaceToPress(toggle)}
      style={styles.toggle}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[TYPE.body, { color: p.text, fontWeight: "600" }]}>{label}</Text>
        {hint ? <Text style={[TYPE.caption, { color: p.textMuted }]}>{hint}</Text> : null}
      </View>
      <View
        aria-hidden
        importantForAccessibility="no-hide-descendants"
        style={[styles.switchTrack, value ? { backgroundColor: p.brand, borderColor: p.brand } : { backgroundColor: p.surfaceAlt, borderColor: p.control }]}
      >
        <View style={[styles.switchThumb, value ? { backgroundColor: p.onBrand, alignSelf: "flex-end" } : { backgroundColor: p.control, alignSelf: "flex-start" }]} />
      </View>
    </Pressable>
  );
}

const WEEK_START: Record<string, number> = { en: 0, ja: 0, ko: 0, "zh-Hans": 1, "zh-Hant": 0, "pt-BR": 0, id: 0, vi: 1 };

/** Date button that opens a month calendar. No native picker dependency. */
export function DateField({
  label,
  value,
  onChange,
  format,
  weekdayLabels,
  monthTitle,
  locale,
  maxIso,
  labels,
  testID,
}: {
  label: string;
  value: string;
  onChange: (iso: string) => void;
  format: (iso: string) => string;
  weekdayLabels: string[];
  monthTitle: (yyyyMm: string) => string;
  locale: string;
  maxIso?: string;
  labels: { previousMonth: string; nextMonth: string; close: string; today: string };
  testID?: string;
}) {
  const p = usePalette();
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(value.slice(0, 7));
  const weekStart = WEEK_START[locale] ?? 1;
  const cells = useMemo(() => {
    const first = new Date(`${month}-01T00:00:00Z`);
    const offset = (first.getUTCDay() - weekStart + 7) % 7;
    const days = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
    const list: (string | null)[] = Array.from({ length: offset }, () => null);
    for (let d = 1; d <= days; d += 1) list.push(`${month}-${String(d).padStart(2, "0")}`);
    while (list.length % 7 !== 0) list.push(null);
    return list;
  }, [month, weekStart]);
  const weekdays = [...weekdayLabels.slice(weekStart), ...weekdayLabels.slice(0, weekStart)];
  const today = maxIso;

  return (
    <View style={styles.field}>
      <Text style={[TYPE.label, { color: p.text }]}>{label}</Text>
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${format(value)}`}
        onPress={() => {
          setMonth(value.slice(0, 7));
          setOpen(true);
        }}
        style={[styles.inputWrap, { borderColor: p.control, backgroundColor: p.surface }]}
      >
        <Text style={[TYPE.body, TABULAR, { color: p.text, flex: 1 }]}>{format(value)}</Text>
        <Icon name="chevronRight" size={18} color={p.textMuted} />
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={[styles.calBackdrop, { backgroundColor: p.scrim }]}>
          <View style={StyleSheet.absoluteFill} importantForAccessibility="no" aria-hidden onStartShouldSetResponder={() => true} onResponderRelease={() => setOpen(false)} />
          <View style={[styles.calendar, { backgroundColor: p.surface }]} accessibilityViewIsModal>
            <View style={styles.calHeader}>
              <IconButton icon="chevronLeft" label={labels.previousMonth} onPress={() => setMonth(addMonths(`${month}-01`, -1).slice(0, 7))} testID="calendar-prev" />
              <Text accessibilityRole="header" style={[TYPE.heading, { color: p.text, flex: 1, textAlign: "center" }]}>
                {monthTitle(month)}
              </Text>
              <IconButton icon="chevronRight" label={labels.nextMonth} onPress={() => setMonth(addMonths(`${month}-01`, 1).slice(0, 7))} testID="calendar-next" />
            </View>
            <View style={styles.grid}>
              {weekdays.map((w, i) => (
                <Text key={`w${i}`} style={[TYPE.caption, styles.cell, { color: p.textMuted, textAlign: "center", fontWeight: "700" }]}>
                  {w}
                </Text>
              ))}
              {cells.map((iso, i) => {
                if (!iso) return <View key={`e${i}`} style={styles.cell} />;
                const selected = iso === value;
                const disabled = today !== undefined && iso > today;
                return (
                  <Pressable
                    key={iso}
                    testID={`calendar-day-${iso}`}
                    accessibilityRole="button"
                    accessibilityLabel={format(iso)}
                    accessibilityState={{ selected, disabled }}
                    {...webOnly({ "aria-pressed": selected })}
                    disabled={disabled}
                    onPress={() => {
                      onChange(iso);
                      setOpen(false);
                    }}
                    style={[styles.cell, styles.day, selected ? { backgroundColor: p.brand } : null, iso === today && !selected ? { borderColor: p.brand, borderWidth: 1 } : null]}
                  >
                    <Text style={[TYPE.body, TABULAR, { color: selected ? p.onBrand : disabled ? p.line : p.text }]}>{Number(iso.slice(8))}</Text>
                  </Pressable>
                );
              })}
            </View>
            <View style={styles.calFooter}>
              {today && isIsoDate(today) ? (
                <Button
                  compact
                  variant="ghost"
                  label={labels.today}
                  onPress={() => {
                    onChange(today);
                    setOpen(false);
                  }}
                />
              ) : null}
              <Button compact variant="secondary" label={labels.close} onPress={() => setOpen(false)} />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  inputWrap: { flexDirection: "row", alignItems: "center", minHeight: 52, borderWidth: 1.5, borderRadius: RADIUS.md, paddingHorizontal: SPACE.md, gap: SPACE.sm },
  input: { flex: 1, minWidth: 0, fontSize: 17, minHeight: 48, paddingVertical: SPACE.sm },
  multiline: { minHeight: 72, textAlignVertical: "top" },
  toggle: { flexDirection: "row", alignItems: "center", gap: SPACE.md, minHeight: MIN_TOUCH + 8 },
  switchTrack: { width: 48, height: 28, borderRadius: 14, borderWidth: 2, padding: 2, justifyContent: "center" },
  switchThumb: { width: 20, height: 20, borderRadius: 10 },
  calBackdrop: { flex: 1, justifyContent: "center", padding: SPACE.sm },
  calendar: { borderRadius: RADIUS.lg, paddingVertical: SPACE.md, paddingHorizontal: SPACE.xs, maxWidth: 400, width: "100%", alignSelf: "center" },
  calHeader: { flexDirection: "row", alignItems: "center" },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  cell: { width: `${100 / 7}%`, minHeight: 44, alignItems: "center", justifyContent: "center", paddingVertical: 6 },
  day: { borderRadius: RADIUS.pill },
  calFooter: { flexDirection: "row", justifyContent: "flex-end", gap: SPACE.sm, marginTop: SPACE.sm },
});
