import type { AppWindow, Device, DeviceNavigator } from '../types/device';

/** Browsers on iOS that are not Safari: the same engine, but no Add to Home Screen in the Share sheet. */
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

/** Safari on an iPhone or iPad: the one browser there that can install the app. */
export const isIosSafari = (browser: DeviceNavigator = navigator): boolean =>
  deviceOf(browser) === 'ios' &&
  browser.userAgent.includes('Safari/') &&
  !OTHER_IOS_BROWSERS.test(browser.userAgent);

/** Whether this is the installed app, not a page in a browser. */
export const isInstalledApp = (view: AppWindow = window): boolean =>
  view.navigator.standalone === true || view.matchMedia('(display-mode: standalone)').matches;
