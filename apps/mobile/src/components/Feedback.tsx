import React, { createContext, useCallback, useContext, useEffect, useRef, useState, type ComponentRef, type ReactNode } from "react";
import { AccessibilityInfo, Modal, Platform, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { rememberFocus, restoreFocus } from "../platform/focus";
import { RADIUS, SPACE, TYPE, usePalette } from "../theme/tokens";
import { webOnly } from "./a11y";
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

/** The pending confirmation, so a sheet can close it first when Escape or Back is pressed. */
export function usePendingDialog(): { open: boolean; cancel: () => void } {
  const { request, close } = useContext(DialogContext);
  return { open: request !== null, cancel: () => close(false) };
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
  const cancelRef = useRef<ComponentRef<typeof View>>(null);
  const okRef = useRef<ComponentRef<typeof View>>(null);
  // Move focus into the dialog so keyboard and screen reader users land on it, not behind it, and
  // give it back to what had it once the dialog closes (web; native screen readers do this).
  useEffect(() => {
    if (!request) return undefined;
    const previous = rememberFocus();
    const handle = setTimeout(() => {
      const target = cancelRef.current;
      if (!target) return;
      if (Platform.OS === "web") target.focus();
      else AccessibilityInfo.sendAccessibilityEvent(target, "focus");
    }, 50);
    return () => {
      clearTimeout(handle);
      restoreFocus(previous);
    };
  }, [request]);
  if (!request) return null;
  // Keep Tab inside the two buttons on the web; the content behind is hidden from assistive tech.
  const trapTab = webOnly({
    onKeyDown: (event: { key?: string; preventDefault: () => void }) => {
      if (event.key !== "Tab") return;
      event.preventDefault();
      const next = document.activeElement === (cancelRef.current as unknown) ? okRef.current : cancelRef.current;
      (next as unknown as HTMLElement | null)?.focus();
    },
  });
  return (
    <View style={[StyleSheet.absoluteFill, styles.dialogBackdrop, { backgroundColor: p.scrim }]}>
      <View
        testID="confirm-dialog"
        accessibilityViewIsModal
        role="alertdialog"
        aria-modal
        aria-label={request.title}
        style={[styles.dialog, { backgroundColor: p.surface }]}
        {...trapTab}
      >
        <Text accessibilityRole="header" style={[TYPE.heading, { color: p.text, fontSize: 18 }]}>
          {request.title}
        </Text>
        <Text style={[TYPE.body, { color: p.textMuted }]}>{request.body}</Text>
        <View style={styles.dialogActions}>
          <Button ref={cancelRef} compact variant="secondary" label={request.cancelLabel} onPress={() => close(false)} testID="confirm-cancel" style={styles.dialogButton} />
          <Button compact variant={request.destructive ? "danger" : "primary"} ref={okRef} label={request.confirmLabel} onPress={() => close(true)} testID="confirm-ok" style={styles.dialogButton} />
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
  // Side by side when both labels fit, one above the other when text is large.
  dialogButton: { flexGrow: 1, flexShrink: 1, flexBasis: 120 },
});
