import { useCallback } from "react";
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

/** Confirm, close the sheet, then run the deletion. */
export function useDeleteEntry() {
  const { t, closeSheet } = useApp();
  const { confirm } = useFeedback();
  return useCallback(
    async (onDelete: () => void) => {
      const ok = await confirm({
        title: t("common.deleteEntryTitle"),
        body: t("common.deleteEntryBody"),
        confirmLabel: t("common.delete"),
        cancelLabel: t("common.cancel"),
        destructive: true,
      });
      if (!ok) return;
      closeSheet();
      onDelete();
    },
    [confirm, closeSheet, t],
  );
}
