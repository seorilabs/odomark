import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { deleteEntry, EXPENSE_CATEGORIES, parseUserNumber, upsertExpense, type ExpenseCategory, type Vehicle } from "@seorilabs/product-core";
import { DateField, TextField } from "../components/Field";
import { Sheet } from "../components/Sheet";
import { Button, Chip, ChipRow } from "../components/ui";
import { useApp } from "../state/AppContext";
import { newId } from "../state/useGarage";
import { TYPE, usePalette } from "../theme/tokens";
import { numberText } from "./FillUpSheet";
import { useDateFieldProps, useDeleteEntry, useDirty, useSubmitOnce } from "./shared";

export function ExpenseSheet({ entryId, vehicle }: { entryId?: string; vehicle: Vehicle }) {
  const { state, t, fmt, today, save: commit, closeSheet, afterSave } = useApp();
  const p = usePalette();
  const existing = entryId ? state.expenses.find((e) => e.id === entryId) : undefined;
  const [dateIso, setDateIso] = useState(existing?.dateIso ?? today);
  const [category, setCategory] = useState<ExpenseCategory>(existing?.category ?? "insurance");
  const [amount, setAmount] = useState(numberText(existing?.amount, fmt));
  const [note, setNote] = useState(existing?.note ?? "");
  const [submitted, setSubmitted] = useState(false);
  const dateProps = useDateFieldProps();
  const remove = useDeleteEntry();
  const dirty = useDirty({ dateIso, category, amount, note });

  const value = parseUserNumber(amount, fmt.decimalMark);
  const error = value === undefined ? "required" : !Number.isFinite(value) ? "invalid" : value < 0 ? "negative" : null;
  const shownError = error && (submitted || amount.trim() !== "") ? t(`error.${error}`) : null;

  async function save() {
    setSubmitted(true);
    if (error || value === undefined) return;
    const saved = await commit((s) =>
      upsertExpense(s, {
        id: existing?.id ?? newId(),
        vehicleId: vehicle.id,
        dateIso,
        category,
        amount: value,
        ...(note.trim() ? { note: note.trim() } : {}),
      }),
    );
    if (saved) afterSave(t("expense.saved"));
  }
  const submit = useSubmitOnce(save);

  return (
    <Sheet
      visible
      testID="expense-sheet"
      title={existing ? t("expense.editTitle") : t("expense.title")}
      onClose={closeSheet}
      closeLabel={t("common.close")}
      dirty={dirty}
      footer={
        <>
          {existing ? (
            <Button variant="danger" label={t("common.delete")} onPress={() => void remove((s) => deleteEntry(s, "expense", existing.id))} testID="expense-delete" />
          ) : null}
          <Button label={t("common.save")} onPress={submit} disabled={!!shownError} style={styles.flex} testID="expense-save" />
        </>
      }
    >
      <Text style={[TYPE.label, { color: p.textMuted }]}>{vehicle.name}</Text>
      <DateField {...dateProps} label={t("fuel.date")} value={dateIso} onChange={setDateIso} testID="expense-date" />
      <View style={{ gap: 6 }}>
        <Text style={[TYPE.label, { color: p.text }]}>{t("expense.category")}</Text>
        <ChipRow wrap role="radiogroup" label={t("expense.category")}>
          {EXPENSE_CATEGORIES.map((c) => (
            <Chip key={c} label={t(`expenseCategory.${c}`)} selected={category === c} onPress={() => setCategory(c)} testID={`expense-category-${c}`} />
          ))}
        </ChipRow>
      </View>
      <TextField label={t("expense.amount")} value={amount} onChangeText={setAmount} keyboardType="decimal-pad" suffix={vehicle.currency} error={shownError} testID="expense-amount" />
      <TextField label={`${t("fuel.note")} (${t("common.optional")})`} value={note} onChangeText={setNote} maxLength={200} testID="expense-note" />
    </Sheet>
  );
}

const styles = StyleSheet.create({ flex: { flex: 1 } });
