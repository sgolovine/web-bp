import { CircleEllipsisIcon, HouseIcon, ListChecksIcon, SettingsIcon } from 'lucide-react';
import type { Section } from '../types/sections';

/**
 * The sections, in the order of the bottom bar and the desktop menu. At most five, and the last
 * is the Menu. A new section is a row here, a route under src/routes/_app and a name in `nav`.
 */
export const SECTIONS: readonly Section[] = [
  { id: 'home', to: '/', icon: HouseIcon, title: 'nav.home' },
  {
    id: 'items',
    to: '/items',
    icon: ListChecksIcon,
    title: 'nav.items',
    countLabel: 'nav.itemsOpen',
  },
  {
    id: 'menu',
    to: '/menu',
    icon: CircleEllipsisIcon,
    title: 'nav.menu',
    desktop: { icon: SettingsIcon, title: 'nav.settings' },
  },
];
