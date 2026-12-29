import { cn } from 'cn';
import * as React from 'react';
import { Drawer as DrawerPrimitive } from 'vaul';

/**
 * A vaul drawer. vaul portals into the page, but UI SDK dialogs live in the browser's top
 * layer, where nothing with a `z-index` can reach: a drawer opened from a dialog would sit
 * under it. So the drawer renders into a wrapper of its own, a `popover="manual"` element,
 * shown in the top layer while the drawer is open and until its slide-out ends (Radix unmounts
 * the drawer then, emptying the wrapper). The top layer stacks in opening order: the drawer is
 * above whatever was open before it, and a UI SDK popup opened from inside it (a confirmation)
 * is above it in turn. Escape closes the drawer even from such a popup: Radix takes the key
 * first.
 *
 * Render what a drawer opens inside its content, and a drawer opened from a dialog inside that
 * dialog's content. Mounted apart they stack right and don't work: a modal dialog makes a
 * drawer outside it inert, and Radix turns presses off for everything outside the drawer
 * (`pointer-events` on `body`), a dialog included.
 *
 * Not `bindPersistentLayer`, the UI SDK's way for another package's overlays: it is for what
 * stays usable under everything (toasts, a chat). Tried on the drawer, a press inside it no
 * longer dismissed anything, so pressing outside a confirmation opened from the drawer didn't
 * answer it. The Layers bench on the dev tools page (src/ui/dev-layers.tsx) shows both orders.
 *
 * Focus moves into the drawer as it opens (vaul leaves it on the trigger by default, to keep an
 * input in the drawer from raising the iOS keyboard): without that a keyboard or screen-reader
 * user is still on the page under the sheet.
 */
function Drawer({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  autoFocus = true,
  ...props
}: React.ComponentProps<typeof DrawerPrimitive.Root>) {
  const [layer, setLayer] = React.useState<HTMLDivElement | null>(null);
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen);
  const open = openProp ?? uncontrolledOpen;

  React.useLayoutEffect(() => {
    if (!layer) {
      return;
    }
    // Shown while it has children, not while `open`: vaul's onAnimationEnd doesn't fire when
    // the parent closes the drawer by changing `open`, and hiding at once cuts the slide-out.
    const sync = () => {
      const shown = open || layer.childElementCount > 0;
      if (shown && !layer.matches(':popover-open')) {
        layer.showPopover();
      }
      if (!shown && layer.matches(':popover-open')) {
        layer.hidePopover();
      }
    };
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(layer, { childList: true });
    return () => observer.disconnect();
  }, [layer, open]);

  return (
    <>
      {/* no popover box of its own: the drawer inside keeps its own fixed position */}
      <div
        ref={setLayer}
        popover="manual"
        className="inset-auto m-0 size-0 overflow-visible border-0 bg-transparent p-0"
      />
      <DrawerPrimitive.Root
        data-slot="drawer"
        open={open}
        onOpenChange={(next) => {
          setUncontrolledOpen(next);
          onOpenChange?.(next);
        }}
        container={layer}
        autoFocus={autoFocus}
        {...props}
      />
    </>
  );
}

function DrawerTrigger({ ...props }: React.ComponentProps<typeof DrawerPrimitive.Trigger>) {
  return <DrawerPrimitive.Trigger data-slot="drawer-trigger" {...props} />;
}

function DrawerClose({ ...props }: React.ComponentProps<typeof DrawerPrimitive.Close>) {
  return <DrawerPrimitive.Close data-slot="drawer-close" {...props} />;
}

function DrawerOverlay({
  className,
  ...props
}: React.ComponentProps<typeof DrawerPrimitive.Overlay>) {
  return (
    <DrawerPrimitive.Overlay
      data-slot="drawer-overlay"
      className={cn(
        'fixed inset-0 z-50 bg-black/10 select-none supports-backdrop-filter:backdrop-blur-xs',
        className,
      )}
      {...props}
    />
  );
}

/**
 * The drawer's panel, over a dimmed page. A bottom drawer gets a grab handle and stops 6rem
 * short of the top (in `dvh`, so it doesn't hide under the browser's bars); a side drawer runs
 * the full height. Put `data-vaul-no-drag` on anything inside that takes its own drags.
 */
function DrawerContent({
  className,
  children,
  ...props
}: React.ComponentProps<typeof DrawerPrimitive.Content>) {
  return (
    <DrawerPrimitive.Portal>
      <DrawerOverlay />
      <DrawerPrimitive.Content
        data-slot="drawer-content"
        className={cn(
          'group/drawer-content fixed z-50 flex min-h-0 flex-col overflow-hidden overscroll-contain bg-popover text-sm text-popover-foreground outline-none',
          'data-[vaul-drawer-direction=bottom]:inset-x-0 data-[vaul-drawer-direction=bottom]:bottom-0 data-[vaul-drawer-direction=bottom]:max-h-[calc(100dvh-6rem)] data-[vaul-drawer-direction=bottom]:rounded-t-xl data-[vaul-drawer-direction=bottom]:border-t',
          'data-[vaul-drawer-direction=top]:inset-x-0 data-[vaul-drawer-direction=top]:top-0 data-[vaul-drawer-direction=top]:max-h-[calc(100dvh-6rem)] data-[vaul-drawer-direction=top]:rounded-b-xl data-[vaul-drawer-direction=top]:border-b',
          'data-[vaul-drawer-direction=left]:inset-y-0 data-[vaul-drawer-direction=left]:left-0 data-[vaul-drawer-direction=left]:w-3/4 data-[vaul-drawer-direction=left]:rounded-r-xl data-[vaul-drawer-direction=left]:border-r data-[vaul-drawer-direction=left]:sm:max-w-xs',
          'data-[vaul-drawer-direction=right]:inset-y-0 data-[vaul-drawer-direction=right]:right-0 data-[vaul-drawer-direction=right]:w-3/4 data-[vaul-drawer-direction=right]:rounded-l-xl data-[vaul-drawer-direction=right]:border-l data-[vaul-drawer-direction=right]:sm:max-w-xs',
          className,
        )}
        {...props}
      >
        <div
          aria-hidden
          className="mx-auto mt-3 hidden h-1.5 w-12 shrink-0 rounded-full bg-border group-data-[vaul-drawer-direction=bottom]/drawer-content:block"
        />
        {children}
      </DrawerPrimitive.Content>
    </DrawerPrimitive.Portal>
  );
}

function DrawerHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="drawer-header"
      className={cn('flex shrink-0 flex-col gap-0.5 p-4 pb-0 text-left', className)}
      {...props}
    />
  );
}

function DrawerFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="drawer-footer"
      className={cn('mt-auto flex shrink-0 flex-col gap-2 p-4 pt-0', className)}
      {...props}
    />
  );
}

function DrawerTitle({ className, ...props }: React.ComponentProps<typeof DrawerPrimitive.Title>) {
  return (
    <DrawerPrimitive.Title
      data-slot="drawer-title"
      className={cn('font-heading text-base font-medium text-foreground', className)}
      {...props}
    />
  );
}

function DrawerDescription({
  className,
  ...props
}: React.ComponentProps<typeof DrawerPrimitive.Description>) {
  return (
    <DrawerPrimitive.Description
      data-slot="drawer-description"
      className={cn('text-sm text-balance text-muted-foreground', className)}
      {...props}
    />
  );
}

export {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
};
