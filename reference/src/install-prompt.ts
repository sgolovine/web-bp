// biome-ignore-all lint/plugin/no-reassignment: the browser's events change this module's one state, which React reads as an external store
import { isFirstVisit } from './ui/util/first-visit';

/** Chrome's and Edge's offer to install the app. It can be used once. */
export interface InstallPromptEvent extends Event {
  prompt(): Promise<unknown>;
  readonly userChoice: Promise<unknown>;
}

export interface InstallState {
  /** The browser can install the app from a button. */
  readonly canAsk: boolean;
  /** It was installed since the page opened. */
  readonly installed: boolean;
}

/**
 * Holds the browser's install offer for the first-visit page's button. The offer can come
 * before that page has loaded, so this listens from the start. It is only held when it comes
 * during the first visit: a user who is in the app keeps the browser's own install banner. An
 * offer that was held stays held until the page is loaded again, also after Start. `target` is
 * the window, or nothing in the build, which renders the shell in Node.
 */
export function createInstallPrompt(target: EventTarget | undefined) {
  const listeners = new Set<() => void>();
  const current: { event: InstallPromptEvent | null; state: InstallState } = {
    event: null,
    state: { canAsk: false, installed: false },
  };
  const change = (event: InstallPromptEvent | null, installed: boolean) => {
    current.event = event;
    current.state = { canAsk: event !== null, installed };
    for (const listener of listeners) {
      listener();
    }
  };
  target?.addEventListener('beforeinstallprompt', (event) => {
    if (!isFirstVisit()) {
      return;
    }
    event.preventDefault();
    change(event as InstallPromptEvent, current.state.installed);
  });
  target?.addEventListener('appinstalled', () => change(null, true));

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    read: () => current.state,
    /** Opens the browser's install dialog. Whatever the answer, the offer is then used up. */
    async ask() {
      const { event } = current;
      if (!event) {
        return;
      }
      try {
        await event.prompt();
        await event.userChoice;
      } catch {
        // already used, or the browser changed its mind: the manual steps take the button's place
      }
      if (current.event === event) {
        change(null, current.state.installed);
      }
    },
  };
}

export const installPrompt = createInstallPrompt(
  typeof window === 'undefined' ? undefined : window,
);
