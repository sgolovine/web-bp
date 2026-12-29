import { bindAvoidKeyboard } from '@ui-sdk/core';
import { cn } from 'cn';
import { type ReactNode, useEffect, useRef } from 'react';

/**
 * The bar at the bottom of a screen that holds its one primary action, a `BigButton`, in thumb
 * reach. On a screen that scrolls with the page it sticks above the bottom bar; in a
 * full-height page it is the last fixed block. It keeps one height whatever is in it.
 */
export function ActionBar({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  // iOS keeps the layout viewport under the on-screen keyboard, so a bar at the bottom would sit
  // behind it: lift the bar above the keyboard (it gets `data-keyboard` while the keyboard is open).
  useEffect(() => {
    if (ref.current === null) {
      return;
    }
    return bindAvoidKeyboard(ref.current);
  }, []);

  return (
    <div
      ref={ref}
      data-slot="action-bar"
      className={cn(
        // Above the bottom bar, which pads the safe area itself. Where there is no bar (from md
        // up, a full-screen task) --bottom-nav-space is 0 and this bar pads the safe area.
        'sticky bottom-(--bottom-nav-space) z-10 mt-auto shrink-0 bg-background px-4 pt-3 pb-[max(0.75rem,calc(env(safe-area-inset-bottom)-var(--bottom-nav-space)))] data-keyboard:pb-3',
        className,
      )}
    >
      <div className="mx-auto w-full max-w-xl">{children}</div>
    </div>
  );
}
