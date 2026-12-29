import type { LinkProps } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { InfoButton } from './info-button';
import { ScreenHeader } from './screen-header';
import { useLeave } from './use-leave';

/**
 * A screen below a section, inside the shell: its `ScreenHeader` (which takes the app header's
 * place on phones) over its content. The bottom bar stays. The page scrolls, not the screen, so
 * the router restores the position by itself.
 */
export function SubScreen({
  title,
  section,
  rulesTitle,
  rules,
  status,
  action,
  children,
}: {
  title: string;
  /** The section to go back to on a deep link. */
  section: NonNullable<LinkProps['to']>;
  /** The info button's name, such as "How confirmations work". */
  rulesTitle: string;
  /** How the screen works, behind an info button: one short line per rule. */
  rules: readonly string[];
  /** A few words at the end of the bar, such as a tally. */
  status?: ReactNode;
  /** One action at the end of the bar, such as Delete. */
  action?: ReactNode;
  children: ReactNode;
}) {
  const leave = useLeave(section);
  return (
    <>
      <ScreenHeader
        title={title}
        leave="back"
        onLeave={leave}
        info={<InfoButton title={rulesTitle} rules={rules} />}
      >
        {/* always there, so that a status that comes and goes moves nothing */}
        <span className="pr-2 text-sm text-muted-foreground tabular-nums">{status}</span>
        {action}
      </ScreenHeader>
      {children}
    </>
  );
}
