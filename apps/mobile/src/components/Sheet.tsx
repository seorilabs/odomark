import React, { useCallback, type ReactNode } from "react";
import { KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { RADIUS, SPACE, TYPE, usePalette } from "../theme/tokens";
import { useApp } from "../state/AppContext";
import { DialogLayer, useDialogHost, useFeedback, usePendingDialog } from "./Feedback";
import { IconButton } from "./ui";

/**
 * Bottom sheet for every input form. Content scrolls; the footer (save) stays above the keyboard.
 * With `dirty`, closing without saving asks first. Escape or Back closes an open confirmation
 * before the sheet itself.
 */
export function Sheet({
  visible,
  title,
  onClose,
  closeLabel,
  children,
  footer,
  testID,
  dirty,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  closeLabel: string;
  children: ReactNode;
  footer?: ReactNode;
  testID?: string;
  dirty?: boolean;
}) {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const { t } = useApp();
  const { confirm } = useFeedback();
  const dialog = usePendingDialog();
  useDialogHost();

  const requestClose = useCallback(async () => {
    if (dirty) {
      const discard = await confirm({
        title: t("discard.title"),
        body: t("discard.body"),
        confirmLabel: t("discard.confirm"),
        cancelLabel: t("discard.keep"),
        destructive: true,
      });
      if (!discard) return;
    }
    onClose();
  }, [dirty, confirm, t, onClose]);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={() => (dialog.open ? dialog.cancel() : void requestClose())} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.flex}>
        <View
          style={[styles.backdrop, { backgroundColor: p.scrim }]}
          importantForAccessibility={dialog.open ? "no-hide-descendants" : "auto"}
          aria-hidden={dialog.open || undefined}
        >
          {/* Tapping outside closes, for touch only: keyboard and screen reader users have the Close button. */}
          <View style={styles.flex} importantForAccessibility="no" aria-hidden onStartShouldSetResponder={() => true} onResponderRelease={() => void requestClose()} />
          <View
            testID={testID}
            accessibilityViewIsModal
            role="dialog"
            aria-modal
            aria-label={title}
            style={[styles.sheet, { backgroundColor: p.bg, paddingBottom: Math.max(insets.bottom, SPACE.md) }]}
          >
            <View style={[styles.header, { borderBottomColor: p.line }]}>
              <Text accessibilityRole="header" style={[TYPE.heading, { color: p.text, flex: 1, fontSize: 18 }]} numberOfLines={2}>
                {title}
              </Text>
              <IconButton icon="close" label={closeLabel} onPress={() => void requestClose()} testID="sheet-close" />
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
