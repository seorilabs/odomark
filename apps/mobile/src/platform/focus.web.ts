/** The element that had focus before a sheet opened, so focus can go back to it when it closes. */
export function rememberFocus(): unknown {
  return document.activeElement;
}

/** Return focus to the opener unless something else already took it. */
export function restoreFocus(target: unknown): void {
  setTimeout(() => {
    const active = document.activeElement;
    if (active && active !== document.body) return;
    if (target instanceof HTMLElement && target.isConnected) target.focus();
  }, 0);
}
