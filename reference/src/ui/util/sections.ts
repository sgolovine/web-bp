import type { TFunction } from 'i18next';
import { SECTIONS } from '../const/sections';
import type { Section } from '../types/sections';

/** The section a path belongs to: its hub or a screen below it. Home for anything else. */
export function sectionOfPath(pathname: string): Section {
  const below = SECTIONS.find(
    (section) =>
      section.to !== '/' && (pathname === section.to || pathname.startsWith(`${section.to}/`)),
  );
  return below ?? SECTIONS[0];
}

/** Whether a path is a screen below a section (`/menu/info`), which has a `ScreenHeader` of its own. */
export const isBelowSection = (pathname: string): boolean =>
  pathname.replace(/\/$/, '') !== sectionOfPath(pathname).to.replace(/\/$/, '');

/** A section's name on screen: the Menu is called Settings from md up. */
export const sectionTitle = (t: TFunction, section: Section, desktop: boolean): string =>
  t((desktop && section.desktop?.title) || section.title);
