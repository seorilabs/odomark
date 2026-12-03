import React from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { selectVehicle } from "@seorilabs/product-core";
import { useApp } from "../state/AppContext";
import { SPACE } from "../theme/tokens";
import { Chip } from "./ui";

/** Horizontal vehicle chips with an add chip at the end. Hidden when there is only one vehicle and no add action. */
export function VehicleSwitcher({ showAdd = true }: { showAdd?: boolean }) {
  const { state, vehicle, save, openSheet, t } = useApp();
  const vehicles = state.vehicles.filter((v) => !v.archived);
  if (vehicles.length <= 1 && !showAdd) return null;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bar} contentContainerStyle={styles.row}>
      {/* The add chip is an action, so it sits beside the choice group rather than inside it. */}
      <View role="radiogroup" aria-label={t("settings.vehicles")} style={styles.group}>
        {vehicles.map((v) => (
          <Chip key={v.id} testID={`vehicle-chip-${v.id}`} label={v.name} selected={v.id === vehicle?.id} onPress={() => void save((s) => selectVehicle(s, v.id))} />
        ))}
      </View>
      {showAdd ? <Chip action testID="vehicle-add" label={`+ ${t("garage.addVehicle")}`} selected={false} onPress={() => openSheet({ kind: "vehicle" })} /> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // A horizontal ScrollView grows to fill a flex column (History) unless told not to.
  bar: { flexGrow: 0, flexShrink: 0 },
  row: { gap: SPACE.sm, paddingHorizontal: SPACE.lg, paddingVertical: SPACE.xs },
  group: { flexDirection: "row", gap: SPACE.sm },
});
