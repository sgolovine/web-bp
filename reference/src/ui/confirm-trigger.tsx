import type { ComponentProps, ReactNode } from 'react';
import { AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import type { ConfirmId } from '../store/types/settings';
import { useAsksFirst } from './use-asks-first';

/**
 * The button that opens the `Confirm` around it, or, with that confirmation turned off in the
 * Menu, acts at once. Every confirmation can be turned off: a new one gets a `ConfirmId`, which
 * gives it a switch on the Confirmations screen, and starts on.
 */
export function ConfirmTrigger({
  confirm,
  onAct,
  disabled,
  focusableWhenDisabled,
  children,
  ...button
}: Omit<ComponentProps<typeof Button>, 'onClick' | 'render' | 'children'> & {
  confirm: ConfirmId;
  /** What the confirmation's own button does too. */
  onAct(): void;
  children: ReactNode;
}) {
  const asksFirst = useAsksFirst(confirm);
  const state = { disabled, focusableWhenDisabled };
  if (!asksFirst) {
    return (
      <Button {...button} {...state} onClick={onAct}>
        {children}
      </Button>
    );
  }
  return (
    <AlertDialogTrigger {...state} render={<Button {...button} />}>
      {children}
    </AlertDialogTrigger>
  );
}
