import { type ReactNode, useState } from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { BigButton } from './big-button';
import { DESKTOP } from './const/media';
import { useMediaQuery } from './use-media-query';

/**
 * The question before an action that can't be undone. Never `window.confirm()`: it can't be
 * styled, it blocks the page, and an installed iOS app shows it with the site's address.
 *
 * Put a `ConfirmTrigger` and a `ConfirmSheet` inside, or control it with `open` when something
 * other than a button asks (a switch, the way out of a screen).
 */
export function Confirm({
  open: openProp,
  onOpenChange,
  children,
}: {
  open?: boolean;
  onOpenChange?(open: boolean): void;
  children: ReactNode;
}) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const change = (next: boolean) => {
    setUncontrolledOpen(next);
    onOpenChange?.(next);
  };
  return (
    <AlertDialog
      open={openProp ?? uncontrolledOpen}
      onOpenChange={change}
      // An alert dialog stays open on a tap outside it: here that tap means the safe answer.
      onDismissAttempt={(details) => {
        if (details.reason === 'outside-press') {
          change(false);
        }
      }}
    >
      {children}
    </AlertDialog>
  );
}

/**
 * What a confirmation shows: one sentence, and two buttons. On phones it rises from the bottom
 * as a sheet with big buttons, in thumb reach; from md up it is a centered dialog. Both are the
 * same alert dialog (`AlertDialogContent` places it), so focus is held and a screen reader
 * hears a question. The safe answer comes first and so gets the focus.
 */
export function ConfirmSheet({
  title,
  description,
  keepLabel,
  actLabel,
  destructive = false,
  onAct,
}: {
  /** The question, such as "Delete this item?". */
  title: string;
  /** What happens, in one sentence. */
  description: string;
  /** The safe answer, such as "Keep it". */
  keepLabel: string;
  /** The answer that acts, such as "Delete". */
  actLabel: string;
  /** Whether acting loses something. */
  destructive?: boolean;
  onAct(): void;
}) {
  const desktop = useMediaQuery(DESKTOP);
  const Answer = desktop ? Button : BigButton;
  return (
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>{title}</AlertDialogTitle>
        <AlertDialogDescription>{description}</AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel render={<Answer variant="outline" />}>{keepLabel}</AlertDialogCancel>
        <AlertDialogAction
          render={<Answer variant={destructive ? 'destructive' : 'default'} />}
          onClick={onAct}
        >
          {actLabel}
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  );
}
