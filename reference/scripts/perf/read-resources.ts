import type { Page } from 'playwright';

/** What the page holds now: its DOM nodes and the JavaScript it has loaded, in bytes. */
export function readResources(page: Page): Promise<Record<string, number>> {
  return page.evaluate(() => ({
    nodes: document.querySelectorAll('*').length,
    jsBytes: (performance.getEntriesByType('resource') as PerformanceResourceTiming[])
      .filter((entry) => entry.name.endsWith('.js'))
      .reduce((sum, entry) => sum + entry.decodedBodySize, 0),
  }));
}
