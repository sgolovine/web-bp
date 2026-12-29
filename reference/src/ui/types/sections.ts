import type { LinkProps } from '@tanstack/react-router';
import type { ParseKeys } from 'i18next';
import type { LucideIcon } from 'lucide-react';

export type SectionId = 'home' | 'items' | 'menu';

/** A top-level section of the app: one link in the bottom bar and in the desktop menu. */
export interface Section {
  id: SectionId;
  /** Its hub. The links always open this, never the last screen below it. */
  to: NonNullable<LinkProps['to']>;
  icon: LucideIcon;
  /** The key of its name: one short word, five must fit across 320px. */
  title: ParseKeys;
  /** Another icon and name from md up, where the Menu is called Settings. */
  desktop?: { icon: LucideIcon; title: ParseKeys };
  /** The key of the words that go with its count, for a screen reader: a badge never stands without them. */
  countLabel?: 'nav.itemsOpen';
}
