import React, { useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { getLocales } from "expo-localization";
import {
  addVehicle,
  deleteVehicle,
  DISTANCE_UNITS,
  ECONOMY_UNITS,
  FUEL_TYPES,
  updateVehicle,
  VOLUME_UNITS,
  type DistanceUnit,
  type EconomyUnit,
  type FuelType,
  type VolumeUnit,
} from "@seorilabs/product-core";
import { TextField } from "../components/Field";
import { useFeedback } from "../components/Feedback";
import { Sheet } from "../components/Sheet";
import { Button, Chip, ChipRow } from "../components/ui";
import { useApp } from "../state/AppContext";
import { COMMON_CURRENCIES, distanceLabel, economyLabel, regionDefaults, volumeLabel } from "../state/format";
import { newId } from "../state/useGarage";
import { SPACE, TYPE, usePalette } from "../theme/tokens";
import { useDirty, useSubmitOnce } from "./shared";

export function ChoiceGroup<T extends string>({ label, options, value, onChange, labelOf, disabled, testID }: {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (v: T) => void;
  labelOf: (v: T) => string;
  disabled?: boolean;
  testID: string;
}) {
  const p = usePalette();
  return (
    <View style={{ gap: 6, opacity: disabled ? 0.55 : 1 }} pointerEvents={disabled ? "none" : "auto"}>
      <Text style={[TYPE.label, { color: p.text }]}>{label}</Text>
      <ChipRow wrap role="radiogroup" label={label}>
        {options.map((o) => (
          <Chip key={o} label={labelOf(o)} selected={value === o} disabled={disabled} onPress={() => onChange(o)} testID={`${testID}-${o.replace("/", "_")}`} />
        ))}
      </ChipRow>
    </View>
  );
}

export function VehicleSheet({ vehicleId }: { vehicleId?: string }) {
  const { state, t, today, save: commit, closeSheet, setTab } = useApp();
  const p = usePalette();
  const { toast, confirm } = useFeedback();
  const existing = vehicleId ? state.vehicles.find((v) => v.id === vehicleId) : undefined;
  const defaults = useMemo(() => regionDefaults(getLocales()[0]?.regionCode ?? null), []);
  const hasRecords = !!existing && (state.fuel.some((f) => f.vehicleId === existing.id) || state.services.some((s) => s.vehicleId === existing.id && s.odometer !== undefined));

  const [name, setName] = useState(existing?.name ?? "");
  const [make, setMake] = useState(existing?.make ?? "");
  const [model, setModel] = useState(existing?.model ?? "");
  const [year, setYear] = useState(existing?.year ? String(existing.year) : "");
  const [fuelType, setFuelType] = useState<FuelType>(existing?.fuelType ?? "gasoline");
  const [distanceUnit, setDistanceUnit] = useState<DistanceUnit>(existing?.distanceUnit ?? defaults.distanceUnit);
  const [volumeUnit, setVolumeUnit] = useState<VolumeUnit>(existing?.volumeUnit ?? defaults.volumeUnit);
  const [economyUnit, setEconomyUnit] = useState<EconomyUnit>(existing?.economyUnit ?? defaults.economyUnit);
  const [currency, setCurrency] = useState(existing?.currency ?? defaults.currency);
  // Amounts are stored as plain numbers, so a new currency only relabels them. Say so when it matters.
  const relabelsAmounts =
    !!existing &&
    currency.trim().toUpperCase() !== existing.currency &&
    (state.fuel.some((f) => f.vehicleId === existing.id && f.totalCost !== undefined) ||
      state.services.some((s) => s.vehicleId === existing.id && s.cost !== undefined) ||
      state.expenses.some((e) => e.vehicleId === existing.id));
  const [submitted, setSubmitted] = useState(false);
  const dirty = useDirty({ name, make, model, year, fuelType, distanceUnit, volumeUnit, economyUnit, currency });

  const yearNumber = year.trim() === "" ? undefined : Number(year);
  const errors = {
    name: name.trim() === "" ? t("error.name") : null,
    year: yearNumber !== undefined && (!Number.isInteger(yearNumber) || yearNumber < 1900 || yearNumber > 2100) ? t("error.year") : null,
    currency: /^[A-Z]{3}$/.test(currency.trim().toUpperCase()) ? null : t("error.currency"),
  };
  const valid = !errors.name && !errors.year && !errors.currency;
  const shown = {
    name: submitted ? errors.name : null,
    year: errors.year && (submitted || year.length === 4) ? errors.year : null,
    currency: submitted ? errors.currency : null,
  };
  const errorShown = !!(shown.name || shown.year || shown.currency);

  async function save() {
    setSubmitted(true);
    if (!valid) return;
    const draft = {
      name: name.trim(),
      fuelType,
      distanceUnit,
      volumeUnit,
      economyUnit,
      currency: currency.trim().toUpperCase(),
      ...(make.trim() ? { make: make.trim() } : {}),
      ...(model.trim() ? { model: model.trim() } : {}),
      ...(yearNumber !== undefined ? { year: yearNumber } : {}),
    };
    let saved: boolean;
    if (existing) {
      const { make: _m, model: _mo, year: _y, ...base } = existing;
      saved = await commit((s) => updateVehicle(s, { ...base, ...draft }));
    } else {
      saved = await commit((s) => addVehicle(s, draft, newId, today));
    }
    if (!saved) return;
    closeSheet();
    toast(t("vehicle.saved"));
  }

  async function remove() {
    if (!existing) return;
    const mine = (r: { vehicleId: string }) => r.vehicleId === existing.id;
    const count = state.fuel.filter(mine).length + state.services.filter(mine).length + state.expenses.filter(mine).length + state.reminders.filter(mine).length;
    const ok = await confirm({
      title: t("vehicle.deleteTitle", { name: existing.name }),
      body: t("vehicle.deleteBody", { count }),
      confirmLabel: t("common.delete"),
      cancelLabel: t("common.cancel"),
      destructive: true,
    });
    if (!ok) return;
    closeSheet();
    if (!(await commit((s) => deleteVehicle(s, existing.id)))) return;
    // With no vehicle left, Settings has nothing to show: go back to the first-run screen.
    if (!state.vehicles.some((v) => v.id !== existing.id && !v.archived)) setTab("garage");
    toast(t("vehicle.deleted"));
  }

  const submit = useSubmitOnce(save);
  const currencies = COMMON_CURRENCIES.includes(currency) ? COMMON_CURRENCIES : [currency, ...COMMON_CURRENCIES];

  return (
    <Sheet
      visible
      testID="vehicle-sheet"
      title={existing ? t("vehicle.editTitle") : t("vehicle.title")}
      onClose={closeSheet}
      closeLabel={t("common.close")}
      dirty={dirty}
      footer={
        <>
          {existing ? <Button variant="danger" label={t("common.delete")} onPress={() => void remove()} testID="vehicle-delete" /> : null}
          <Button label={t("common.save")} onPress={submit} disabled={errorShown} style={styles.flex} testID="vehicle-save" />
        </>
      }
    >
      <TextField
        label={t("vehicle.name")}
        value={name}
        onChangeText={setName}
        placeholder={t("vehicle.namePlaceholder")}
        error={shown.name}
        maxLength={40}
        autoCapitalize="words"
        testID="vehicle-name"
        autoFocus={!existing}
      />
      <View style={styles.row}>
        <View style={styles.pair}>
          <TextField label={`${t("vehicle.make")} (${t("common.optional")})`} value={make} onChangeText={setMake} maxLength={40} autoCapitalize="words" testID="vehicle-make" />
        </View>
        <View style={styles.pair}>
          <TextField label={`${t("vehicle.model")} (${t("common.optional")})`} value={model} onChangeText={setModel} maxLength={40} autoCapitalize="words" testID="vehicle-model" />
        </View>
      </View>
      <TextField
        label={`${t("vehicle.year")} (${t("common.optional")})`}
        value={year}
        onChangeText={setYear}
        keyboardType="number-pad"
        maxLength={4}
        error={shown.year}
        testID="vehicle-year"
      />
      <ChoiceGroup label={t("vehicle.fuelType")} options={FUEL_TYPES} value={fuelType} onChange={setFuelType} labelOf={(v) => t(`fuelType.${v}`)} testID="vehicle-fuel" />
      <ChoiceGroup
        label={t("vehicle.distanceUnit")}
        options={DISTANCE_UNITS}
        value={distanceUnit}
        onChange={setDistanceUnit}
        labelOf={(v) => distanceLabel(v, t)}
        disabled={hasRecords}
        testID="vehicle-distance"
      />
      <ChoiceGroup
        label={t("vehicle.volumeUnit")}
        options={VOLUME_UNITS}
        value={volumeUnit}
        onChange={setVolumeUnit}
        labelOf={(v) => volumeLabel(v, t)}
        disabled={hasRecords}
        testID="vehicle-volume"
      />
      {hasRecords ? <Text style={[TYPE.caption, { color: p.textMuted }]}>{t("vehicle.unitsLocked")}</Text> : null}
      <ChoiceGroup label={t("vehicle.economyUnit")} options={ECONOMY_UNITS} value={economyUnit} onChange={setEconomyUnit} labelOf={(v) => economyLabel(v, t)} testID="vehicle-economy" />
      <View style={{ gap: 6 }}>
        <Text style={[TYPE.label, { color: p.text }]}>{t("vehicle.currency")}</Text>
        <ChipRow wrap role="radiogroup" label={t("vehicle.currency")}>
          {currencies.slice(0, 8).map((c) => (
            <Chip key={c} label={c} selected={currency === c} onPress={() => setCurrency(c)} testID={`vehicle-currency-${c}`} />
          ))}
        </ChipRow>
        <TextField
          label={t("vehicle.currency")}
          value={currency}
          onChangeText={(v) => setCurrency(v.toUpperCase())}
          maxLength={3}
          autoCapitalize="characters"
          hint={relabelsAmounts ? t("vehicle.currencyNotConverted") : t("vehicle.currencyHint")}
          error={shown.currency}
          testID="vehicle-currency"
        />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: "row", flexWrap: "wrap", gap: SPACE.sm },
  pair: { flexGrow: 1, flexBasis: 140, minWidth: 0 },
});
