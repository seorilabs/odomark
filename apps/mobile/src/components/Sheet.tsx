import React, { type ReactNode } from "react";
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { RADIUS, SPACE, TYPE, usePalette } from "../theme/tokens";
import { DialogLayer, useDialogHost } from "./Feedback";
import { IconButton } from "./ui";

/**
 * Bottom sheet for every input form. Content scrolls; the footer (save) stays above the keyboard.
 */
export function Sheet({
  visible,
  title,
  onClose,
  closeLabel,
  children,
  footer,
  testID,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  closeLabel: string;
  children: ReactNode;
  footer?: ReactNode;
  testID?: string;
}) {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  useDialogHost();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.flex}>
        <View style={[styles.backdrop, { backgroundColor: p.scrim }]}>
          <Pressable style={styles.flex} accessibilityRole="button" accessibilityLabel={closeLabel} onPress={onClose} />
          <View
            testID={testID}
            accessibilityViewIsModal
            style={[styles.sheet, { backgroundColor: p.bg, paddingBottom: Math.max(insets.bottom, SPACE.md) }]}
          >
            <View style={[styles.header, { borderBottomColor: p.line }]}>
              <Text accessibilityRole="header" style={[TYPE.heading, { color: p.text, flex: 1, fontSize: 18 }]} numberOfLines={2}>
                {title}
              </Text>
              <IconButton icon="close" label={closeLabel} onPress={onClose} testID="sheet-close" />
            </View>
            <ScrollView style={styles.body} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
              {children}
            </ScrollView>
            {footer ? <View style={[styles.footer, { borderTopColor: p.line }]}>{footer}</View> : null}
          </View>
        </View>
        <DialogLayer />
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  backdrop: { flex: 1, justifyContent: "flex-end" },
  sheet: { maxHeight: "94%", borderTopLeftRadius: RADIUS.lg, borderTopRightRadius: RADIUS.lg, overflow: "hidden" },
  header: { flexDirection: "row", alignItems: "center", paddingLeft: SPACE.lg, paddingRight: SPACE.xs, minHeight: 56, borderBottomWidth: StyleSheet.hairlineWidth },
  body: { flexGrow: 0, flexShrink: 1 },
  content: { padding: SPACE.lg, gap: SPACE.md },
  footer: { flexDirection: "row", flexWrap: "wrap", gap: SPACE.sm, paddingHorizontal: SPACE.lg, paddingTop: SPACE.md, borderTopWidth: StyleSheet.hairlineWidth },
});
