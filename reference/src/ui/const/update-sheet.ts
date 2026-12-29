import type { ParseKeys } from 'i18next';
import { type LucideIcon, SparklesIcon, TrendingUpIcon, WrenchIcon } from 'lucide-react';
import type { NoteKind } from '../../update/types';

/** How each kind of note looks, and its heading. */
export const NOTE_STYLES = {
  new: { heading: 'update.new', icon: SparklesIcon, className: 'text-primary' },
  improved: { heading: 'update.improved', icon: TrendingUpIcon, className: 'text-success' },
  fixed: { heading: 'update.fixed', icon: WrenchIcon, className: 'text-muted-foreground' },
} as const satisfies Readonly<
  Record<NoteKind, { heading: ParseKeys; icon: LucideIcon; className: string }>
>;
