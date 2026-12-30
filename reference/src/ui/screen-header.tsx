import { ArrowLeftIcon, XIcon } from 'lucide-react';
import { type ReactNode, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';

/**
 * The bar at the top of every screen below a section: the way out, the title, an optional
 * `InfoButton` and room at the end for a status or an action. Focus starts on the way out,
 * since the link that led here is gone.
 */
export function ScreenHeader({
  title,
  leave,
  closeLabel,
  onLeave,
  info,
  children,
}: {
  title: string;
  onLeave(): void;
  /** An `InfoButton` with how this screen works. */
  info?: ReactNode;
  /** What sits at the end of the bar. */
  children?: ReactNode;
} & (
  | {
      /** An arrow, for a screen in the shell. */
      leave: 'back';
      closeLabel?: undefined;
    }
  | {
      /** A cross, for a full-screen task. */
      leave: 'close';
      /** The cross's accessible name, such as "Close new item". */
      closeLabel: string;
    }
)) {
  const { t } = useTranslation();
  const leaveRef = useRef<HTMLButtonElement>(null);
  // without the scroll: a deep link restores its own position
  useEffect(() => leaveRef.current?.focus({ preventScroll: true }), []);
  const LeaveIcon = leave === 'back' ? ArrowLeftIcon : XIcon;
  return (
    <header
      data-slot="screen-header"
      data-leave={leave}
      // On phones it takes the app header's place: it stays at the top and clears the notch
      // itself. From md up a screen in the shell sits below the app's header, which does both.
      // To the sides it does what the app header does (src/ui/app.tsx): out of the body's side
      // padding, with the safe areas in its own.
      className="sticky top-0 z-20 -mr-[env(safe-area-inset-right)] -ml-[env(safe-area-inset-left)] shrink-0 border-b bg-background pt-[env(safe-area-inset-top)] pr-[calc(0.5rem+env(safe-area-inset-right))] pl-[calc(0.5rem+env(safe-area-inset-left))] md:data-[leave=back]:static md:data-[leave=back]:pt-0"
    >
      <div className="flex h-12 items-center gap-1">
        <Button
          ref={leaveRef}
          variant="ghost"
          size="icon"
          className="size-11"
          onClick={onLeave}
          aria-label={leave === 'back' ? t('common.back') : closeLabel}
        >
          <LeaveIcon className="size-5" aria-hidden />
        </Button>
        <h1 className="min-w-0 truncate font-heading text-lg font-semibold">{title}</h1>
        {info}
        <div className="ml-auto flex shrink-0 items-center">{children}</div>
      </div>
    </header>
  );
}
