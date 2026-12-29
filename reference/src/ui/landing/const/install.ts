import type { ParseKeys } from 'i18next';
import type { Device } from '../../types/device';

/** The devices, in the order their install steps are listed. */
export const DEVICES: readonly Device[] = ['ios', 'android', 'desktop'];

/** The keys of each device's name and of how to install on it by hand. */
export const INSTALL_WORDS = {
  ios: { name: 'landing.install.ios.name', steps: 'landing.install.ios.steps' },
  android: { name: 'landing.install.android.name', steps: 'landing.install.android.steps' },
  desktop: { name: 'landing.install.desktop.name', steps: 'landing.install.desktop.steps' },
} as const satisfies Record<Device, { name: ParseKeys; steps: ParseKeys }>;
