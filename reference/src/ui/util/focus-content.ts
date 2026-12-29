/**
 * An `onOpenAutoFocus` for a drawer that should start on itself, not on its first button: the
 * user reads the sheet before choosing anything in it.
 */
export function focusContent(event: Event) {
  event.preventDefault();
  if (event.currentTarget instanceof HTMLElement) {
    event.currentTarget.focus();
  }
}
