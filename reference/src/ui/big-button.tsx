import { cn } from 'cn';
import type { ComponentProps } from 'react';
import { Button } from '@/components/ui/button';

/**
 * The one big button: a screen's primary action, at the bottom, in thumb reach, 56px tall and
 * as wide as its container. Also the buttons of a confirmation sheet. A `Button` of size `xl`,
 * so its look is a variant like any other, not a class that overrides one.
 */
export function BigButton({ className, ...props }: Omit<ComponentProps<typeof Button>, 'size'>) {
  return <Button size="xl" className={cn('w-full', className)} {...props} />;
}
