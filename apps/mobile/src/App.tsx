import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BackHandler, Platform, ScrollView, StyleSheet, Text, useColorScheme, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { APP_SLUG, createEmptyGarage, parseGarageBackup, planReminderNotifications, type GarageState } from "@seorilabs/product-core";
import { FeedbackProvider, useFeedback, usePendingDialog } from "./components/Feedback";
import { Icon } from "./components/Icon";
import { TabBar } from "./components/TabBar";
import { Button } from "./components/ui";
import { createTranslator, detectDeviceLocale } from "./i18n";
import { pickTextFile } from "./platform/files";
import { rememberFocus, restoreFocus } from "./platform/focus";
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
/** After a sheet closes, a second tap of a quick double tap must not reach the screen below. */
const CLOSE_SHIELD_MS = 350;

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
  const { toast, confirm } = useFeedback();
  const dialog = usePendingDialog();
  const dialogOpen = useRef(false);
  dialogOpen.current = dialog.open;
  const [tab, setTab] = useState<TabKey>("garage");
  const [sheet, setSheet] = useState<SheetRequest | null>(null);
  const [shield, setShield] = useState(false);
  const opener = useRef<unknown>(null);
  const sheetOpen = useRef(false);
  const today = todayIso();
  const { state } = garage;

  const vehicle = useMemo(
    () => state.vehicles.find((v) => v.id === state.settings.selectedVehicleId && !v.archived) ?? state.vehicles.find((v) => !v.archived) ?? null,
    [state.vehicles, state.settings.selectedVehicleId],
  );

  // If the shared bootstrap could not hand over storage (it skips that when its own first write
  // fails), load the garage here so a full phone still shows the saved records.
  useEffect(() => {
    if (platform.ready && garage.status === "loading") {
      void garage.hydrate(platform.storage).catch((error: unknown) => console.warn("Odomark: loading failed", error));
    }
  }, [platform.ready, platform.storage, garage.status, garage.hydrate]);

  /** Write a change; when the phone refuses the write, say so and offer to try again. */
  const save = useCallback(
    async (change: (state: GarageState) => GarageState) => {
      for (;;) {
        if (await garage.update(change)) return true;
        const retry = await confirm({ title: t("saveError.title"), body: t("saveError.body"), confirmLabel: t("saveError.retry"), cancelLabel: t("common.cancel") });
        if (!retry) return false;
      }
    },
    [garage.update, confirm, t],
  );

  const openSheet = useCallback((request: SheetRequest) => {
    if (!sheetOpen.current) opener.current = rememberFocus();
    sheetOpen.current = true;
    setSheet(request);
  }, []);
  const closeSheet = useCallback(() => setSheet(null), []);

  useEffect(() => {
    if (sheet !== null || !sheetOpen.current) return undefined;
    sheetOpen.current = false;
    restoreFocus(opener.current);
    setShield(true);
    const handle = setTimeout(() => setShield(false), CLOSE_SHIELD_MS);
    return () => clearTimeout(handle);
  }, [sheet]);
  const afterSave = useCallback(
    (message: string) => {
      setSheet(null);
      toast(message);
      // Never put a full-screen ad over something the person just opened: skip it if a sheet or a
      // dialog is up by the time the delay ends.
      setTimeout(() => {
        if (sheetOpen.current || dialogOpen.current) return;
        void platform.recordCoreTaskCompleted("interstitial_after_save");
      }, INTERSTITIAL_DELAY_MS);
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
    () => ({ t, fmt, locale, today, garage, state, vehicle, platform, save, openSheet, closeSheet, afterSave, setTab, ensureNotificationPermission }),
    [t, fmt, locale, today, garage, state, vehicle, platform, save, openSheet, closeSheet, afterSave, ensureNotificationPermission],
  );

  // Until the saved garage is read, show nothing rather than an empty garage that a save could overwrite.
  if (!platform.ready || garage.status === "loading") return <View style={{ flex: 1, backgroundColor: p.bg }} />;

  return (
    <AppContext.Provider value={api}>
      <StatusBar style={p.scheme === "dark" ? "light" : "dark"} />
      <SafeAreaView edges={["top", "left", "right"]} style={[styles.root, { backgroundColor: p.bg }]}>
        {garage.status === "unreadable" ? (
          <UnreadableScreen />
        ) : garage.status === "corrupt" ? (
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
      {shield ? <View style={StyleSheet.absoluteFill} accessible={false} importantForAccessibility="no-hide-descendants" testID="close-shield" /> : null}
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

/** Storage could not be read. Only reading again is offered, so the stored data is never overwritten. */
function UnreadableScreen() {
  const { t, garage } = useApp();
  const p = usePalette();
  const { toast } = useFeedback();
  const [busy, setBusy] = useState(false);

  async function retry() {
    setBusy(true);
    const ok = await garage.retry();
    setBusy(false);
    if (!ok) toast(t("common.failed"));
  }

  return (
    <ScrollView contentContainerStyle={styles.corrupt} testID="unreadable-screen">
      <View style={[styles.corruptIcon, { backgroundColor: p.surfaceAlt }]}>
        <Icon name="file" size={36} color={p.overdue} />
      </View>
      <Text accessibilityRole="header" style={[TYPE.title, { color: p.text, textAlign: "center" }]}>
        {t("corrupt.title")}
      </Text>
      <Text style={[TYPE.body, { color: p.textMuted, textAlign: "center" }]}>{t("common.failed")}</Text>
      <View style={{ alignSelf: "stretch", gap: SPACE.sm, marginTop: SPACE.lg }}>
        <Button label={t("saveError.retry")} onPress={() => void retry()} disabled={busy} testID="unreadable-retry" />
      </View>
    </ScrollView>
  );
}

function CorruptScreen() {
  const { t, save } = useApp();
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
    if (await save(() => parsed.state)) toast(t("settings.restored"));
  }

  async function startOver() {
    const ok = await confirm({ title: t("corrupt.startOverTitle"), body: t("corrupt.startOverBody"), confirmLabel: t("corrupt.startOver"), cancelLabel: t("common.cancel"), destructive: true });
    if (ok) await save(() => createEmptyGarage());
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
