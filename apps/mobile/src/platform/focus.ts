/** Native screens get focus back from the OS when a modal closes; nothing to remember here. */
export function rememberFocus(): unknown {
  return null;
}

export function restoreFocus(_target: unknown): void {}
