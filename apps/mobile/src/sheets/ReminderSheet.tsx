import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import {
  deleteEntry,
  estimateOdometer,
  evaluateReminder,
  parseUserNumber,
  SERVICE_TYPE_IDS,
  upsertReminder,
  type ReminderRule,
  type Vehicle,
} from "@seorilabs/product-core";
import { TextField, ToggleRow } from "../components/Field";
import { useFeedback } from "../components/Feedback";
import { Sheet } from "../components/Sheet";
import { Button, Card, Chip, ChipRow } from "../components/ui";
import { getNotificationPermission } from "../platform/notifications";
import { useApp } from "../state/AppContext";
import { distanceLabel, serviceTypeLabel } from "../state/format";
import { newId } from "../state/useGarage";
import { SPACE, TABULAR, TYPE, usePalette } from "../theme/tokens";
import { numberText } from "./FillUpSheet";
import { useDeleteEntry, useDirty, useSubmitOnce } from "./shared";

/** Intervals are whole kilometres, miles or months; 0,4 months is refused rather than rounded to 0. */
function positiveWhole(text: string, decimalMark: "." | ",", grouping: boolean): { value?: number; error?: string } {
  const n = parseUserNumber(text, decimalMark, grouping);
  if (n === undefined) return {};
  if (!Number.isFinite(n)) return { error: "invalid" };
  if (n <= 0) return { error: "not_positive" };
  if (!Number.isInteger(n)) return { error: "whole" };
  return { value: n };
}

export function ReminderSheet({ ruleId, presetTypeId, vehicle }: { ruleId?: string; presetTypeId?: string; vehicle: Vehicle }) {
  const { state, t, fmt, today, save: commit, closeSheet, ensureNotificationPermission } = useApp();
  const p = usePalette();
  const { toast } = useFeedback();
  const remove = useDeleteEntry();
  const vehicleRules = state.reminders.filter((r) => r.vehicleId === vehicle.id);
  const initial = ruleId ? vehicleRules.find((r) => r.id === ruleId) : presetTypeId ? vehicleRules.find((r) => r.serviceTypeId === presetTypeId) : undefined;

  const [editing, setEditing] = useState<ReminderRule | undefined>(initial);
  const [typeId, setTypeId] = useState(initial?.serviceTypeId ?? presetTypeId ?? "engine_oil");
  const [distance, setDistance] = useState(numberText(initial?.everyDistance, fmt));
  const [months, setMonths] = useState(numberText(initial?.everyMonths, fmt));
  const [notify, setNotify] = useState(initial?.notify ?? true);
  const [denied, setDenied] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const dirty = useDirty({ typeId, distance, months, notify });

  /** Picking an item that already has a rule edits that rule instead of adding a duplicate. */
  function pickType(id: string) {
    setTypeId(id);
    const rule = vehicleRules.find((r) => r.serviceTypeId === id);
    setEditing(rule);
    setDistance(numberText(rule?.everyDistance, fmt));
    setMonths(numberText(rule?.everyMonths, fmt));
    setNotify(rule?.notify ?? true);
  }

  const d = positiveWhole(distance, fmt.decimalMark, true);
  const m = positiveWhole(months, fmt.decimalMark, false);
  const missing = d.value === undefined && m.value === undefined && !d.error && !m.error;
  const valid = !d.error && !m.error && !missing;
  const dist = distanceLabel(vehicle.distanceUnit, t);

  const draft: ReminderRule = {
    id: editing?.id ?? "draft",
    vehicleId: vehicle.id,
    serviceTypeId: typeId,
    enabled: true,
    notify,
    ...(d.value !== undefined ? { everyDistance: d.value } : {}),
    ...(m.value !== undefined ? { everyMonths: m.value } : {}),
  };
  let preview: string | null = null;
  if (valid) {
    const services = state.services.filter((s) => s.vehicleId === vehicle.id);
    const odo = estimateOdometer(
      state.fuel.filter((f) => f.vehicleId === vehicle.id),
      services,
      today,
    );
    const e = evaluateReminder(draft, services, odo, today);
    const distanceText = e.dueOdometer !== undefined ? `${fmt.number(e.dueOdometer)} ${dist}` : null;
    const dateText = e.dueDateIso !== undefined ? fmt.date(e.dueDateIso) : null;
    if (e.status === "never_done" || (!distanceText && !dateText)) preview = t("reminderSheet.nextNever", { service: serviceTypeLabel(typeId, t) });
    else if (distanceText && dateText) preview = t("reminderSheet.nextBoth", { distance: distanceText, date: dateText });
    else if (distanceText) preview = t("reminderSheet.nextDistance", { distance: distanceText });
    else preview = t("reminderSheet.nextDate", { date: dateText ?? "" });
  }

  // Show the "notifications are off" note as soon as the sheet opens, without prompting.
  useEffect(() => {
    let active = true;
    void getNotificationPermission().then((status) => {
      if (active && status === "denied") setDenied(true);
    });
    return () => {
      active = false;
    };
  }, []);

  async function onNotifyChange(value: boolean) {
    setNotify(value);
    if (value) setDenied((await ensureNotificationPermission()) === "denied");
  }

  async function save() {
    setSubmitted(true);
    if (!valid) return;
    const permission = notify ? await ensureNotificationPermission() : undefined;
    if (!(await commit((s) => upsertReminder(s, { ...draft, id: editing?.id ?? newId() })))) return;
    closeSheet();
    // The sheet closes on save, so a refused permission has to be said in the toast.
    toast(permission === "denied" ? t("reminderSheet.notifyDenied") : t("reminderSheet.saved"));
  }

  const submit = useSubmitOnce(save);
  const intervalError = submitted && missing ? t("error.interval") : null;

  return (
    <Sheet
      visible
      testID="reminder-sheet"
      title={editing ? t("reminderSheet.editTitle") : t("reminderSheet.title")}
      onClose={closeSheet}
      closeLabel={t("common.close")}
      dirty={dirty}
      footer={
        <>
          {editing ? (
            <Button variant="danger" label={t("common.delete")} onPress={() => void remove((s) => deleteEntry(s, "reminder", editing.id))} testID="reminder-delete" />
          ) : null}
          <Button label={t("common.save")} onPress={submit} disabled={!!d.error || !!m.error || (submitted && !valid)} style={styles.flex} testID="reminder-save" />
        </>
      }
    >
      <Text style={[TYPE.label, { color: p.textMuted }]}>{vehicle.name}</Text>
      <View style={{ gap: 6 }}>
        <Text style={[TYPE.label, { color: p.text }]}>{t("reminderSheet.item")}</Text>
        <ChipRow wrap role="radiogroup" label={t("reminderSheet.item")}>
          {SERVICE_TYPE_IDS.filter((id) => id !== "other").map((id) => (
            <Chip key={id} label={serviceTypeLabel(id, t)} selected={typeId === id} onPress={() => pickType(id)} testID={`reminder-type-${id}`} />
          ))}
        </ChipRow>
      </View>
      <Text style={[TYPE.caption, { color: p.textMuted }]}>{t("reminderSheet.intervalHint")}</Text>
      <View style={styles.row}>
        <View style={styles.pair}>
          <TextField
            label={t("reminderSheet.everyDistance")}
            value={distance}
            onChangeText={setDistance}
            keyboardType="number-pad"
            suffix={dist}
            error={d.error ? t(`error.${d.error}`) : intervalError}
            testID="reminder-distance"
          />
        </View>
        <View style={styles.pair}>
          <TextField
            label={t("reminderSheet.everyMonths")}
            value={months}
            onChangeText={setMonths}
            keyboardType="number-pad"
            suffix={t("reminderSheet.months")}
            error={m.error ? t(`error.${m.error}`) : null}
            testID="reminder-months"
          />
        </View>
      </View>
      {preview ? (
        <Card style={{ backgroundColor: p.brandSoft, borderColor: p.brandSoft }} testID="reminder-preview">
          <Text style={[TYPE.body, TABULAR, { color: p.text, fontWeight: "600" }]}>{preview}</Text>
        </Card>
      ) : null}
      <ToggleRow label={t("reminderSheet.notify")} hint={t("reminderSheet.notifyHint")} value={notify} onValueChange={(v) => void onNotifyChange(v)} testID="reminder-notify" />
      {denied && notify ? (
        <Text accessibilityLiveRegion="polite" style={[TYPE.caption, { color: p.soon }]} testID="reminder-notify-denied">
          {t("reminderSheet.notifyDenied")}
        </Text>
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: "row", flexWrap: "wrap", gap: SPACE.sm },
  pair: { flexGrow: 1, flexBasis: 140, minWidth: 0 },
});
