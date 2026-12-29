import type { LucideIcon } from 'lucide-react';
import type { ConfirmId } from '../../store/types/settings';

/** One of a few values, such as a sort order: radio rows in the phone's menu, a select in the toolbar. */
export interface ChoiceAction {
  kind: 'choice';
  id: string;
  label: string;
  value: string;
  /** A plain array: the select takes no `readonly` one. */
  options: { value: string; label: string }[];
  onChoose(value: string): void;
}

/** Something to do at a tap: a row in the phone's menu, a button in the toolbar. */
export interface CommandAction {
  kind: 'command';
  id: string;
  label: string;
  icon: LucideIcon;
  /** Why it can't be done now. It then takes the label's place: the reason goes into the control. */
  disabledNote?: string;
  /** The question to ask first, unless the user turned it off. */
  confirm?: {
    id: ConfirmId;
    title: string;
    description: string;
    keepLabel: string;
    actLabel: string;
  };
  onAct(): void;
}

/** A screen's secondary action. A screen lists them once, and both sizes draw from that list. */
export type ScreenAction = ChoiceAction | CommandAction;
