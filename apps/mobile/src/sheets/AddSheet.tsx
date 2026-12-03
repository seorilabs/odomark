import React from "react";
import { Sheet } from "../components/Sheet";
import { Divider, ListRow } from "../components/ui";
import { useApp } from "../state/AppContext";
import { usePalette } from "../theme/tokens";

/** The "+" next to Log fill-up: the less frequent record types. */
export function AddSheet() {
  const { t, closeSheet, openSheet } = useApp();
  const p = usePalette();
  return (
    <Sheet visible testID="add-sheet" title={t("garage.addTitle")} onClose={closeSheet} closeLabel={t("common.close")}>
      <ListRow icon="wrench" tone={p.service} title={t("garage.addService")} subtitle={t("garage.addServiceHint")} onPress={() => openSheet({ kind: "service" })} testID="add-service" />
      <Divider />
      <ListRow icon="receipt" tone={p.other} title={t("garage.addExpense")} subtitle={t("garage.addExpenseHint")} onPress={() => openSheet({ kind: "expense" })} testID="add-expense" />
      <Divider />
      <ListRow icon="bell" tone={p.brand} title={t("garage.addReminder")} subtitle={t("garage.addReminderHint")} onPress={() => openSheet({ kind: "reminder" })} testID="add-reminder" />
    </Sheet>
  );
}
