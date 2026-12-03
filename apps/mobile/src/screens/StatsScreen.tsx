import React, { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { addMonths, computeSegments, costPerDistance, monthlyCosts, segmentEconomy } from "@seorilabs/product-core";
import { LineChart, StackedBars } from "../components/charts/Charts";
import { Card, EmptyState, ScreenTitle, Segmented } from "../components/ui";
import { VehicleSwitcher } from "../components/VehicleSwitcher";
import { BannerSlot } from "../platform/runtime";
import { useApp } from "../state/AppContext";
import { distanceLabel, economyLabel } from "../state/format";
import { SPACE, TABULAR, TYPE, usePalette } from "../theme/tokens";

type Period = 6 | 12 | 0;

export function StatsScreen() {
  const { state, vehicle, t, fmt, today, platform } = useApp();
  const p = usePalette();
  const [period, setPeriod] = useState<Period>(12);

  const data = useMemo(() => {
    if (!vehicle) return null;
    const fromIso = period === 0 ? undefined : addMonths(today, -period);
    const range = { ...(fromIso ? { fromIso } : {}), toIso: today };
    const segments = computeSegments(
      state.fuel.filter((f) => f.vehicleId === vehicle.id),
      vehicle,
    ).filter((s) => !fromIso || s.endDateIso >= fromIso);
    // Across years, the first and last labels and the first point of each new year carry the year.
    const years = new Set(segments.map((s) => s.endDateIso.slice(0, 4))).size > 1;
    const points = segments.map((s, i) => {
      const newYear = i === 0 || i === segments.length - 1 || s.endDateIso.slice(0, 4) !== segments[i - 1]!.endDateIso.slice(0, 4);
      return { label: years && newYear ? fmt.shortDateYear(s.endDateIso) : fmt.shortDate(s.endDateIso), value: segmentEconomy(s, vehicle), dateIso: s.endDateIso };
    });
    const total = segments.reduce((acc, s) => ({ distanceKm: acc.distanceKm + s.distanceKm, liters: acc.liters + s.liters }), { distanceKm: 0, liters: 0 });
    const months = monthlyCosts(state, vehicle.id, range);
    return {
      points,
      average: segments.length > 0 ? segmentEconomy(total, vehicle) : null,
      months,
      perDistance: costPerDistance(state, vehicle.id, range),
      spent: months.reduce((sum, m) => sum + m.fuel + m.service + m.other, 0),
    };
  }, [state, vehicle, period, today, fmt]);

  const periods: { key: Period; label: string }[] = [
    { key: 6, label: t("stats.period6") },
    { key: 12, label: t("stats.period12") },
    { key: 0, label: t("stats.periodAll") },
  ];

  if (!vehicle || !data) {
    return (
      <View style={styles.flex} testID="stats-screen">
        <ScreenTitle title={t("stats.title")} />
        <EmptyState icon="stats" title={t("stats.economyEmpty")} body={t("stats.economyEmptyBody")} />
      </View>
    );
  }

  const econUnit = economyLabel(vehicle.economyUnit, t);
  const distUnit = distanceLabel(vehicle.distanceUnit, t);
  const fmtEcon = (v: number) => `${fmt.economy(v)} ${econUnit}`;
  const money = (v: number) => fmt.money(v, vehicle.currency);
  const maxMonth = data.months.reduce<{ month: string; total: number } | null>((best, m) => {
    const total = m.fuel + m.service + m.other;
    return !best || total > best.total ? { month: m.month, total } : best;
  }, null);
  const hasCosts = data.spent > 0;
  const spansYears = new Set(data.months.map((m) => m.month.slice(0, 4))).size > 1;

  return (
    <View style={styles.flex} testID="stats-screen">
      <ScrollView contentContainerStyle={styles.scroll}>
        <ScreenTitle title={t("stats.title")} />
        <VehicleSwitcher showAdd={false} />
        <View style={styles.body}>
          <Segmented options={periods} value={period} onChange={setPeriod} testID="stats-period" label={t("stats.title")} />

          <Card testID="stats-economy">
            <Text accessibilityRole="header" style={[TYPE.heading, { color: p.text }]}>
              {t("stats.economy")}
            </Text>
            {data.points.length >= 1 ? (
              <>
                {data.average !== null ? (
                  <View>
                    <Text style={[TYPE.caption, { color: p.textMuted }]}>{t("stats.average")}</Text>
                    <Text style={[TYPE.title, TABULAR, { color: p.text }]}>{fmtEcon(data.average)}</Text>
                  </View>
                ) : null}
                <LineChart
                  testID="economy-chart"
                  points={data.points}
                  color={p.fuel}
                  formatValue={fmtEcon}
                  average={data.average}
                  averageLabel={t("stats.average")}
                  summary={
                    data.points.length === 1
                      ? t("stats.economySummarySingle", { date: fmt.date(data.points[0]!.dateIso), value: fmtEcon(data.points[0]!.value) })
                      : t("stats.economySummary", {
                          count: data.points.length,
                          first: fmt.date(data.points[0]!.dateIso),
                          last: fmt.date(data.points[data.points.length - 1]!.dateIso),
                          average: data.average !== null ? fmtEcon(data.average) : "",
                        })
                  }
                />
              </>
            ) : (
              <EmptyState icon="fuel" title={t("stats.economyEmpty")} body={t("stats.economyEmptyBody")} />
            )}
          </Card>

          <Card testID="stats-costs">
            <Text accessibilityRole="header" style={[TYPE.heading, { color: p.text }]}>
              {t("stats.costs")}
            </Text>
            {hasCosts ? (
              <StackedBars
                testID="cost-chart"
                bars={data.months.map((m, i) => ({ label: spansYears && (i === 0 || m.month.endsWith("-01")) ? fmt.monthShortYear(m.month) : fmt.monthShort(m.month), values: { fuel: m.fuel, service: m.service, other: m.other } }))}
                series={[
                  { key: "fuel", label: t("stats.fuel"), color: p.fuel },
                  { key: "service", label: t("stats.service"), color: p.service },
                  { key: "other", label: t("stats.other"), color: p.other },
                ]}
                formatValue={money}
                summary={t("stats.costSummary", {
                  count: data.months.length,
                  total: money(data.spent),
                  month: maxMonth ? fmt.monthTitle(maxMonth.month) : "",
                  max: maxMonth ? money(maxMonth.total) : "",
                })}
              />
            ) : (
              <EmptyState icon="receipt" title={t("stats.costsEmpty")} body={t("stats.costsEmptyBody")} />
            )}
          </Card>

          <View style={styles.tiles}>
            <Card style={styles.tile} testID="stats-total">
              <Text style={[TYPE.overline, { color: p.textMuted }]}>{t("stats.total")}</Text>
              <Text style={[TYPE.title, TABULAR, { color: p.text }]}>{money(data.spent)}</Text>
            </Card>
            <Card style={styles.tile} testID="stats-per-distance">
              <Text style={[TYPE.overline, { color: p.textMuted }]}>{t("stats.perDistance", { unit: distUnit })}</Text>
              {data.perDistance ? (
                <>
                  <Text style={[TYPE.title, TABULAR, { color: p.text }]}>{fmt.money(data.perDistance.perDistance, vehicle.currency)}</Text>
                  <Text style={[TYPE.caption, TABULAR, { color: p.textMuted }]}>
                    {t("stats.distance")} {fmt.number(data.perDistance.distance)} {distUnit}
                  </Text>
                </>
              ) : (
                <Text style={[TYPE.caption, { color: p.textMuted }]}>{t("stats.perDistanceEmpty")}</Text>
              )}
            </Card>
          </View>
        </View>
      </ScrollView>
      <BannerSlot canRequestAds={platform.consent.canRequestAds} backgroundColor={p.bg} dividerColor={p.line} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { paddingBottom: SPACE.xl },
  body: { paddingHorizontal: SPACE.lg, gap: SPACE.md },
  tiles: { flexDirection: "row", flexWrap: "wrap", gap: SPACE.sm },
  tile: { flexGrow: 1, flexBasis: 150 },
});
