import type { ParseKeys } from 'i18next';
import { MonitorSmartphoneIcon, MoonIcon, SunIcon } from 'lucide-react';

/** The modes, in the order the Appearance screen lists them: System first, as the default. */
export const MODES = ['system', 'light', 'dark'] as const;

export type Mode = (typeof MODES)[number];

/** The key of each mode's name. */
export const MODE_WORDS = {
  system: 'menu.appearance.system',
  light: 'menu.appearance.light',
  dark: 'menu.appearance.dark',
} as const satisfies Record<Mode, ParseKeys>;

export const MODE_ICONS = {
  system: MonitorSmartphoneIcon,
  light: SunIcon,
  dark: MoonIcon,
} as const;
