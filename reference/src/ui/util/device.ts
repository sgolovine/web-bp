import type { AppWindow, Device, DeviceNavigator } from '../types/device';

/**
 * Browsers and apps on iOS that are not Safari, by the token each adds to the user agent. They
 * run the same engine. Since iOS 16.4 such a browser can offer Add to Home Screen in its own
 * Share menu, if Apple has given it the browser entitlement, and the site then opens as an app
 * whichever browser added it (webkit.org/blog/13878, February 2023). Not known here: which of
 * these offer it today, where each keeps its Share menu, and what an app inside another app
 * (`GSA` is the Google app) does. So the hint, whose words were tried in Safari, stays there.
 */
const OTHER_IOS_BROWSERS = /CriOS|FxiOS|EdgiOS|OPiOS|GSA|DuckDuckGo/;

/** The device in hand. An iPad says it is a Mac, but no Mac has a touch screen. */
export function deviceOf({ userAgent, maxTouchPoints }: DeviceNavigator = navigator): Device {
  if (/iPhone|iPad|iPod/.test(userAgent)) {
    return 'ios';
  }
  if (/Macintosh/.test(userAgent) && maxTouchPoints > 1) {
    return 'ios';
  }
  return /Android/.test(userAgent) ? 'android' : 'desktop';
}

/**
 * Safari on an iPhone or iPad: the browser the install hint is written for. To show the hint in
 * another one, install the app from it on a phone first, then take it off the list above and
 * make the hint's words fit ("…than Safari does").
 */
export const isIosSafari = (browser: DeviceNavigator = navigator): boolean =>
  deviceOf(browser) === 'ios' &&
  browser.userAgent.includes('Safari/') &&
  !OTHER_IOS_BROWSERS.test(browser.userAgent);

/** Whether this is the installed app, not a page in a browser. */
export const isInstalledApp = (view: AppWindow = window): boolean =>
  view.navigator.standalone === true || view.matchMedia('(display-mode: standalone)').matches;
