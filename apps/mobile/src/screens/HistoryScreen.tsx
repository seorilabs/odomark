import React, { useMemo, useState } from "react";
import { SectionList, StyleSheet, Text, View } from "react-native";
import { listSeparator, timeline, type EntryKind, type TimelineItem, type Vehicle } from "@seorilabs/product-core";
import { Chip, ChipRow, Divider, EmptyState, ListRow, ScreenTitle } from "../components/ui";
import { VehicleSwitcher } from "../components/VehicleSwitcher";
import { BannerSlot } from "../platform/runtime";
import { useApp } from "../state/AppContext";
import { distanceLabel, serviceTypeLabel, volumeLabel, type Formatter, type Translate } from "../state/format";
import { SPACE, TYPE, usePalette } from "../theme/tokens";

type Filter = "all" | EntryKind;

/** A no-break space keeps "54,560" and "km" on the same line when the row wraps. */
function withUnit(value: string, unit: string): string {
  // Units such as "US gal" keep their own space unbroken too.
  unit = unit.replace(/ /g, "\u00a0");
  return `${value}\u00a0${unit}`;
}

function describe(item: TimelineItem, vehicle: Vehicle, t: Translate, fmt: Formatter): { title: string; subtitle: string; value?: string } {
  const dist = distanceLabel(vehicle.distanceUnit, t);
  const date = fmt.date(item.entry.dateIso);
  if (item.kind === "fuel") {
    const e = item.entry;
    const flags = [!e.isFull ? t("history.partial") : null, e.missedBefore ? t("history.missed") : null].filter(Boolean).join(" · ");
    return {
      title: flags ? `${t("history.fillUp")} · ${flags}` : t("history.fillUp"),
      subtitle: `${date} · ${withUnit(fmt.number(e.odometer), dist)} · ${withUnit(fmt.number(e.volume, 2), volumeLabel(vehicle.volumeUnit, t))}`,
      ...(e.totalCost !== undefined ? { value: fmt.money(e.totalCost, vehicle.currency) } : {}),
    };
  }
  if (item.kind === "service") {
    const e = item.entry;
    const work = e.serviceTypeIds.filter((id) => id !== "other").map((id) => serviceTypeLabel(id, t));
    const title = work.length > 0 ? work.join(listSeparator(fmt.locale)) : (e.title ?? serviceTypeLabel("other", t));
    return {
      title,
      subtitle: [date, e.odometer !== undefined ? withUnit(fmt.number(e.odometer), dist) : null, e.shop ?? null].filter(Boolean).join(" · "),
      ...(e.cost !== undefined ? { value: fmt.money(e.cost, vehicle.currency) } : {}),
    };
  }
  const e = item.entry;
  return { title: t(`expenseCategory.${e.category}`), subtitle: [date, e.note ?? null].filter(Boolean).join(" · "), value: fmt.money(e.amount, vehicle.currency) };
}

export function HistoryScreen() {
  const { state, vehicle, t, fmt, openSheet, platform } = useApp();
  const p = usePalette();
  const [filter, setFilter] = useState<Filter>("all");

  const sections = useMemo(() => {
    if (!vehicle) return [];
    const items = timeline(state, vehicle.id, filter === "all" ? undefined : filter);
    const byMonth: { title: string; data: TimelineItem[] }[] = [];
    for (const item of items) {
      const month = item.entry.dateIso.slice(0, 7);
      const last = byMonth[byMonth.length - 1];
      if (last && last.title === month) last.data.push(item);
      else byMonth.push({ title: month, data: [item] });
    }
    return byMonth;
  }, [state, vehicle, filter]);

  const filters: { key: Filter; label: string }[] = [
    { key: "all", label: t("history.all") },
    { key: "fuel", label: t("history.fuel") },
    { key: "service", label: t("history.service") },
    { key: "expense", label: t("history.expense") },
  ];

  return (
    <View style={styles.flex} testID="history-screen">
      <ScreenTitle title={t("history.title")} />
      <VehicleSwitcher showAdd={false} />
      <View style={styles.filters}>
        <ChipRow wrap role="radiogroup" label={t("history.title")}>
          {filters.map((f) => (
            <Chip key={f.key} label={f.label} selected={filter === f.key} onPress={() => setFilter(f.key)} testID={`history-filter-${f.key}`} />
          ))}
        </ChipRow>
      </View>
      {vehicle ? (
        <SectionList
          style={styles.flex}
          sections={sections}
          keyExtractor={(item) => `${item.kind}:${item.entry.id}`}
          initialNumToRender={20}
          windowSize={7}
          stickySectionHeadersEnabled
          renderSectionHeader={({ section }) => (
            <View style={[styles.sectionHeader, { backgroundColor: p.bg }]}>
              <Text accessibilityRole="header" style={[TYPE.overline, { color: p.textMuted }]}>
                {fmt.monthTitle(section.title)}
              </Text>
            </View>
          )}
          ItemSeparatorComponent={() => (
            <View style={styles.separator}>
              <Divider />
            </View>
          )}
          renderItem={({ item }) => {
            const d = describe(item, vehicle, t, fmt);
            return (
              <View style={styles.item}>
                <ListRow
                  testID={`history-item-${item.kind}-${item.entry.id}`}
                  icon={item.kind === "fuel" ? "fuel" : item.kind === "service" ? "wrench" : "receipt"}
                  tone={item.kind === "fuel" ? p.fuel : item.kind === "service" ? p.service : p.other}
                  title={d.title}
                  subtitle={d.subtitle}
                  value={d.value}
                  onPress={() => openSheet({ kind: item.kind, entryId: item.entry.id })}
                />
              </View>
            );
          }}
          ListEmptyComponent={<EmptyState icon="history" title={t("history.empty")} body={t("history.emptyBody")} />}
          contentContainerStyle={styles.listContent}
        />
      ) : (
        <EmptyState icon="history" title={t("history.empty")} body={t("history.emptyBody")} />
      )}
      <BannerSlot canRequestAds={platform.consent.canRequestAds} backgroundColor={p.bg} dividerColor={p.line} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  filters: { paddingHorizontal: SPACE.lg, paddingBottom: SPACE.xs },
  sectionHeader: { paddingHorizontal: SPACE.lg, paddingTop: SPACE.md, paddingBottom: SPACE.xs },
  item: { paddingHorizontal: SPACE.lg },
  separator: { paddingLeft: SPACE.lg + 48, paddingRight: SPACE.lg },
  listContent: { paddingBottom: SPACE.xl },
});
