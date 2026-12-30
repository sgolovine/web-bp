import { Link, type LinkProps } from '@tanstack/react-router';
import { Button } from '@ui-sdk/react/button';
import { cn } from 'cn';
import { ChevronRightIcon, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Switch } from '@/components/ui/switch';
import { TAP_TARGET } from './const/tap-target';

/**
 * The look of every list in the app: full-width rows with a line between them, from edge to
 * edge on phones, a card in the middle from md up. No border around content on a phone: the
 * screen's own edges are frame enough.
 */
const ROWS = 'divide-y border-b bg-card md:overflow-hidden md:rounded-xl md:border';

/**
 * What a row that is a link or a button shares: at least 56px tall, the whole row the target,
 * and a tap target like any control, so a long press on a link row brings up no preview.
 */
const ROW = `flex min-h-14 w-full min-w-0 items-center gap-3 px-4 py-2 text-left transition-colors outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset active:bg-accent ${TAP_TARGET}`;

/** The links from a hub to the screens below it, a row each. */
export function HubLinks({
  label,
  children,
}: {
  /** The links' accessible name, such as "More in Items". */
  label: string;
  children: ReactNode;
}) {
  return (
    <nav aria-label={label} className={cn(ROWS, 'mx-auto w-full max-w-xl')}>
      {children}
    </nav>
  );
}

/** One screen below a hub: its name, what is happening there now, and a dot when it needs the user. */
export function HubLink({
  icon: Icon,
  label,
  status,
  needsYou = false,
  ...link
}: Pick<LinkProps, 'to' | 'search' | 'params'> & {
  icon: LucideIcon;
  label: string;
  /** A few live words, such as "3 to do"; a dot never stands without them. */
  status: string;
  needsYou?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <Link {...link} className={ROW}>
      <Icon className="size-5 shrink-0 text-primary" aria-hidden />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-semibold">{label}</span>
        <span
          className={cn(
            'truncate text-xs',
            needsYou ? 'font-semibold text-primary' : 'text-muted-foreground',
          )}
        >
          {status}
        </span>
      </span>
      {needsYou && (
        <>
          <span className="size-2 shrink-0 rounded-full bg-primary" aria-hidden />
          <span className="sr-only">{t('common.needsYou')}</span>
        </>
      )}
      <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
    </Link>
  );
}

/** A group of settings under a heading. */
export function SettingsGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="mx-auto w-full max-w-xl pt-4">
      <h2 className="px-4 pb-2 font-heading text-base font-semibold">{title}</h2>
      <div className={cn(ROWS, 'border-t')}>{children}</div>
    </section>
  );
}

/** A setting that is on or off: the whole row is the switch's label, so a tap anywhere on it counts. */
export function SwitchRow({
  label,
  note,
  checked,
  onCheckedChange,
}: {
  label: string;
  /** A few words on what it covers. */
  note: string;
  checked: boolean;
  onCheckedChange(checked: boolean): void;
}) {
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: the Switch inside is the control
    <label
      className={`flex min-h-16 cursor-pointer items-center gap-3 px-4 py-2 transition-colors hover:bg-accent ${TAP_TARGET}`}
    >
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-semibold">{label}</span>
        <span className="text-xs text-muted-foreground">{note}</span>
      </span>
      <Switch checked={checked} onCheckedChange={onCheckedChange} />
    </label>
  );
}

/** A row that does something at a tap: the whole row is the button. */
export function ActionRow({
  label,
  note,
  disabled,
  onClick,
}: {
  label: string;
  /** What it does, or how it went: a change is read out. */
  note: string;
  disabled?: boolean;
  onClick(): void;
}) {
  return (
    // the unstyled button: a row is not a `Button` with its variants undone
    <Button
      disabled={disabled}
      // still reachable, so that a screen reader finds the note that says why
      focusableWhenDisabled
      onClick={onClick}
      className={cn(ROW, 'min-h-16 aria-disabled:opacity-50')}
    >
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-semibold tabular-nums">{label}</span>
        <span className="text-xs text-muted-foreground" aria-live="polite">
          {note}
        </span>
      </span>
      <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
    </Button>
  );
}

/** A row that only shows a fact, such as the version. */
export function FactRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-h-14 items-center gap-3 px-4 py-2">
      <span className="flex-1 font-semibold">{label}</span>
      <span className="text-sm text-muted-foreground tabular-nums">{value}</span>
    </div>
  );
}
