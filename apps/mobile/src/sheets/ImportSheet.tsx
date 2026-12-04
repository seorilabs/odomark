import React, { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { getLocales } from "expo-localization";
import {
  DISTANCE_UNITS,
  ECONOMY_UNITS,
  VOLUME_UNITS,
  createEmptyGarage,
  detectImportFormat,
  listDrivvoVehicles,
  mergeImport,
  parseDrivvoCsv,
  parseFuelioCsv,
  parseGenericCsv,
  readGenericCsv,
  suggestGenericMapping,
  type DateOrder,
  type DistanceUnit,
  type EconomyUnit,
  type GenericMapping,
  type ImportFormat,
  type ImportPreview,
  type VolumeUnit,
} from "@seorilabs/product-core";
import { TextField } from "../components/Field";
import { useFeedback } from "../components/Feedback";
import { Sheet } from "../components/Sheet";
import { Button, Card, Chip, ChipRow, Divider, SectionLabel } from "../components/ui";
import { pickTextFile } from "../platform/files";
import { useApp } from "../state/AppContext";
import { distanceLabel, economyLabel, regionDefaults, volumeLabel } from "../state/format";
import { newId } from "../state/useGarage";
import { SPACE, TYPE, usePalette } from "../theme/tokens";
import { useSubmitOnce } from "./shared";
import { ChoiceGroup } from "./VehicleSheet";

type Step = "pick" | "vehicle" | "map" | "preview";
type MapField = "date" | "odometer" | "volume" | "totalCost" | "unitPrice" | "full" | "note";
const MAP_FIELDS: MapField[] = ["date", "odometer", "volume", "totalCost", "unitPrice", "full", "note"];
const SKIPPED_SHOWN = 5;

/** Regions that write the month before the day. */
const MONTH_FIRST_REGIONS = new Set(["US", "PH", "PR", "GU", "AS", "VI", "UM", "FM", "MH", "PW"]);

export function ImportSheet() {
  const { state, vehicle, t, save: commit, closeSheet, today } = useApp();
  const p = usePalette();
  const { toast } = useFeedback();
  const [step, setStep] = useState<Step>("pick");
  const [file, setFile] = useState<{ name: string; text: string } | null>(null);
  const [format, setFormat] = useState<ImportFormat>("generic");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [drivvoNames, setDrivvoNames] = useState<string[]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [mapping, setMapping] = useState<GenericMapping | null>(null);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [units, setUnits] = useState<{ distanceUnit: DistanceUnit; volumeUnit: VolumeUnit; economyUnit: EconomyUnit } | null>(null);
  const [target, setTarget] = useState<string>("new");
  const [newName, setNewName] = useState("");
  const region = getLocales()[0]?.regionCode ?? null;
  const defaults = useMemo(() => regionDefaults(region), [region]);
  const [currency, setCurrency] = useState(vehicle?.currency ?? defaults.currency);
  const vehicles = state.vehicles.filter((v) => !v.archived);
  // Use the same duplicate rules for the preview and the saved import.
  const duplicates = useMemo(() => {
    if (!preview || !units) return 0;
    const adjusted: ImportPreview = { ...preview, vehicle: { ...preview.vehicle, ...units } };
    const destination = target === "new"
      ? { kind: "new", name: "", currency: "" } as const
      : { kind: "existing", vehicleId: target } as const;
    const source = target === "new" ? createEmptyGarage() : state;
    return mergeImport(source, adjusted, destination, () => "", today).duplicates;
  }, [preview, units, target, state, today]);

  function showPreview(next: ImportPreview, fileName: string) {
    setPreview(next);
    setUnits({ distanceUnit: next.vehicle.distanceUnit, volumeUnit: next.vehicle.volumeUnit, economyUnit: next.vehicle.economyUnit });
    setNewName(next.vehicle.name ?? fileName.replace(/\.[^.]+$/, "").slice(0, 40));
    // Importing the same file again should land on the vehicle it made last time, where
    // duplicates are skipped, instead of creating a second car with the same records.
    const fileVehicle = next.vehicle.name?.trim().toLocaleLowerCase();
    const sameName = fileVehicle ? vehicles.find((v) => v.name.trim().toLocaleLowerCase() === fileVehicle) : undefined;
    setTarget(sameName?.id ?? "new");
    setStep("preview");
  }

  async function choose() {
    setError(null);
    setBusy(true);
    try {
      const picked = await pickTextFile("csv");
      if (!picked) return;
      if (picked.text.trim() === "") {
        setError(t("import.empty"));
        return;
      }
      setFile(picked);
      const detected = detectImportFormat(picked.text);
      setFormat(detected);
      if (detected === "fuelio") {
        showPreview(parseFuelioCsv(picked.text), picked.name);
      } else if (detected === "drivvo") {
        const names = listDrivvoVehicles(picked.text);
        if (names.length > 1) {
          setDrivvoNames(names);
          setStep("vehicle");
        } else {
          showPreview(parseDrivvoCsv(picked.text), picked.name);
        }
      } else {
        const read = readGenericCsv(picked.text);
        if (read.headers.length < 2) {
          setError(t("import.readFailed"));
          return;
        }
        if (read.rows.length === 0) {
          setError(t("import.noRows"));
          return;
        }
        setHeaders(read.headers);
        // Dates like 03/04/2026 fit both orders; then the person's region decides.
        setMapping(suggestGenericMapping(read.headers, read.rows, MONTH_FIRST_REGIONS.has(region ?? "") ? "mdy" : "dmy"));
        setStep("map");
      }
    } catch (e) {
      console.warn("Odomark import failed", e);
      setError(t("import.readFailed"));
    } finally {
      setBusy(false);
    }
  }

  async function confirmImport() {
    if (!preview || !units) return;
    const adjusted: ImportPreview = { ...preview, vehicle: { ...preview.vehicle, ...units } };
    const result = mergeImport(
      state,
      adjusted,
      target === "new" ? { kind: "new", name: newName.trim() || t("import.newVehicle"), currency: currency.trim().toUpperCase() || "USD" } : { kind: "existing", vehicleId: target },
      newId,
      today,
    );
    if (!(await commit(() => result.state))) return;
    closeSheet();
    const count = result.added.fuel + result.added.services + result.added.expenses;
    toast(result.duplicates > 0 ? t("import.doneWithDuplicates", { count, duplicates: result.duplicates }) : t("import.done", { count }));
  }

  const submitImport = useSubmitOnce(confirmImport);
  const formatName = t(`import.format.${format}`);
  const header = file ? (
    <Text style={[TYPE.label, { color: p.textMuted }]} testID="import-detected">
      {t("import.detected", { format: formatName, name: file.name })}
    </Text>
  ) : null;

  let body: React.ReactNode = null;
  let footer: React.ReactNode = null;

  if (step === "pick") {
    body = (
      <>
        <Text accessibilityRole="header" style={[TYPE.heading, { color: p.text }]}>
          {t("import.pickTitle")}
        </Text>
        <Text style={[TYPE.body, { color: p.textMuted }]}>{t("import.pickBody")}</Text>
        <Card>
          {[t("import.howFuelio"), t("import.howDrivvo"), t("import.howOther")].map((line, i) => (
            <React.Fragment key={line}>
              {i > 0 ? <Divider /> : null}
              <Text style={[TYPE.body, { color: p.text, paddingVertical: SPACE.xs }]}>{line}</Text>
            </React.Fragment>
          ))}
        </Card>
        {error ? (
          <Text accessibilityLiveRegion="polite" style={[TYPE.body, { color: p.overdue }]} testID="import-error">
            {error}
          </Text>
        ) : null}
      </>
    );
    footer = <Button label={busy ? t("import.reading") : t("import.choose")} icon="file" onPress={() => void choose()} disabled={busy} style={styles.flex} testID="import-choose" />;
  } else if (step === "vehicle") {
    body = (
      <>
        {header}
        <Text style={[TYPE.body, { color: p.text }]}>{t("import.pickVehicle")}</Text>
        <ChipRow wrap role="group" label={t("import.pickVehicle")}>
          {drivvoNames.map((name) => (
            <Chip key={name} action label={name} selected={false} onPress={() => file && showPreview(parseDrivvoCsv(file.text, { vehicleName: name }), file.name)} testID={`import-vehicle-${name}`} />
          ))}
        </ChipRow>
      </>
    );
    footer = <Button variant="secondary" label={t("import.chooseAnother")} onPress={() => setStep("pick")} style={styles.flex} />;
  } else if (step === "map" && mapping) {
    const set = (field: MapField, index: number | undefined) => {
      setMapping((m) => {
        if (!m) return m;
        const next = { ...m };
        if (field === "date") next.date = index ?? null;
        else if (index === undefined) delete next[field];
        else next[field] = index;
        if (field === "full") delete next.fullInverted;
        return next;
      });
    };
    const ready = mapping.date !== null && mapping.odometer !== undefined && (mapping.volume !== undefined || (mapping.totalCost !== undefined && mapping.unitPrice !== undefined));
    body = (
      <>
        {header}
        <Text accessibilityRole="header" style={[TYPE.heading, { color: p.text }]}>
          {t("import.mapTitle")}
        </Text>
        <Text style={[TYPE.caption, { color: p.textMuted }]}>{t("import.mapBody")}</Text>
        {MAP_FIELDS.map((field) => {
          const current = field === "date" ? mapping.date ?? undefined : mapping[field];
          return (
            <View key={field} style={{ gap: 4 }}>
              <Text style={[TYPE.label, { color: p.text }]}>{t(`import.col.${field}`)}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hRow}>
                <Chip label={t("common.none")} selected={current === undefined} onPress={() => set(field, undefined)} testID={`map-${field}-none`} />
                {headers.map((h, i) => (
                  <Chip key={`${h}${i}`} label={h.slice(0, 24) || `#${i + 1}`} selected={current === i} onPress={() => set(field, i)} testID={`map-${field}-${i}`} />
                ))}
              </ScrollView>
            </View>
          );
        })}
        <ChoiceGroup<DateOrder>
          label={t("import.dateOrder")}
          options={["ymd", "dmy", "mdy"]}
          value={mapping.dateOrder}
          onChange={(v) => setMapping({ ...mapping, dateOrder: v })}
          labelOf={(v) => t(`import.dateOrder.${v}`)}
          testID="map-date-order"
        />
        <ChoiceGroup<"." | ",">
          label={t("import.decimal")}
          options={[".", ","]}
          value={mapping.decimal}
          onChange={(v) => setMapping({ ...mapping, decimal: v })}
          labelOf={(v) => (v === "." ? t("import.decimal.dot") : t("import.decimal.comma"))}
          testID="map-decimal"
        />
      </>
    );
    footer = (
      <>
        {ready ? null : (
          <Text style={[TYPE.caption, styles.footerNote, { color: p.textMuted }]} testID="import-map-missing">
            {t("import.mapMissing")}
          </Text>
        )}
        <Button variant="secondary" label={t("import.chooseAnother")} onPress={() => setStep("pick")} compact style={styles.footerSecondary} testID="import-map-back" />
        <Button
          label={t("import.preview")}
          disabled={!ready}
          onPress={() => file && showPreview(parseGenericCsv(file.text, mapping), file.name)}
          style={styles.footerPrimary}
          testID="import-map-preview"
        />
      </>
    );
  } else if (step === "preview" && preview && units) {
    const found = preview.fuel.length + preview.services.length + preview.expenses.length;
    const total = found - duplicates;
    const n = preview.notices;
    const notices = [
      n.incomeSkipped > 0 ? t("import.noticeIncome", { count: n.incomeSkipped }) : null,
      n.templatesSkipped > 0 ? t("import.noticeTemplates", { count: n.templatesSkipped }) : null,
      n.unknownFullFlag > 0 ? t("import.noticeFullFlag", { count: n.unknownFullFlag }) : null,
      n.secondaryFuelIgnored > 0 ? t("import.noticeSecondFuel", { count: n.secondaryFuelIgnored }) : null,
    ].filter((x): x is string => x !== null);
    const targetVehicle = vehicles.find((v) => v.id === target);
    const converts = targetVehicle && (targetVehicle.distanceUnit !== units.distanceUnit || targetVehicle.volumeUnit !== units.volumeUnit);
    body = (
      <>
        {header}
        <SectionLabel>{t("import.found")}</SectionLabel>
        <Card testID="import-summary">
          <Text style={[TYPE.body, { color: p.text }]}>{t("import.countFuel", { count: preview.fuel.length })}</Text>
          <Text style={[TYPE.body, { color: p.text }]}>{t("import.countServices", { count: preview.services.length })}</Text>
          <Text style={[TYPE.body, { color: p.text }]}>{t("import.countExpenses", { count: preview.expenses.length })}</Text>
        </Card>
        <SectionLabel>{t("import.target")}</SectionLabel>
        <ChipRow wrap role="radiogroup" label={t("import.target")}>
          <Chip label={t("import.newVehicle")} selected={target === "new"} onPress={() => setTarget("new")} testID="import-target-new" />
          {vehicles.map((v) => (
            <Chip key={v.id} label={v.name} selected={target === v.id} onPress={() => setTarget(v.id)} testID={`import-target-${v.id}`} />
          ))}
        </ChipRow>
        {target === "new" ? (
          <View style={styles.row}>
            <View style={styles.flex}>
              <TextField label={t("vehicle.name")} value={newName} onChangeText={setNewName} maxLength={40} testID="import-name" />
            </View>
            <View style={{ width: 110 }}>
              <TextField label={t("vehicle.currency")} value={currency} onChangeText={(v) => setCurrency(v.toUpperCase())} maxLength={3} autoCapitalize="characters" testID="import-currency" />
            </View>
          </View>
        ) : converts ? (
          <Text style={[TYPE.caption, { color: p.textMuted }]}>{t("import.convertNote")}</Text>
        ) : null}
        {duplicates > 0 ? (
          <Text style={[TYPE.caption, { color: p.textMuted }]} testID="import-duplicates">
            {t("import.duplicatesNote", { count: duplicates })}
          </Text>
        ) : null}
        {preview.skipped.length > 0 ? (
          <Card testID="import-skipped">
            <Text style={[TYPE.body, { color: p.soon, fontWeight: "700" }]}>{t("import.skipped", { count: preview.skipped.length })}</Text>
            {preview.skipped.slice(0, SKIPPED_SHOWN).map((s) => (
              <Text key={`${s.line}${s.reason}`} style={[TYPE.caption, { color: p.textMuted }]}>
                {t(`import.skip.${s.reason}`, { line: s.line })}
              </Text>
            ))}
            {preview.skipped.length > SKIPPED_SHOWN ? (
              <Text style={[TYPE.caption, { color: p.textMuted }]}>{t("import.moreSkipped", { count: preview.skipped.length - SKIPPED_SHOWN })}</Text>
            ) : null}
          </Card>
        ) : null}
        {notices.map((line) => (
          <Text key={line} style={[TYPE.caption, { color: p.textMuted }]}>
            {line}
          </Text>
        ))}

        <SectionLabel>{t("import.units")}</SectionLabel>
        {!preview.vehicle.unitsConfident ? <Text style={[TYPE.caption, { color: p.soon }]}>{t("import.unitsCheck")}</Text> : null}
        <ChoiceGroup label={t("vehicle.distanceUnit")} options={DISTANCE_UNITS} value={units.distanceUnit} onChange={(v) => setUnits({ ...units, distanceUnit: v })} labelOf={(v) => distanceLabel(v, t)} testID="import-distance" />
        <ChoiceGroup label={t("vehicle.volumeUnit")} options={VOLUME_UNITS} value={units.volumeUnit} onChange={(v) => setUnits({ ...units, volumeUnit: v })} labelOf={(v) => volumeLabel(v, t)} testID="import-volume" />
        {target === "new" ? (
          <ChoiceGroup label={t("vehicle.economyUnit")} options={ECONOMY_UNITS} value={units.economyUnit} onChange={(v) => setUnits({ ...units, economyUnit: v })} labelOf={(v) => economyLabel(v, t)} testID="import-economy" />
        ) : null}

        {found === 0 ? <Text style={[TYPE.body, { color: p.overdue }]}>{t("import.nothing")}</Text> : null}
      </>
    );
    footer = (
      <>
        <Button variant="secondary" label={t("import.chooseAnother")} onPress={() => setStep("pick")} compact style={styles.footerSecondary} testID="import-back" />
        <Button label={t("import.confirm", { count: total })} disabled={total === 0} onPress={submitImport} style={styles.footerPrimary} testID="import-confirm" />
      </>
    );
  }

  return (
    <Sheet visible testID="import-sheet" title={t("import.title")} onClose={closeSheet} closeLabel={t("common.close")} footer={footer}>
      {body}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  // Side by side when both fit, stacked full width when text is large.
  footerSecondary: { flexGrow: 1, flexShrink: 1, flexBasis: 120 },
  footerPrimary: { flexGrow: 2, flexShrink: 1, flexBasis: 160 },
  footerNote: { flexBasis: "100%" },
  flex: { flex: 1 },
  row: { flexDirection: "row", gap: SPACE.sm },
  hRow: { gap: SPACE.sm, paddingVertical: 2 },
});
