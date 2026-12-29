import type { BrowserContext, Page } from 'playwright';
import type { Release } from '../../src/update/types.ts';

/** The production build, served as whichever version is live. */
export interface Site {
  /** Where the app opens: a deep link, so every launch also proves the fallback to the shell. */
  readonly url: string;
  /** Puts a new version live, with its releases, newest first. */
  deploy(releases: readonly Release[]): void;
  /** Makes the download of a new version fail, or work again. */
  breakDownloads(broken: boolean): void;
  /** Stops the server, as when the device is offline. Safe to call twice. */
  close(): void;
}

/** What one scenario works with: a site, a browser profile and an open app, all its own. */
export interface Stage {
  readonly site: Site;
  readonly context: BrowserContext;
  readonly page: Page;
}

export interface Scenario {
  /** What must be true, as a sentence: it is printed beside `ok` or `FAIL`. */
  readonly name: string;
  /** Starts in a browser that never used the app, so on the first-visit page. */
  readonly firstVisit?: true;
  run(stage: Stage): Promise<void>;
}
