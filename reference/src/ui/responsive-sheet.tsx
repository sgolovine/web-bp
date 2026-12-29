import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer';
import { BigButton } from './big-button';
import { DESKTOP } from './const/media';
import { useMediaQuery } from './use-media-query';
import { focusContent } from './util/focus-content';

/**
 * The one sheet: a drawer that rises from the bottom on phones, a centered dialog from md up.
 * Use it for anything that opens over a screen to be read or chosen from. The title stays put
 * and the content scrolls under it when it is too tall.
 */
export function ResponsiveSheet({
  open,
  onOpenChange,
  title,
  description,
  children,
}: {
  open: boolean;
  onOpenChange(open: boolean): void;
  title: string;
  /** What the sheet is for, in a line. Read out, and shown under the title. */
  description: string;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const desktop = useMediaQuery(DESKTOP);
  if (desktop) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        {/* the dialog itself takes the focus, so reading starts at the top */}
        <DialogContent initialFocus="content" className="flex max-h-[calc(100dvh-4rem)] flex-col">
          <DialogHeader className="shrink-0 pr-8">
            <DialogTitle className="text-lg font-semibold">{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          <div className="-mx-4 min-h-0 overflow-y-auto px-4">{children}</div>
        </DialogContent>
      </Dialog>
    );
  }
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent onOpenAutoFocus={focusContent}>
        <DrawerHeader>
          <DrawerTitle className="text-lg font-semibold">{title}</DrawerTitle>
          <DrawerDescription>{description}</DrawerDescription>
        </DrawerHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">{children}</div>
        {/* a drag or a tap outside closes it too, but neither is plain to see */}
        <DrawerFooter className="pb-[max(1rem,env(safe-area-inset-bottom))]">
          <DrawerClose asChild>
            <BigButton variant="outline">{t('common.done')}</BigButton>
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
