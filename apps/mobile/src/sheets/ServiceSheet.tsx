import React, { useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import {
  deleteEntry,
  nextOdometer,
  parseUserNumber,
  previousOdometer,
  SERVICE_TYPE_IDS,
  upsertService,
  validateOptionalNumber,
  type ServiceEntry,
  type Vehicle,
} from "@seorilabs/product-core";
import { DateField, TextField } from "../components/Field";
import { useFeedback } from "../components/Feedback";
import { Sheet } from "../components/Sheet";
import { Button, Chip, ChipRow } from "../components/ui";
import { useApp } from "../state/AppContext";
import { distanceLabel, serviceTypeLabel } from "../state/format";
import { newId } from "../state/useGarage";
import { SPACE, TYPE, usePalette } from "../theme/tokens";
import { numberText } from "./FillUpSheet";
import { useDateFieldProps, useDeleteEntry, useDirty } from "./shared";

/** Service types already offered a reminder in this session, so the prompt shows once. */
const promptedThisSession = new Set<string>();

export function ServiceSheet({ entryId, presetTypeId, vehicle }: { entryId?: string; presetTypeId?: string; vehicle: Vehicle }) {
  const { state, t, fmt, today, save: commit, closeSheet, afterSave, openSheet } = useApp();
  const p = usePalette();
  const { confirm, toast } = useFeedback();
  const existing = entryId ? state.services.find((s) => s.id === entryId) : undefined;
  const [dateIso, setDateIso] = useState(existing?.dateIso ?? today);
  const [odometer, setOdometer] = useState(numberText(existing?.odometer, fmt));
  const [types, setTypes] = useState<string[]>(existing?.serviceTypeIds ?? (presetTypeId ? [presetTypeId] : []));
  const [title, setTitle] = useState(existing?.title ?? "");
  const [cost, setCost] = useState(numberText(existing?.cost, fmt));
  const [shop, setShop] = useState(existing?.shop ?? "");
  const [note, setNote] = useState(existing?.note ?? "");
  const [submitted, setSubmitted] = useState(false);
  const saving = useRef(false);
  const dateProps = useDateFieldProps();
  const remove = useDeleteEntry();
  const dirty = useDirty({ dateIso, odometer, types, title, cost, shop, note });

  const dist = distanceLabel(vehicle.distanceUnit, t);
  const odo = parseUserNumber(odometer, fmt.decimalMark);
  const amount = parseUserNumber(cost, fmt.decimalMark);
  const prev = previousOdometer(state, vehicle.id, dateIso, entryId);
  const next = nextOdometer(state, vehicle.id, dateIso, entryId);
  let odoError = validateOptionalNumber(odo);
  if (!odoError && odo !== undefined && prev !== null && odo < prev) odoError = "lower_than_previous";
  if (!odoError && odo !== undefined && next !== null && odo > next) odoError = "higher_than_next";
  const costError = validateOptionalNumber(amount);
  const typeError = types.length === 0;
  const valid = !odoError && !costError && !typeError;

  const toggle = (id: string) => setTypes((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));

  async function save() {
    setSubmitted(true);
    if (!valid || saving.current) return;
    saving.current = true;
    const entry: ServiceEntry = {
      id: existing?.id ?? newId(),
      vehicleId: vehicle.id,
      dateIso,
      serviceTypeIds: types,
      ...(odo !== undefined ? { odometer: odo } : {}),
      ...(amount !== undefined ? { cost: amount } : {}),
      ...(title.trim() ? { title: title.trim() } : {}),
      ...(shop.trim() ? { shop: shop.trim() } : {}),
      ...(note.trim() ? { note: note.trim() } : {}),
    };
    const saved = await commit((s) => upsertService(s, entry));
    if (!saved) {
      saving.current = false;
      return;
    }

    const withoutRule = types.find(
      (id) => id !== "other" && !promptedThisSession.has(id) && !state.reminders.some((r) => r.vehicleId === vehicle.id && r.serviceTypeId === id),
    );
    if (!existing && withoutRule) {
      promptedThisSession.add(withoutRule);
      closeSheet();
      const yes = await confirm({
        title: t("service.remindTitle"),
        body: t("service.remindBody", { service: serviceTypeLabel(withoutRule, t) }),
        confirmLabel: t("service.remindAction"),
        cancelLabel: t("service.notNow"),
      });
      if (yes) {
        toast(t("service.saved"));
        openSheet({ kind: "reminder", serviceTypeId: withoutRule });
        return;
      }
    }
    afterSave(t("service.saved"));
  }

  const costMessage = costError && (submitted || cost.trim() !== "") ? t(`error.${costError}`) : null;
  const odoMessage =
    odoError && (submitted || odometer.trim() !== "")
      ? odoError === "lower_than_previous"
        ? t("error.lower_than_previous", { value: `${fmt.number(prev ?? 0)} ${dist}` })
        : odoError === "higher_than_next"
          ? t("error.higher_than_next", { value: `${fmt.number(next ?? 0)} ${dist}` })
          : t(`error.${odoError}`)
      : null;

  return (
    <Sheet
      visible
      testID="service-sheet"
      title={existing ? t("service.editTitle") : t("service.title")}
      onClose={closeSheet}
      closeLabel={t("common.close")}
      dirty={dirty}
      footer={
        <>
          {existing ? (
            <Button variant="danger" label={t("common.delete")} onPress={() => void remove((s) => deleteEntry(s, "service", existing.id))} testID="service-delete" />
          ) : null}
          <Button label={t("common.save")} onPress={() => void save()} disabled={!valid && (submitted || odoMessage !== null || costMessage !== null)} style={styles.flex} testID="service-save" />
        </>
      }
    >
      <Text style={[TYPE.label, { color: p.textMuted }]}>{vehicle.name}</Text>
      <DateField {...dateProps} label={t("fuel.date")} value={dateIso} onChange={setDateIso} testID="service-date" />
      <TextField
        label={`${t("fuel.odometer")} (${t("common.optional")})`}
        value={odometer}
        onChangeText={setOdometer}
        keyboardType="decimal-pad"
        suffix={dist}
        error={odoMessage}
        hint={prev !== null ? t("fuel.previous", { value: `${fmt.number(prev)} ${dist}` }) : null}
        testID="service-odometer"
      />
      <View style={{ gap: 6 }}>
        <Text style={[TYPE.label, { color: p.text }]}>{t("service.work")}</Text>
        <ChipRow wrap role="group" label={t("service.work")}>
          {SERVICE_TYPE_IDS.map((id) => (
            <Chip key={id} multi label={serviceTypeLabel(id, t)} selected={types.includes(id)} onPress={() => toggle(id)} testID={`service-type-${id}`} />
          ))}
        </ChipRow>
        {submitted && typeError ? (
          <Text accessibilityLiveRegion="polite" style={[TYPE.caption, { color: p.overdue }]}>
            {t("error.pickWork")}
          </Text>
        ) : null}
      </View>
      <TextField label={`${t("service.description")} (${t("common.optional")})`} value={title} onChangeText={setTitle} maxLength={120} testID="service-title" />
      <View style={styles.row}>
        <View style={styles.pair}>
          <TextField
            label={`${t("service.cost")} (${t("common.optional")})`}
            value={cost}
            onChangeText={setCost}
            keyboardType="decimal-pad"
            suffix={vehicle.currency}
            error={costMessage}
            testID="service-cost"
          />
        </View>
        <View style={styles.pair}>
          <TextField label={`${t("service.shop")} (${t("common.optional")})`} value={shop} onChangeText={setShop} maxLength={80} testID="service-shop" />
        </View>
      </View>
      <TextField label={`${t("fuel.note")} (${t("common.optional")})`} value={note} onChangeText={setNote} maxLength={300} multiline testID="service-note" />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: "row", gap: SPACE.sm, flexWrap: "wrap" },
  pair: { flexGrow: 1, flexBasis: 140, minWidth: 0 },
});
