import React, { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Modal, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { RADIUS, SPACE, TYPE, usePalette } from "../theme/tokens";
import { Button } from "./ui";

interface ConfirmRequest {
  title: string;
  body: string;
  confirmLabel: string;
  cancelLabel: string;
  destructive?: boolean;
}

interface FeedbackApi {
  toast: (message: string) => void;
  confirm: (request: ConfirmRequest) => Promise<boolean>;
}

interface DialogState {
  request: ConfirmRequest | null;
  close: (ok: boolean) => void;
  /** A sheet registers itself so dialogs are drawn inside it, above its content. */
  registerHost: () => () => void;
}

/** Clears the tab bar plus the Garage action bar or a banner, so a toast never covers the main button. */
const TOAST_OFFSET = 150;

const FeedbackContext = createContext<FeedbackApi>({ toast: () => undefined, confirm: async () => false });
const DialogContext = createContext<DialogState>({ request: null, close: () => undefined, registerHost: () => () => undefined });

export function useFeedback(): FeedbackApi {
  return useContext(FeedbackContext);
}

/**
 * Toasts and confirmation dialogs drawn in-app, so they behave the same on Android and the web
 * review runtime. Two separate modals do not stack reliably, so while a sheet is open the dialog
 * is drawn inside the sheet (see `DialogLayer`); otherwise it gets its own modal.
 */
export function FeedbackProvider({ children }: { children: ReactNode }) {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const [message, setMessage] = useState<string | null>(null);
  const [request, setRequest] = useState<ConfirmRequest | null>(null);
  const [hosts, setHosts] = useState(0);
  const resolver = useRef<((ok: boolean) => void) | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const toast = useCallback((text: string) => {
    setMessage(text);
    if (timer.current) clearTimeout(timer.current);
    // Longer notes (a refused permission, for example) stay up long enough to read.
    timer.current = setTimeout(() => setMessage(null), text.length > 60 ? 7000 : 3500);
  }, []);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const confirm = useCallback((next: ConfirmRequest) => {
    resolver.current?.(false);
    setRequest(next);
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve;
    });
  }, []);

  const close = useCallback((ok: boolean) => {
    resolver.current?.(ok);
    resolver.current = null;
    setRequest(null);
  }, []);

  const registerHost = useCallback(() => {
    setHosts((n) => n + 1);
    return () => setHosts((n) => n - 1);
  }, []);

  return (
    <FeedbackContext.Provider value={{ toast, confirm }}>
      <DialogContext.Provider value={{ request, close, registerHost }}>
        {children}
        {hosts === 0 ? (
          <Modal visible={request !== null} transparent animationType="fade" onRequestClose={() => close(false)}>
            <DialogLayer />
          </Modal>
        ) : null}
      </DialogContext.Provider>
      {message ? (
        <View pointerEvents="none" style={[styles.toastWrap, { bottom: insets.bottom + TOAST_OFFSET }]}>
          <View testID="toast" accessibilityLiveRegion="polite" accessibilityRole="alert" style={[styles.toast, { backgroundColor: p.text }]}>
            <Text style={[TYPE.body, { color: p.bg }]}>{message}</Text>
          </View>
        </View>
      ) : null}
    </FeedbackContext.Provider>
  );
}

/** Registers the calling sheet as the place where dialogs are drawn while it is open. */
export function useDialogHost(): void {
  const { registerHost } = useContext(DialogContext);
  useEffect(() => registerHost(), [registerHost]);
}

/** The confirmation dialog over a scrim. Renders nothing when no confirmation is pending. */
export function DialogLayer() {
  const p = usePalette();
  const { request, close } = useContext(DialogContext);
  if (!request) return null;
  return (
    <View style={[StyleSheet.absoluteFill, styles.dialogBackdrop, { backgroundColor: p.scrim }]}>
      <View testID="confirm-dialog" accessibilityViewIsModal style={[styles.dialog, { backgroundColor: p.surface }]}>
        <Text accessibilityRole="header" style={[TYPE.heading, { color: p.text, fontSize: 18 }]}>
          {request.title}
        </Text>
        <Text style={[TYPE.body, { color: p.textMuted }]}>{request.body}</Text>
        <View style={styles.dialogActions}>
          <Button compact variant="secondary" label={request.cancelLabel} onPress={() => close(false)} testID="confirm-cancel" style={{ flex: 1 }} />
          <Button compact variant={request.destructive ? "danger" : "primary"} label={request.confirmLabel} onPress={() => close(true)} testID="confirm-ok" style={{ flex: 1 }} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  toastWrap: { position: "absolute", left: SPACE.lg, right: SPACE.lg, alignItems: "center" },
  toast: { borderRadius: RADIUS.md, paddingHorizontal: SPACE.lg, paddingVertical: SPACE.md, maxWidth: 480 },
  dialogBackdrop: { justifyContent: "center", padding: SPACE.xl },
  dialog: { borderRadius: RADIUS.lg, padding: SPACE.xl, gap: SPACE.md, maxWidth: 420, width: "100%", alignSelf: "center" },
  dialogActions: { flexDirection: "row", gap: SPACE.sm, marginTop: SPACE.sm, flexWrap: "wrap" },
});
