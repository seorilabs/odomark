import React, { useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import {
  computeSegments,
  deleteEntry,
  nextOdometer,
  parseUserNumber,
  priceUsesGrouping,
  previousOdometer,
  resolveFuelAmounts,
  segmentEconomy,
  upsertFuel,
  validateFillUp,
  type FuelEntry,
  type Vehicle,
} from "@seorilabs/product-core";
import { DateField, TextField, ToggleRow } from "../components/Field";
import { useFeedback } from "../components/Feedback";
import { Sheet } from "../components/Sheet";
import { Button } from "../components/ui";
import { useApp } from "../state/AppContext";
import { distanceLabel, economyLabel, volumeLabel, type Formatter } from "../state/format";
import { newId } from "../state/useGarage";
import { SPACE, TYPE, usePalette } from "../theme/tokens";
import { useDateFieldProps, useDeleteEntry, useDirty, useSubmitOnce } from "./shared";

/** More distance than any tank covers between two fill-ups, in the vehicle's own unit. */
const BIG_JUMP = 5000;

export function numberText(value: number | undefined, fmt: Formatter): string {
  return value === undefined ? "" : String(value).replace(".", fmt.decimalMark);
}

export function FillUpSheet({ entryId, vehicle }: { entryId?: string; vehicle: Vehicle }) {
  const { state, t, fmt, today, save: commit, closeSheet, afterSave } = useApp();
  const p = usePalette();
  const existing = entryId ? state.fuel.find((f) => f.id === entryId) : undefined;
  const [dateIso, setDateIso] = useState(existing?.dateIso ?? today);
  const [odometer, setOdometer] = useState(numberText(existing?.odometer, fmt));
  const [volume, setVolume] = useState(numberText(existing?.volume, fmt));
  const [total, setTotal] = useState(numberText(existing?.totalCost, fmt));
  const [price, setPrice] = useState(existing && existing.totalCost === undefined ? numberText(existing.unitPrice, fmt) : "");
  const [isFull, setIsFull] = useState(existing?.isFull ?? true);
  const [missed, setMissed] = useState(existing?.missedBefore ?? false);
  const [note, setNote] = useState(existing?.note ?? "");
  const [submitted, setSubmitted] = useState(false);
  const dateProps = useDateFieldProps();
  const remove = useDeleteEntry();
  const { confirm } = useFeedback();
  const dirty = useDirty({ dateIso, odometer, volume, total, price, isFull, missed, note });

  const prev = previousOdometer(state, vehicle.id, dateIso, entryId);
  const next = nextOdometer(state, vehicle.id, dateIso, entryId);
  // Grouping marks are read only where large numbers are normal: 45.000 km, but 1.799 per litre.
  const mark = fmt.decimalMark;
  const draft = {
    odometer: parseUserNumber(odometer, mark),
    volume: parseUserNumber(volume, mark, false),
    totalCost: parseUserNumber(total, mark),
    unitPrice: parseUserNumber(price, mark, priceUsesGrouping(vehicle.currency)),
  };
  const errors = validateFillUp(draft, prev, next);
  const amounts = resolveFuelAmounts(draft);
  const valid = Object.keys(errors).length === 0;
  const dist = distanceLabel(vehicle.distanceUnit, t);
  const vol = volumeLabel(vehicle.volumeUnit, t);
  // Far more than one tank can cover: most likely a typo, so it is pointed out before saving.
  const jump = draft.odometer !== undefined && prev !== null && !errors.odometer ? draft.odometer - prev : 0;
  const jumpWarning = jump > BIG_JUMP ? t("fuel.bigJump", { value: `${fmt.number(jump)} ${dist}` }) : null;

  const shownError = (key: keyof typeof errors, typed: string) => {
    const error = errors[key];
    if (!error || (!submitted && typed.trim() === "")) return null;
    if (error === "lower_than_previous") return t("error.lower_than_previous", { value: `${fmt.number(prev ?? 0)} ${dist}` });
    if (error === "higher_than_next") return t("error.higher_than_next", { value: `${fmt.number(next ?? 0)} ${dist}` });
    return t(`error.${error}`);
  };

  // Save turns off as soon as a typed value shows an error, not only after the first tap.
  const errorShown = [
    shownError("odometer", odometer),
    shownError("volume", volume),
    shownError("totalCost", total),
    shownError("unitPrice", price),
  ].some((message) => message !== null);

  const calculated = useMemo(() => {
    if (draft.volume === undefined && amounts.volume !== undefined) return t("fuel.calculated", { value: `${fmt.number(amounts.volume, 2)} ${vol}` });
    if (draft.totalCost === undefined && amounts.totalCost !== undefined) return t("fuel.calculated", { value: fmt.money(amounts.totalCost, vehicle.currency) });
    if (draft.unitPrice === undefined && amounts.unitPrice !== undefined && draft.totalCost !== undefined)
      return t("fuel.calculated", { value: `${fmt.money(amounts.unitPrice, vehicle.currency)} / ${vol}` });
    return null;
  }, [draft.volume, draft.totalCost, draft.unitPrice, amounts.volume, amounts.totalCost, amounts.unitPrice, fmt, t, vol, vehicle.currency]);

  async function save() {
    setSubmitted(true);
    if (!valid || draft.odometer === undefined || amounts.volume === undefined) return;
    await saveValid(draft.odometer, amounts.volume);
  }
  const submit = useSubmitOnce(save);

  async function saveValid(odometerValue: number, volumeValue: number) {
    if (jumpWarning) {
      const sure = await confirm({ title: t("fuel.bigJumpTitle"), body: jumpWarning, confirmLabel: t("common.save"), cancelLabel: t("common.cancel") });
      if (!sure) return;
    }
    const entry: FuelEntry = {
      id: existing?.id ?? newId(),
      vehicleId: vehicle.id,
      dateIso,
      odometer: odometerValue,
      volume: volumeValue,
      isFull,
      missedBefore: missed,
      ...(amounts.totalCost !== undefined ? { totalCost: amounts.totalCost } : {}),
      ...(amounts.unitPrice !== undefined ? { unitPrice: amounts.unitPrice } : {}),
      ...(note.trim() ? { note: note.trim() } : {}),
    };
    const next = upsertFuel(state, entry);
    if (!(await commit(() => next))) return;
    const segment = computeSegments(next.fuel.filter((f) => f.vehicleId === vehicle.id), vehicle).find((s) => s.endEntryId === entry.id);
    if (segment) {
      const value = segmentEconomy(segment, vehicle);
      afterSave(t("fuel.savedEconomy", { value: `${fmt.economy(value)} ${economyLabel(vehicle.economyUnit, t)}` }));
    } else {
      afterSave(t("fuel.saved"));
    }
  }

  return (
    <Sheet
      visible
      testID="fill-up-sheet"
      title={existing ? t("fuel.editTitle") : t("fuel.title")}
      onClose={closeSheet}
      closeLabel={t("common.close")}
      dirty={dirty}
      footer={
        <>
          {existing ? (
            <Button variant="danger" label={t("common.delete")} onPress={() => void remove((s) => deleteEntry(s, "fuel", existing.id))} testID="fill-up-delete" />
          ) : null}
          <Button label={t("common.save")} onPress={submit} disabled={!valid && (submitted || errorShown)} style={styles.flex} testID="fill-up-save" />
        </>
      }
    >
      <Text style={[TYPE.label, { color: p.textMuted }]}>{vehicle.name}</Text>
      <DateField {...dateProps} label={t("fuel.date")} value={dateIso} onChange={setDateIso} testID="fill-up-date" />
      <TextField
        label={t("fuel.odometer")}
        value={odometer}
        onChangeText={setOdometer}
        keyboardType="decimal-pad"
        suffix={dist}
        error={shownError("odometer", odometer)}
        warning={jumpWarning}
        hint={prev !== null ? t("fuel.previous", { value: `${fmt.number(prev)} ${dist}` }) : null}
        testID="fill-up-odometer"
        autoFocus={!existing}
      />
      <Text style={[TYPE.caption, { color: p.textMuted }]}>{t("fuel.amountsHint")}</Text>
      <View style={styles.row}>
        <View style={styles.pair}>
          <TextField label={t("fuel.volume")} value={volume} onChangeText={setVolume} keyboardType="decimal-pad" suffix={vol} error={shownError("volume", volume)} testID="fill-up-volume" />
        </View>
        <View style={styles.pair}>
          <TextField
            label={t("fuel.totalCost")}
            value={total}
            onChangeText={setTotal}
            keyboardType="decimal-pad"
            suffix={vehicle.currency}
            error={shownError("totalCost", total)}
            testID="fill-up-total"
          />
        </View>
      </View>
      <TextField
        label={t("fuel.unitPrice", { unit: vol })}
        value={price}
        onChangeText={setPrice}
        keyboardType="decimal-pad"
        suffix={vehicle.currency}
        error={shownError("unitPrice", price)}
        hint={calculated}
        testID="fill-up-price"
      />
      <ToggleRow label={t("fuel.full")} hint={t("fuel.fullHint")} value={isFull} onValueChange={setIsFull} testID="fill-up-full" />
      <ToggleRow label={t("fuel.missed")} hint={t("fuel.missedHint")} value={missed} onValueChange={setMissed} testID="fill-up-missed" />
      <TextField label={`${t("fuel.note")} (${t("common.optional")})`} value={note} onChangeText={setNote} testID="fill-up-note" maxLength={200} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  row: { flexDirection: "row", flexWrap: "wrap", gap: SPACE.sm },
  // Two fields side by side when each gets about 140 wide, stacked on narrow screens or large text.
  pair: { flexGrow: 1, flexBasis: 140, minWidth: 0 },
});
