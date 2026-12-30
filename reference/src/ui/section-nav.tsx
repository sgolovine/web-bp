import { Link } from '@tanstack/react-router';
import { MenuIcon } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
  DrawerTrigger,
} from '@/components/ui/drawer';
import { APP_NAME } from './const/app-name';
import { SECTIONS } from './const/sections';
import { TAP_AREA, TAP_TARGET } from './const/tap-target';
import type { Section, SectionId } from './types/sections';
import { sectionTitle } from './util/sections';

/** How many things wait in a section, for its badge: none for a section left out or at 0. */
type Counts = Partial<Record<SectionId, number>>;

/**
 * A section link is active on its own path and the screens below it, whatever the search:
 * `/items/new` and `/items?show=done` both mark Items, and only `/` marks Home. The router's
 * defaults give the same for links like these, which carry no search of their own. This says it
 * outright, so that it stays true for a link that one day does.
 */
const activeOptions = (section: Section) => ({ exact: section.to === '/', includeSearch: false });

/**
 * The phone's bottom bar of section links. Fixed to the bottom of the screen while the page
 * scrolls under it; from md up the links are in the `SectionMenu`.
 */
export function SectionNav({ counts }: { counts: Counts }) {
  const { t } = useTranslation();
  return (
    <nav
      data-slot="bottom-nav"
      aria-label={t('nav.sections')}
      // The safe area is padding on the bar itself, so its background reaches the screen's edge.
      // No max(): on a phone without an inset the bar is exactly its 4rem row.
      className="fixed inset-x-0 bottom-0 z-30 flex border-t bg-card pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] md:hidden"
    >
      {SECTIONS.map((section) => {
        const count = counts[section.id] ?? 0;
        return (
          <Link
            key={section.id}
            to={section.to}
            activeOptions={activeOptions(section)}
            // No horizontal padding and no minimum width: five links share 320px, 64px each.
            // Pressed, the icon and the label go from muted to the full text color.
            className={`group flex h-(--bottom-nav-height) min-w-0 flex-1 flex-col items-center justify-center gap-1 text-xs font-medium text-muted-foreground outline-none active:text-foreground aria-[current=page]:text-foreground ${TAP_TARGET}`}
          >
            <span className="relative grid h-8 w-14 place-items-center rounded-full transition-colors duration-150 ease-out group-focus-visible:ring-3 group-focus-visible:ring-ring/50 group-aria-[current=page]:bg-primary/22 group-aria-[current=page]:text-primary motion-reduce:transition-none">
              <section.icon className="size-6" aria-hidden />
              {count > 0 && (
                <Badge className="absolute -top-1 left-8 h-4 min-w-4 px-1 text-[10px]" aria-hidden>
                  {count}
                </Badge>
              )}
            </span>
            {t(section.title)}
            {/* a badge never stands without words */}
            {count > 0 && section.countLabel && (
              <span className="sr-only">{t(section.countLabel, { count })}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

/**
 * From md up: the menu button in the header, opening the section links in a drawer from the
 * left. Following a link closes it.
 */
export function SectionMenu({ counts }: { counts: Counts }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <Drawer direction="left" open={open} onOpenChange={setOpen}>
      <DrawerTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          // drawn at 32px to sit in the header's line; a finger on a tablet gets 48px
          className={`-ml-2 self-center ${TAP_AREA}`}
          aria-label={t('nav.sections')}
        >
          <MenuIcon className="size-5" aria-hidden />
        </Button>
      </DrawerTrigger>
      <DrawerContent className="pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="flex flex-col gap-0.5 px-5 pb-4">
          <DrawerTitle className="text-2xl font-semibold text-primary">{APP_NAME}</DrawerTitle>
          <DrawerDescription className="sr-only">{t('nav.choose')}</DrawerDescription>
        </div>
        <nav
          aria-label={t('nav.sections')}
          className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-3"
        >
          {SECTIONS.map((section) => {
            const count = counts[section.id] ?? 0;
            const Icon = section.desktop?.icon ?? section.icon;
            return (
              <Link
                key={section.id}
                to={section.to}
                activeOptions={activeOptions(section)}
                onClick={() => setOpen(false)}
                // Tailwind's hover: only applies where the pointer can hover, so a tap leaves no wash
                // behind; active: is what a finger on a tablet gets
                className={`group flex h-11 shrink-0 items-center gap-3 rounded-full px-3 text-[0.9375rem] font-medium text-muted-foreground transition-colors duration-150 ease-out outline-none hover:bg-foreground/6 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 active:bg-foreground/6 active:text-foreground aria-[current=page]:bg-primary/22 aria-[current=page]:text-foreground motion-reduce:transition-none ${TAP_TARGET}`}
              >
                <Icon className="size-5 group-aria-[current=page]:text-primary" aria-hidden />
                {sectionTitle(t, section, true)}
                {count > 0 && section.countLabel && (
                  <>
                    <Badge variant="secondary" className="ml-auto" aria-hidden>
                      {count}
                    </Badge>
                    <span className="sr-only">{t(section.countLabel, { count })}</span>
                  </>
                )}
              </Link>
            );
          })}
        </nav>
      </DrawerContent>
    </Drawer>
  );
}
