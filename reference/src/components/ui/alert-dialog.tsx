import * as AlertDialogPrimitive from '@ui-sdk/react/alert-dialog';
import { cn } from 'cn';
import type * as React from 'react';

import { Button } from '@/components/ui/button';

function AlertDialog({ ...props }: React.ComponentProps<typeof AlertDialogPrimitive.AlertDialog>) {
  return <AlertDialogPrimitive.AlertDialog {...props} />;
}

function AlertDialogTrigger({
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.AlertDialogTrigger>) {
  return <AlertDialogPrimitive.AlertDialogTrigger {...props} />;
}

function AlertDialogOverlay({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.AlertDialogBackdrop>) {
  return (
    <AlertDialogPrimitive.AlertDialogBackdrop
      className={cn(
        'fixed inset-0 isolate z-50 bg-black/10 duration-100 supports-backdrop-filter:backdrop-blur-xs data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0 data-closed:fill-mode-forwards',
        className,
      )}
      {...props}
    />
  );
}

/**
 * A local change to the generated component: on phones the alert dialog is a sheet that rises
 * from the bottom, where the thumb is; from md up it is the centered dialog shadcn ships. Only
 * the placement differs, so it stays one alert dialog with its focus trap and its role. What
 * moves, the slide and the zoom, is `motion-safe:`; with Reduce Motion on both only fade.
 */
function AlertDialogContent({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.AlertDialogContent>) {
  return (
    <>
      <AlertDialogOverlay />
      <AlertDialogPrimitive.AlertDialogContent
        className={cn(
          'group/alert-dialog-content fixed z-50 m-0 grid w-full gap-4 bg-popover p-4 text-popover-foreground duration-200 outline-none data-open:animate-in data-closed:animate-out data-closed:fill-mode-forwards',
          'max-md:inset-x-0 max-md:top-auto max-md:bottom-0 max-md:max-w-none max-md:rounded-t-xl max-md:border-t max-md:pb-[max(1rem,env(safe-area-inset-bottom))] motion-safe:max-md:data-open:slide-in-from-bottom motion-safe:max-md:data-closed:slide-out-to-bottom motion-reduce:data-open:fade-in-0 motion-reduce:data-closed:fade-out-0',
          'md:top-1/2 md:left-1/2 md:max-w-sm md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-xl md:ring-1 md:ring-foreground/10 md:duration-100 md:data-open:fade-in-0 motion-safe:md:data-open:zoom-in-95 md:data-closed:fade-out-0 motion-safe:md:data-closed:zoom-out-95',
          className,
        )}
        {...props}
      />
    </>
  );
}

function AlertDialogHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div data-slot="alert-dialog-header" className={cn('grid gap-1.5', className)} {...props} />
  );
}

/** The answers: side by side and equally wide on a phone's sheet, at the end of the row from md up. */
function AlertDialogFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="alert-dialog-footer"
      className={cn('flex gap-2 *:min-w-0 *:flex-1 md:justify-end md:*:flex-none', className)}
      {...props}
    />
  );
}

function AlertDialogTitle({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.AlertDialogTitle>) {
  return (
    <AlertDialogPrimitive.AlertDialogTitle
      className={cn('font-heading text-lg font-semibold', className)}
      {...props}
    />
  );
}

function AlertDialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.AlertDialogDescription>) {
  return (
    <AlertDialogPrimitive.AlertDialogDescription
      className={cn(
        'text-sm text-balance text-muted-foreground md:text-pretty *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground',
        className,
      )}
      {...props}
    />
  );
}

/**
 * The answer that acts. It closes the dialog with `returnValue` "confirm"; pass the button to
 * show with `render`, as for `AlertDialogCancel`.
 */
function AlertDialogAction({
  className,
  render = <Button />,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.AlertDialogClose>) {
  return (
    <AlertDialogPrimitive.AlertDialogClose
      value="confirm"
      className={cn(className)}
      render={render}
      {...props}
    />
  );
}

/** The safe answer. First in the footer, so that it gets the focus. */
function AlertDialogCancel({
  className,
  render = <Button variant="outline" />,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.AlertDialogClose>) {
  return (
    <AlertDialogPrimitive.AlertDialogClose className={cn(className)} render={render} {...props} />
  );
}

export {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogOverlay,
  AlertDialogTitle,
  AlertDialogTrigger,
};
