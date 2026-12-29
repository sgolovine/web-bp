/** The kinds of device that install a web app in their own way. */
export type Device = 'ios' | 'android' | 'desktop';

/** The part of `navigator` that tells them apart. */
export interface DeviceNavigator {
  readonly userAgent: string;
  readonly maxTouchPoints: number;
}

/** The part of `window` that tells whether the page runs as an installed app. */
export interface AppWindow {
  matchMedia(query: string): { readonly matches: boolean };
  /** `standalone` is iOS's own way of telling. */
  readonly navigator: object & { readonly standalone?: boolean };
}
