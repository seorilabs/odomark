import React, { useCallback, useEffect, useMemo, useState } from "react";
import { BackHandler, Platform, ScrollView, StyleSheet, Text, useColorScheme, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { APP_SLUG, parseGarageBackup, planReminderNotifications } from "@seorilabs/product-core";
import { FeedbackProvider, useFeedback } from "./components/Feedback";
import { Icon } from "./components/Icon";
import { TabBar } from "./components/TabBar";
import { Button } from "./components/ui";
import { createTranslator, detectDeviceLocale } from "./i18n";
import { pickTextFile } from "./platform/files";
import { getNotificationPermission, requestNotificationPermission, syncReminderNotifications } from "./platform/notifications";
import { usePlatformBootstrap } from "./platform/runtime";
import { GarageScreen } from "./screens/GarageScreen";
import { HistoryScreen } from "./screens/HistoryScreen";
import { SettingsScreen } from "./screens/SettingsScreen";
import { StatsScreen } from "./screens/StatsScreen";
import { AddSheet } from "./sheets/AddSheet";
import { ExpenseSheet } from "./sheets/ExpenseSheet";
import { FillUpSheet } from "./sheets/FillUpSheet";
import { ImportSheet } from "./sheets/ImportSheet";
import { ReminderSheet } from "./sheets/ReminderSheet";
import { ServiceSheet } from "./sheets/ServiceSheet";
import { VehicleSheet } from "./sheets/VehicleSheet";
import { AppContext, useApp, type AppApi, type SheetRequest, type TabKey } from "./state/AppContext";
import { createFormatter, serviceTypeLabel } from "./state/format";
import { todayIso, useGarage } from "./state/useGarage";
import { DARK, LIGHT, SPACE, ThemeContext, TYPE, usePalette } from "./theme/tokens";

/** Pause between the save toast and the ad guard's interstitial decision. */
const INTERSTITIAL_DELAY_MS = 700;

export function App() {
  const scheme = useColorScheme();
  const palette = scheme === "dark" ? DARK : LIGHT;
  return (
    <SafeAreaProvider>
      <ThemeContext.Provider value={palette}>
        <FeedbackProvider>
          <Root />
        </FeedbackProvider>
      </ThemeContext.Provider>
    </SafeAreaProvider>
  );
}

function Root() {
  const p = usePalette();
  const locale = useMemo(() => detectDeviceLocale(), []);
  const t = useMemo(() => createTranslator(locale), [locale]);
  const fmt = useMemo(() => createFormatter(locale), [locale]);
  const garage = useGarage();
  const platform = usePlatformBootstrap({ appSlug: APP_SLUG, onHydrate: garage.hydrate });
  const { toast } = useFeedback();
  const [tab, setTab] = useState<TabKey>("garage");
  const [sheet, setSheet] = useState<SheetRequest | null>(null);
  const today = todayIso();
  const { state } = garage;

  const vehicle = useMemo(
    () => state.vehicles.find((v) => v.id === state.settings.selectedVehicleId && !v.archived) ?? state.vehicles.find((v) => !v.archived) ?? null,
    [state.vehicles, state.settings.selectedVehicleId],
  );

  const closeSheet = useCallback(() => setSheet(null), []);
  const afterSave = useCallback(
    (message: string) => {
      setSheet(null);
      toast(message);
      setTimeout(() => void platform.recordCoreTaskCompleted("interstitial_after_save"), INTERSTITIAL_DELAY_MS);
    },
    [platform, toast],
  );
  const ensureNotificationPermission = useCallback(async () => {
    const current = await getNotificationPermission();
    return current === "granted" ? current : requestNotificationPermission(t("notification.channel"));
  }, [t]);

  // Every change to records or rules re-plans the local notifications for all vehicles.
  useEffect(() => {
    if (garage.status !== "ready") return undefined;
    const handle = setTimeout(() => {
      const plan = planReminderNotifications(state, today);
      void syncReminderNotifications(plan, {
        channelName: t("notification.channel"),
        title: (item) =>
          t("notification.title", { service: serviceTypeLabel(item.serviceTypeId, t), vehicle: state.vehicles.find((v) => v.id === item.vehicleId)?.name ?? "" }),
        body: () => t("notification.body"),
      }).catch((error: unknown) => console.warn("Odomark: scheduling reminders failed", error));
    }, 600);
    return () => clearTimeout(handle);
  }, [state, garage.status, today, t]);

  useEffect(() => {
    if (Platform.OS === "web") return undefined;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (sheet === null && tab !== "garage") {
        setTab("garage");
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [sheet, tab]);

  const api: AppApi = useMemo(
    () => ({ t, fmt, locale, today, garage, state, vehicle, platform, openSheet: setSheet, closeSheet, afterSave, setTab, ensureNotificationPermission }),
    [t, fmt, locale, today, garage, state, vehicle, platform, closeSheet, afterSave, ensureNotificationPermission],
  );

  if (!platform.ready) return <View style={{ flex: 1, backgroundColor: p.bg }} />;

  return (
    <AppContext.Provider value={api}>
      <StatusBar style={p.scheme === "dark" ? "light" : "dark"} />
      <SafeAreaView edges={["top", "left", "right"]} style={[styles.root, { backgroundColor: p.bg }]}>
        {garage.status === "corrupt" ? (
          <CorruptScreen />
        ) : (
          <>
            <View style={styles.screen}>
              {tab === "garage" ? <GarageScreen /> : tab === "history" ? <HistoryScreen /> : tab === "stats" ? <StatsScreen /> : <SettingsScreen />}
            </View>
            <TabBar active={tab} onChange={setTab} label={(k) => t(`tab.${k}`)} />
          </>
        )}
      </SafeAreaView>
      <SheetHost request={sheet} />
    </AppContext.Provider>
  );
}

function SheetHost({ request }: { request: SheetRequest | null }) {
  const { vehicle } = useApp();
  if (!request) return null;
  if (request.kind === "import") return <ImportSheet />;
  if (request.kind === "vehicle" || !vehicle) return <VehicleSheet vehicleId={request.kind === "vehicle" ? request.vehicleId : undefined} />;
  switch (request.kind) {
    case "add":
      return <AddSheet />;
    case "fuel":
      return <FillUpSheet key={request.entryId ?? "new"} entryId={request.entryId} vehicle={vehicle} />;
    case "service":
      return <ServiceSheet key={request.entryId ?? request.serviceTypeId ?? "new"} entryId={request.entryId} presetTypeId={request.serviceTypeId} vehicle={vehicle} />;
    case "expense":
      return <ExpenseSheet key={request.entryId ?? "new"} entryId={request.entryId} vehicle={vehicle} />;
    case "reminder":
      return <ReminderSheet key={request.ruleId ?? request.serviceTypeId ?? "new"} ruleId={request.ruleId} presetTypeId={request.serviceTypeId} vehicle={vehicle} />;
  }
}

function CorruptScreen() {
  const { t, garage } = useApp();
  const p = usePalette();
  const { confirm, toast } = useFeedback();

  async function restore() {
    const file = await pickTextFile("json");
    if (!file) return;
    const parsed = parseGarageBackup(file.text);
    if (!parsed.ok) {
      toast(parsed.error === "unsupported_version" ? t("settings.restoreNewer") : t("settings.restoreFailed"));
      return;
    }
    garage.replace(parsed.state);
    toast(t("settings.restored"));
  }

  async function startOver() {
    const ok = await confirm({ title: t("corrupt.startOverTitle"), body: t("corrupt.startOverBody"), confirmLabel: t("corrupt.startOver"), cancelLabel: t("common.cancel"), destructive: true });
    if (ok) garage.startFresh();
  }

  return (
    <ScrollView contentContainerStyle={styles.corrupt} testID="corrupt-screen">
      <View style={[styles.corruptIcon, { backgroundColor: p.surfaceAlt }]}>
        <Icon name="file" size={36} color={p.overdue} />
      </View>
      <Text accessibilityRole="header" style={[TYPE.title, { color: p.text, textAlign: "center" }]}>
        {t("corrupt.title")}
      </Text>
      <Text style={[TYPE.body, { color: p.textMuted, textAlign: "center" }]}>{t("corrupt.body")}</Text>
      <View style={{ alignSelf: "stretch", gap: SPACE.sm, marginTop: SPACE.lg }}>
        <Button label={t("corrupt.restore")} icon="import" onPress={() => void restore()} testID="corrupt-restore" />
        <Button label={t("corrupt.startOver")} variant="secondary" onPress={() => void startOver()} testID="corrupt-start-over" />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  screen: { flex: 1 },
  corrupt: { flexGrow: 1, alignItems: "center", justifyContent: "center", padding: SPACE.xl, gap: SPACE.sm },
  corruptIcon: { width: 72, height: 72, borderRadius: 36, alignItems: "center", justifyContent: "center", marginBottom: SPACE.sm },
});

export default App;
