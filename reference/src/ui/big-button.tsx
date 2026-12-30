import { cn } from 'cn';
import type { ComponentProps } from 'react';
import { Button } from '@/components/ui/button';
import { TAP_TARGET } from './const/tap-target';

/**
 * The one big button: a screen's primary action, at the bottom, in thumb reach, 56px tall and
 * as wide as its container. Also the buttons of a confirmation sheet. A `Button` of size `xl`,
 * so its look is a variant like any other, not a class that overrides one. Where it leads to a
 * screen it is rendered as a link (`render={<Link to="/items/new" />}`), which the `button` rule
 * in src/css/index.css doesn't reach: so it carries the tap rules itself.
 */
export function BigButton({ className, ...props }: Omit<ComponentProps<typeof Button>, 'size'>) {
  return <Button size="xl" className={cn('w-full', TAP_TARGET, className)} {...props} />;
}
