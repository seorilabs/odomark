import React, { useState } from "react";
import { Linking, ScrollView, StyleSheet, Text, View } from "react-native";
import Constants from "expo-constants";
import { buildServiceReportHtml, createEmptyGarage, exportCsvFiles, listSeparator, parseGarageBackup, serializeGarageBackup, type ExportFile } from "@seorilabs/product-core";
import { useFeedback } from "../components/Feedback";
import { Card, Divider, ListRow, ScreenTitle, SectionLabel } from "../components/ui";
import { pickTextFile, sharePdfFromHtml, shareTextFile } from "../platform/files";
import { cancelAllReminderNotifications } from "../platform/notifications";
import { useApp } from "../state/AppContext";
import { serviceTypeLabel, vehicleSubtitle } from "../state/format";
import { SPACE, TYPE, usePalette } from "../theme/tokens";

/** Odomark's own policy page: Korean for Korean, English for every other language. */
function privacyPolicyUrl(locale: string): string {
  const override = process.env.EXPO_PUBLIC_PRIVACY_POLICY_URL;
  if (override) return override;
  return locale === "ko" ? "https://www.seorilabs.com/apps/odomark/privacy/" : "https://www.seorilabs.com/en/apps/odomark/privacy/";
}

function fileSlug(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "vehicle";
}

export function SettingsScreen() {
  const app = useApp();
  const { state, vehicle, t, fmt, today, save, platform, openSheet } = app;
  const { toast, confirm } = useFeedback();
  const p = usePalette();
  const [csvOpen, setCsvOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const vehicles = state.vehicles.filter((v) => !v.archived);
  const lastBackup = state.settings.lastManualBackupIso;

  async function guarded(task: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    try {
      await task();
    } catch (error) {
      console.warn("Odomark settings action failed", error);
      toast(t("common.failed"));
    } finally {
      setBusy(false);
    }
  }

  const backup = () =>
    guarded(async () => {
      // The file records its own date, so restoring it shows when the backup was made.
      const json = serializeGarageBackup({ ...state, settings: { ...state.settings, lastManualBackupIso: today } }, Date.now());
      const shared = await shareTextFile(`odomark-backup-${today}.json`, json, "application/json", t("settings.backup"));
      if (shared && (await save((s) => ({ ...s, settings: { ...s.settings, lastManualBackupIso: today } })))) toast(t("settings.backupSaved"));
    });

  const restore = () =>
    guarded(async () => {
      const file = await pickTextFile("json");
      if (!file) return;
      const parsed = parseGarageBackup(file.text);
      if (!parsed.ok) {
        toast(parsed.error === "unsupported_version" ? t("settings.restoreNewer") : t("settings.restoreFailed"));
        return;
      }
      const records = parsed.state.fuel.length + parsed.state.services.length + parsed.state.expenses.length;
      const ok = await confirm({
        title: t("settings.restoreTitle"),
        body: t("settings.restoreBody", { count: parsed.state.vehicles.length, vehicles: parsed.state.vehicles.length, records }),
        confirmLabel: t("settings.restoreAction"),
        cancelLabel: t("common.cancel"),
        destructive: true,
      });
      if (!ok) return;
      if (await save(() => parsed.state)) toast(t("settings.restored"));
    });

  const exportOne = (file: ExportFile) =>
    guarded(async () => {
      if (await shareTextFile(file.name, file.content, file.mimeType, t("settings.exportCsv"))) toast(t("settings.exported"));
    });

  const report = () =>
    guarded(async () => {
      if (!vehicle) return;
      const count = state.services.filter((s) => s.vehicleId === vehicle.id).length;
      if (count === 0) {
        toast(t("settings.reportNoServices", { name: vehicle.name }));
        return;
      }
      const ok = await confirm({
        title: t("settings.reportTitle"),
        body: t("settings.reportBody", { name: vehicle.name }),
        confirmLabel: t("settings.reportAction"),
        cancelLabel: t("common.cancel"),
      });
      if (!ok) return;
      const result = await platform.showRewardedUnlock("rewarded_service_history_pdf");
      // Without ad consent no ad can be requested at all; the report is not withheld for that.
      const granted = result?.rewarded === true || result?.reason === "no_consent";
      if (!granted) {
        toast(t("settings.reportAdFailed"));
        return;
      }
      const html = buildServiceReportHtml(state, vehicle.id, {
        title: t("report.title"),
        generatedOn: t("report.generatedOn", { date: fmt.date(today) }),
        columns: { date: t("report.date"), odometer: t("report.odometer"), work: t("report.work"), shop: t("report.shop"), cost: t("report.cost") },
        total: t("report.total"),
        serviceTypeLabel: (id) => serviceTypeLabel(id, t),
        formatMoney: (v) => fmt.money(v, vehicle.currency),
        formatNumber: (v) => fmt.number(v),
        listSeparator: listSeparator(fmt.locale),
      });
      if (await sharePdfFromHtml(`odomark-service-history-${fileSlug(vehicle.name)}.pdf`, html, t("report.title"))) toast(t("settings.reportReady"));
    });

  const deleteAll = () =>
    guarded(async () => {
      const ok = await confirm({
        title: t("settings.deleteTitle"),
        body: t("settings.deleteBody"),
        confirmLabel: t("common.delete"),
        cancelLabel: t("common.cancel"),
        destructive: true,
      });
      if (!ok) return;
      // Write the empty garage first: if that fails and the person cancels, nothing has been erased.
      if (!(await save(() => createEmptyGarage()))) return;
      await cancelAllReminderNotifications();
      await platform.clearAllLocalData();
      app.setTab("garage");
      toast(t("settings.deleted"));
    });

  const csvFiles = exportCsvFiles(state);
  const csvLabels = [t("settings.exportFuel"), t("settings.exportServices"), t("settings.exportExpenses")];

  return (
    <ScrollView contentContainerStyle={styles.scroll} testID="settings-screen">
      <ScreenTitle title={t("settings.title")} />
      <View style={styles.body}>
        <SectionLabel>{t("settings.vehicles")}</SectionLabel>
        <Card>
          {vehicles.map((v, i) => (
            <React.Fragment key={v.id}>
              {i > 0 ? <Divider /> : null}
              <ListRow icon="car" title={v.name} subtitle={vehicleSubtitle(v) || undefined} onPress={() => openSheet({ kind: "vehicle", vehicleId: v.id })} testID={`settings-vehicle-${v.id}`} />
            </React.Fragment>
          ))}
          {vehicles.length > 0 ? <Divider /> : null}
          <ListRow icon="plus" title={t("garage.addVehicle")} onPress={() => openSheet({ kind: "vehicle" })} testID="settings-add-vehicle" tone={p.brand} />
        </Card>

        <SectionLabel>{t("settings.data")}</SectionLabel>
        <Card>
          <ListRow icon="import" title={t("settings.import")} subtitle={t("settings.importHint")} onPress={() => openSheet({ kind: "import" })} testID="settings-import" />
          <Divider />
          <ListRow
            icon="export"
            title={t("settings.backup")}
            subtitle={lastBackup ? t("settings.lastBackup", { date: fmt.date(lastBackup) }) : t("settings.neverBackedUp")}
            onPress={backup}
            testID="settings-backup"
          />
          <Divider />
          <ListRow icon="file" title={t("settings.restore")} subtitle={t("settings.restoreHint")} onPress={restore} testID="settings-restore" />
          <Divider />
          <ListRow icon="export" title={t("settings.exportCsv")} subtitle={t("settings.exportCsvHint")} onPress={() => setCsvOpen((o) => !o)} testID="settings-export-csv" />
          {csvOpen
            ? csvFiles.map((file, i) => (
                <View key={file.name} style={styles.indent}>
                  <ListRow
                    title={csvLabels[i] ?? file.name}
                    subtitle={t("settings.exportRows", { count: Math.max(0, file.content.trim().split("\n").length - 1) })}
                    onPress={() => exportOne(file)}
                    testID={`settings-export-${i}`}
                  />
                </View>
              ))
            : null}
          {vehicle ? (
            <>
              <Divider />
              <ListRow icon="file" title={t("settings.report")} subtitle={t("settings.reportHint", { name: vehicle.name })} onPress={report} testID="settings-report" />
            </>
          ) : null}
        </Card>

        <SectionLabel>{t("settings.privacy")}</SectionLabel>
        <Card>
          {platform.consent.isPrivacyOptionsRequired ? (
            <>
              <ListRow title={t("settings.adChoices")} onPress={() => void platform.openPrivacyOptions()} testID="settings-ad-choices" />
              <Divider />
            </>
          ) : null}
          <ListRow title={t("settings.policy")} onPress={() => void Linking.openURL(privacyPolicyUrl(fmt.locale))} testID="settings-policy" />
          <Divider />
          <ListRow icon="trash" title={t("settings.deleteAll")} onPress={deleteAll} tone={p.danger} testID="settings-delete-all" />
        </Card>

        <SectionLabel>{t("settings.about")}</SectionLabel>
        <Text style={[TYPE.caption, { color: p.textMuted }]}>{t("settings.offline")}</Text>
        <Text style={[TYPE.caption, { color: p.textMuted }]}>{t("settings.version", { version: Constants.expoConfig?.version ?? "" })}</Text>
        <Text style={[TYPE.caption, { color: p.textMuted }]}>{t("settings.support")}</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingBottom: SPACE.xxl },
  body: { paddingHorizontal: SPACE.lg, gap: SPACE.xs },
  indent: { paddingLeft: 48 },
});
