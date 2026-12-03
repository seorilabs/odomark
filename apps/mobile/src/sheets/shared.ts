import { useCallback, useRef } from "react";
import type { GarageState } from "@seorilabs/product-core";
import { useFeedback } from "../components/Feedback";
import { useApp } from "../state/AppContext";

/** Props every DateField in a sheet shares: localized names, today's limit and button labels. */
export function useDateFieldProps() {
  const { fmt, today, locale, t } = useApp();
  return {
    format: fmt.date,
    monthTitle: fmt.monthTitle,
    weekdayLabels: fmt.weekdays,
    locale,
    maxIso: today,
    labels: { previousMonth: t("common.previousMonth"), nextMonth: t("common.nextMonth"), close: t("common.close"), today: t("common.today") },
  };
}

/** Confirm, close the sheet, then delete. The toast appears only once the deletion is written. */
export function useDeleteEntry() {
  const { t, closeSheet, save } = useApp();
  const { confirm, toast } = useFeedback();
  return useCallback(
    async (change: (state: GarageState) => GarageState) => {
      const ok = await confirm({
        title: t("common.deleteEntryTitle"),
        body: t("common.deleteEntryBody"),
        confirmLabel: t("common.delete"),
        cancelLabel: t("common.cancel"),
        destructive: true,
      });
      if (!ok) return;
      closeSheet();
      if (await save(change)) toast(t("common.deleted"));
    },
    [confirm, closeSheet, save, toast, t],
  );
}

/** True once any of the given form values differs from what the sheet opened with. */
export function useDirty(values: Record<string, unknown>): boolean {
  const initial = useRef(JSON.stringify(values)).current;
  return JSON.stringify(values) !== initial;
}

/** Wrap an async save so a second tap while the first is still writing does nothing. */
export function useSubmitOnce(submit: () => Promise<void>): () => void {
  const busy = useRef(false);
  const latest = useRef(submit);
  latest.current = submit;
  return useCallback(() => {
    if (busy.current) return;
    busy.current = true;
    void latest.current().finally(() => {
      busy.current = false;
    });
  }, []);
}
