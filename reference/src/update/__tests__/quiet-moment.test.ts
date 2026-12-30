import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OPEN_LAYERS, QUIET_CHECK_MS, QUIET_MS } from '../const';
import { quietMoment } from '../quiet-moment';
import type { QuietDocument } from '../types';

/** A page the test can touch, hide and open a sheet over, and a wait for its quiet moment. */
function setup(options: { snoozedUntil?: number; inTask?: () => boolean } = {}) {
  const win = new EventTarget();
  const visibility = vi.fn(() => 'visible');
  const openLayer = vi.fn((_selectors: string): unknown => null);
  const doc: QuietDocument = {
    get visibilityState() {
      return visibility();
    },
    querySelector: openLayer,
  };
  const controller = new AbortController();
  const came = vi.fn();
  const inTask = options.inTask ?? (() => false);
  void quietMoment(controller.signal, inTask, options.snoozedUntil, win, doc).then(came);
  return { win, visibility, openLayer, controller, came };
}

describe('quietMoment', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // As in Safari before 17.4, which has no `AbortSignal.any`. The wait once called it and so
    // threw there: the update sheet never opened by itself, and nothing said why.
    vi.spyOn(AbortSignal, 'any').mockImplementation(() => {
      throw new TypeError('AbortSignal.any is not a function');
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('comes once the user has left the app alone for a moment', async () => {
    const { came } = setup();
    await vi.advanceTimersByTimeAsync(QUIET_MS - QUIET_CHECK_MS);
    expect(came).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(QUIET_CHECK_MS);
    expect(came).toHaveBeenCalledOnce();
  });

  it('starts over at each touch', async () => {
    const { win, came } = setup();
    await vi.advanceTimersByTimeAsync(QUIET_MS - QUIET_CHECK_MS);
    win.dispatchEvent(new Event('pointerdown'));
    await vi.advanceTimersByTimeAsync(QUIET_MS - QUIET_CHECK_MS);
    expect(came).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(QUIET_CHECK_MS);
    expect(came).toHaveBeenCalledOnce();
  });

  it('waits while something is open over the page', async () => {
    const { openLayer, came } = setup();
    openLayer.mockReturnValue({});
    await vi.advanceTimersByTimeAsync(QUIET_MS * 3);
    expect(openLayer).toHaveBeenCalledWith(OPEN_LAYERS);
    expect(came).not.toHaveBeenCalled();
    openLayer.mockReturnValue(null);
    await vi.advanceTimersByTimeAsync(QUIET_CHECK_MS);
    expect(came).toHaveBeenCalledOnce();
  });

  it('waits while the screen is a full-screen task', async () => {
    const inTask = vi.fn(() => true);
    const { came } = setup({ inTask });
    await vi.advanceTimersByTimeAsync(QUIET_MS * 3);
    expect(came).not.toHaveBeenCalled();
    inTask.mockReturnValue(false);
    await vi.advanceTimersByTimeAsync(QUIET_CHECK_MS);
    expect(came).toHaveBeenCalledOnce();
  });

  it('waits while the app is not on screen', async () => {
    const { visibility, came } = setup();
    visibility.mockReturnValue('hidden');
    await vi.advanceTimersByTimeAsync(QUIET_MS * 3);
    expect(came).not.toHaveBeenCalled();
    visibility.mockReturnValue('visible');
    await vi.advanceTimersByTimeAsync(QUIET_CHECK_MS);
    expect(came).toHaveBeenCalledOnce();
  });

  it('waits until the time "Later" put it off to', async () => {
    const { came } = setup({ snoozedUntil: Date.now() + QUIET_MS * 5 });
    await vi.advanceTimersByTimeAsync(QUIET_MS * 5 - QUIET_CHECK_MS);
    expect(came).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(QUIET_CHECK_MS);
    expect(came).toHaveBeenCalledOnce();
  });

  it('never comes once the caller gave up, and leaves no timer behind', async () => {
    const { controller, came } = setup();
    controller.abort();
    expect(vi.getTimerCount()).toBe(0);
    await vi.advanceTimersByTimeAsync(QUIET_MS * 3);
    expect(came).not.toHaveBeenCalled();
  });

  it('does not start for a caller that already gave up', async () => {
    const controller = new AbortController();
    controller.abort();
    const came = vi.fn();
    void quietMoment(controller.signal, () => false, 0, new EventTarget(), {
      visibilityState: 'visible',
      querySelector: () => null,
    }).then(came);
    expect(vi.getTimerCount()).toBe(0);
    await vi.advanceTimersByTimeAsync(QUIET_MS * 3);
    expect(came).not.toHaveBeenCalled();
  });

  it('leaves no timer behind when the moment came', async () => {
    const { controller, came } = setup();
    await vi.advanceTimersByTimeAsync(QUIET_MS);
    expect(came).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
    // giving up afterwards does no harm
    controller.abort();
    expect(came).toHaveBeenCalledOnce();
  });
});
