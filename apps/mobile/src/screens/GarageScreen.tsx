import React, { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import {
  computeSegments,
  estimateOdometer,
  evaluateVehicleReminders,
  higherIsBetter,
  segmentEconomy,
  type ReminderEvaluation,
  type Vehicle,
} from "@seorilabs/product-core";
import { Icon } from "../components/Icon";
import { Button, Card, IconButton, ProgressBar, SectionLabel } from "../components/ui";
import { VehicleSwitcher } from "../components/VehicleSwitcher";
import { useApp } from "../state/AppContext";
import { distanceLabel, economyLabel, serviceTypeLabel, vehicleSubtitle, type Formatter, type Translate } from "../state/format";
import { RADIUS, SPACE, TABULAR, TYPE, usePalette, type Palette } from "../theme/tokens";

const VISIBLE_REMINDERS = 3;

export function statusColor(status: ReminderEvaluation["status"], p: Palette): string {
  return status === "overdue" ? p.overdue : status === "soon" ? p.soon : status === "ok" ? p.ok : p.textMuted;
}

/** Headline and detail lines for a reminder, primary limit first. */
export function describeReminder(e: ReminderEvaluation, vehicle: Vehicle, t: Translate, fmt: Formatter): { headline: string; detail: string[] } {
  const unit = distanceLabel(vehicle.distanceUnit, t);
  if (e.status === "never_done") {
    // The status pill already says "Not logged yet", so the card leads with what to do.
    return { headline: t("reminder.neverDone", { service: serviceTypeLabel(e.rule.serviceTypeId, t) }), detail: [] };
  }
  const distanceText =
    e.remainingDistance === undefined
      ? null
      : e.remainingDistance > 0
        ? t("reminder.left", { value: `${fmt.number(e.remainingDistance)} ${unit}` })
        : t("reminder.over", { value: `${fmt.number(Math.abs(e.remainingDistance))} ${unit}` });
  const daysText =
    e.remainingDays === undefined
      ? null
      : e.remainingDays > 0
        ? t("reminder.daysLeft", { count: e.remainingDays })
        : e.remainingDays === 0
          ? t("reminder.dueToday")
          : t("reminder.daysOver", { count: Math.abs(e.remainingDays) });
  // An estimated date says nothing once the distance has already run out.
  const dateText =
    e.nextDueIso === undefined
      ? null
      : e.primary === "date"
        ? t("reminder.dueOn", { date: fmt.date(e.nextDueIso) })
        : e.status === "overdue"
          ? null
          : t("reminder.around", { date: fmt.date(e.nextDueIso) });
  const distanceFirst = e.primary !== "date" && distanceText !== null;
  const headline = (distanceFirst ? distanceText : (daysText ?? distanceText)) ?? t(`status.${e.status}`);
  const other = distanceFirst ? daysText : daysText ? distanceText : null;
  const detail = [other, dateText].filter((x): x is string => !!x);
  if (distanceText && daysText) detail.push(t("reminder.whicheverFirst"));
  return { headline, detail };
}

function economyDecimals(value: number): number {
  return value >= 100 ? 0 : 1;
}

export function GarageScreen() {
  const { state, vehicle, t, fmt, today, openSheet } = useApp();
  const p = usePalette();
  const [expanded, setExpanded] = useState(false);

  const data = useMemo(() => {
    if (!vehicle) return null;
    const fuel = state.fuel.filter((f) => f.vehicleId === vehicle.id);
    const services = state.services.filter((s) => s.vehicleId === vehicle.id);
    const segments = computeSegments(fuel, vehicle);
    const last = segments[segments.length - 1];
    const prev = segments[segments.length - 2];
    const lastValue = last ? segmentEconomy(last, vehicle) : null;
    const prevValue = prev ? segmentEconomy(prev, vehicle) : null;
    const total = segments.reduce((acc, s) => ({ distanceKm: acc.distanceKm + s.distanceKm, liters: acc.liters + s.liters }), { distanceKm: 0, liters: 0 });
    const average = segments.length > 0 ? segmentEconomy(total, vehicle) : null;
    return {
      reminders: evaluateVehicleReminders(state, vehicle.id, today),
      odometer: estimateOdometer(fuel, services, today),
      hasRecords: fuel.length + services.length > 0,
      lastValue,
      prevValue,
      average,
    };
  }, [state, vehicle, today]);

  if (!vehicle || !data) return <Welcome />;

  const economyUnit = economyLabel(vehicle.economyUnit, t);
  const distUnit = distanceLabel(vehicle.distanceUnit, t);
  const shown = expanded ? data.reminders : data.reminders.slice(0, VISIBLE_REMINDERS);
  const hidden = data.reminders.length - shown.length;

  let comparison: string | null = null;
  if (data.lastValue !== null && data.prevValue !== null) {
    const delta = data.lastValue - data.prevValue;
    const rounded = Number(Math.abs(delta).toFixed(economyDecimals(data.lastValue)));
    const value = `${fmt.economy(rounded)} ${economyUnit}`;
    if (rounded === 0) comparison = t("garage.same");
    else comparison = (delta > 0) === higherIsBetter(vehicle.economyUnit) ? t("garage.better", { delta: value }) : t("garage.worse", { delta: value });
  }

  return (
    <View style={styles.flex}>
      <ScrollView contentContainerStyle={styles.scroll} testID="garage-screen">
        <VehicleSwitcher />
        <View style={styles.vehicleHeader}>
          <View style={{ flex: 1 }}>
            <Text accessibilityRole="header" style={[TYPE.display, { color: p.text }]} numberOfLines={2}>
              {vehicle.name}
            </Text>
            {vehicleSubtitle(vehicle) ? <Text style={[TYPE.body, { color: p.textMuted }]}>{vehicleSubtitle(vehicle)}</Text> : null}
          </View>
          <IconButton icon="edit" label={t("garage.editVehicle", { name: vehicle.name })} onPress={() => openSheet({ kind: "vehicle", vehicleId: vehicle.id })} testID="vehicle-edit" />
        </View>

        <View style={styles.section}>
          <SectionLabel>{t("garage.nextUp")}</SectionLabel>
          <View style={{ gap: SPACE.sm }}>
            {shown.map((e) => (
              <ReminderCard key={e.rule.id} evaluation={e} vehicle={vehicle} />
            ))}
            {hidden > 0 ? (
              <Button variant="ghost" compact label={t("garage.moreReminders", { count: hidden })} onPress={() => setExpanded(true)} testID="reminders-more" />
            ) : null}
            {data.reminders.length < VISIBLE_REMINDERS ? (
              <Card testID="reminder-not-set">
                <View style={styles.cardTop}>
                  <Text style={[TYPE.heading, { color: p.text, flex: 1 }]}>{t("garage.addReminderHint")}</Text>
                  <StatusPill label={t("garage.notSet")} color={p.textMuted} />
                </View>
                <Text style={[TYPE.caption, { color: p.textMuted }]}>{t("garage.notSetBody")}</Text>
                <Button compact variant="secondary" icon="bell" label={t("garage.setReminder")} onPress={() => openSheet({ kind: "reminder" })} testID="reminder-add" />
              </Card>
            ) : null}
          </View>
        </View>

        <View style={styles.section}>
          {!data.hasRecords ? (
            <Card testID="first-fill-up">
              <Text style={[TYPE.heading, { color: p.text }]}>{t("garage.firstFillUp")}</Text>
              <Text style={[TYPE.caption, { color: p.textMuted }]}>{t("garage.firstFillUpBody")}</Text>
            </Card>
          ) : (
            <View style={styles.tiles}>
              <Card style={styles.tile} testID="economy-card">
                <Text style={[TYPE.overline, { color: p.textMuted }]}>{t("garage.recentEconomy")}</Text>
                {data.lastValue !== null ? (
                  <>
                    <Text style={[TYPE.title, TABULAR, { color: p.text }]}>
                      {fmt.economy(data.lastValue)} <Text style={[TYPE.label, { color: p.textMuted }]}>{economyUnit}</Text>
                    </Text>
                    {comparison ? <Text style={[TYPE.caption, { color: p.textMuted }]}>{comparison}</Text> : null}
                    {data.average !== null ? (
                      <Text style={[TYPE.caption, TABULAR, { color: p.textMuted }]}>
                        {t("garage.average", { value: `${fmt.economy(data.average)} ${economyUnit}` })}
                      </Text>
                    ) : null}
                  </>
                ) : (
                  <Text style={[TYPE.caption, { color: p.textMuted }]}>{t("garage.economyNeedsTwo")}</Text>
                )}
              </Card>
              <Card style={styles.tile} testID="odometer-card">
                <Text style={[TYPE.overline, { color: p.textMuted }]}>{t("garage.estimatedOdometer")}</Text>
                {data.odometer.current !== null ? (
                  <Text style={[TYPE.title, TABULAR, { color: p.text }]}>
                    {fmt.number(data.odometer.current)} <Text style={[TYPE.label, { color: p.textMuted }]}>{distUnit}</Text>
                  </Text>
                ) : null}
                {data.odometer.latest ? (
                  <Text style={[TYPE.caption, TABULAR, { color: p.textMuted }]}>
                    {t("garage.lastReading", { value: `${fmt.number(data.odometer.latest.odometer)} ${distUnit}`, date: fmt.date(data.odometer.latest.dateIso) })}
                  </Text>
                ) : null}
                {data.odometer.ratePerDay !== null ? (
                  <Text style={[TYPE.caption, TABULAR, { color: p.textMuted }]}>
                    {t("garage.dailyAverage", { value: `${fmt.number(data.odometer.ratePerDay, data.odometer.ratePerDay < 10 ? 1 : 0)} ${distUnit}` })}
                  </Text>
                ) : null}
              </Card>
            </View>
          )}
        </View>
      </ScrollView>

      <View style={[styles.actions, { backgroundColor: p.bg, borderTopColor: p.line }]}>
        <Button label={t("garage.logFillUp")} icon="fuel" onPress={() => openSheet({ kind: "fuel" })} style={{ flex: 1 }} testID="log-fill-up" />
        <Button label={t("garage.addRecord")} iconOnly variant="secondary" icon="plus" onPress={() => openSheet({ kind: "add" })} style={styles.plus} testID="add-record" />
      </View>
    </View>
  );
}

function StatusPill({ label, color }: { label: string; color: string }) {
  return (
    <View style={[styles.pill, { borderColor: color }]}>
      <Text style={[TYPE.label, { color, fontSize: 12 }]}>{label}</Text>
    </View>
  );
}

function ReminderCard({ evaluation, vehicle }: { evaluation: ReminderEvaluation; vehicle: Vehicle }) {
  const { t, fmt, openSheet } = useApp();
  const p = usePalette();
  const color = statusColor(evaluation.status, p);
  const service = serviceTypeLabel(evaluation.rule.serviceTypeId, t);
  const { headline, detail } = describeReminder(evaluation, vehicle, t, fmt);
  const status = t(`status.${evaluation.status}`);
  return (
    <Card testID={`reminder-card-${evaluation.rule.serviceTypeId}`}>
      <View style={styles.cardTop}>
        <Text style={[TYPE.heading, { color: p.text, flex: 1 }]} numberOfLines={2}>
          {service}
        </Text>
        <StatusPill label={status} color={color} />
      </View>
      {evaluation.status !== "never_done" ? <ProgressBar value={evaluation.progress} color={color} label={`${service}, ${status}, ${headline}`} /> : null}
      <Text style={[TYPE.body, TABULAR, { color: evaluation.status === "overdue" ? p.overdue : p.text, fontWeight: "700" }]}>{headline}</Text>
      {detail.map((line) => (
        <Text key={line} style={[TYPE.caption, TABULAR, { color: p.textMuted }]}>
          {line}
        </Text>
      ))}
      {evaluation.lastDone ? <Text style={[TYPE.caption, { color: p.textMuted }]}>{t("reminder.lastDone", { date: fmt.date(evaluation.lastDone.dateIso) })}</Text> : null}
      <View style={styles.cardActions}>
        <Button compact variant="secondary" icon="wrench" label={t("garage.logService")} onPress={() => openSheet({ kind: "service", serviceTypeId: evaluation.rule.serviceTypeId })} style={{ flex: 1 }} testID={`reminder-log-${evaluation.rule.serviceTypeId}`} />
        <Button compact variant="ghost" label={t("common.edit")} onPress={() => openSheet({ kind: "reminder", ruleId: evaluation.rule.id })} testID={`reminder-edit-${evaluation.rule.serviceTypeId}`} />
      </View>
    </Card>
  );
}

function Welcome() {
  const { t, openSheet } = useApp();
  const p = usePalette();
  return (
    <ScrollView contentContainerStyle={[styles.scroll, styles.welcome]} testID="welcome-screen">
      <View style={[styles.welcomeIcon, { backgroundColor: p.brandSoft }]}>
        <Icon name="car" size={44} color={p.brand} />
      </View>
      <Text accessibilityRole="header" style={[TYPE.display, { color: p.text, textAlign: "center" }]}>
        {t("welcome.title")}
      </Text>
      <Text style={[TYPE.body, { color: p.textMuted, textAlign: "center" }]}>{t("welcome.body")}</Text>
      <View style={{ alignSelf: "stretch", gap: SPACE.sm, marginTop: SPACE.lg }}>
        <Button label={t("welcome.addCar")} icon="plus" onPress={() => openSheet({ kind: "vehicle" })} testID="welcome-add-car" />
        <Button label={t("welcome.import")} variant="secondary" icon="import" onPress={() => openSheet({ kind: "import" })} testID="welcome-import" />
      </View>
      <Text style={[TYPE.caption, { color: p.textMuted, textAlign: "center", marginTop: SPACE.md }]}>{t("welcome.offline")}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { paddingTop: SPACE.sm, paddingBottom: SPACE.xl },
  vehicleHeader: { flexDirection: "row", alignItems: "center", paddingHorizontal: SPACE.lg, paddingTop: SPACE.md, gap: SPACE.sm },
  section: { paddingHorizontal: SPACE.lg },
  cardTop: { flexDirection: "row", alignItems: "center", gap: SPACE.sm },
  cardActions: { flexDirection: "row", gap: SPACE.sm, marginTop: SPACE.xs },
  pill: { borderWidth: 1.5, borderRadius: RADIUS.pill, paddingHorizontal: 10, paddingVertical: 3 },
  tiles: { flexDirection: "row", flexWrap: "wrap", gap: SPACE.sm, marginTop: SPACE.lg },
  tile: { flexGrow: 1, flexBasis: 150 },
  actions: { flexDirection: "row", gap: SPACE.sm, paddingHorizontal: SPACE.lg, paddingVertical: SPACE.sm, borderTopWidth: StyleSheet.hairlineWidth },
  plus: { width: 56, paddingHorizontal: 0 },
  welcome: { alignItems: "center", paddingHorizontal: SPACE.xl, paddingTop: SPACE.xxl, gap: SPACE.sm },
  welcomeIcon: { width: 88, height: 88, borderRadius: 44, alignItems: "center", justifyContent: "center", marginBottom: SPACE.md },
});
