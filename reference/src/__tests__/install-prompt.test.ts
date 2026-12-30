import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createInstallPrompt } from '../install-prompt';
import { isFirstVisit } from '../ui/util/first-visit';

// Whether this is the first visit is another module's answer, read from storage and the
// display mode. The test replaces that module and gives the answer itself.
vi.mock('../ui/util/first-visit');

/** The browser's offer: an event that can be prevented, with the two members the app uses. */
function offer(prompt = vi.fn(async () => undefined)) {
  const event = new Event('beforeinstallprompt', { cancelable: true });
  return Object.assign(event, { prompt, userChoice: Promise.resolve({ outcome: 'accepted' }) });
}

beforeEach(() => {
  vi.mocked(isFirstVisit).mockReturnValue(true);
});

describe('the install offer', () => {
  it('is held during the first visit, and the listeners hear of it', () => {
    const page = new EventTarget();
    const install = createInstallPrompt(page);
    const heard = vi.fn();
    install.subscribe(heard);
    const event = offer();
    page.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(install.read()).toEqual({ canAsk: true, installed: false });
    expect(heard).toHaveBeenCalledTimes(1);
  });

  it('is left to the browser once the user is in the app: its own banner shows', () => {
    vi.mocked(isFirstVisit).mockReturnValue(false);
    const page = new EventTarget();
    const install = createInstallPrompt(page);
    const event = offer();
    page.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    expect(install.read().canAsk).toBe(false);
  });

  it('can be used once: asking opens the dialog and gives the offer up', async () => {
    const page = new EventTarget();
    const install = createInstallPrompt(page);
    const event = offer();
    page.dispatchEvent(event);
    await install.ask();
    expect(event.prompt).toHaveBeenCalledTimes(1);
    expect(install.read().canAsk).toBe(false);
    await install.ask();
    expect(event.prompt).toHaveBeenCalledTimes(1);
  });

  it('gives the offer up when the dialog fails to open, and does not throw', async () => {
    const page = new EventTarget();
    const install = createInstallPrompt(page);
    page.dispatchEvent(offer(vi.fn(() => Promise.reject(new Error('already used')))));
    await expect(install.ask()).resolves.toBeUndefined();
    expect(install.read().canAsk).toBe(false);
  });

  it('knows that the app was installed, and has no offer left then', () => {
    const page = new EventTarget();
    const install = createInstallPrompt(page);
    page.dispatchEvent(offer());
    page.dispatchEvent(new Event('appinstalled'));
    expect(install.read()).toEqual({ canAsk: false, installed: true });
  });

  it('does nothing in the build, which has no window', async () => {
    const install = createInstallPrompt(undefined);
    await install.ask();
    expect(install.read()).toEqual({ canAsk: false, installed: false });
  });
});
