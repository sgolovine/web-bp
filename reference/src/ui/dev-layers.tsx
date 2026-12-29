import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer';
import { Confirm, ConfirmSheet } from './confirm';
import { focusContent } from './util/focus-content';

/**
 * A bench for the one thing about sheets that breaks without a sign: how they stack. A UI SDK
 * dialog is in the browser's top layer and a vaul drawer is not, unless its wrapper puts it
 * there (`components/ui/drawer.tsx`). Each button opens three layers, one from inside the
 * other, and each must come up above the last. Open it after any change to either component.
 */
export function DevLayers() {
  const [first, setFirst] = useState<'dialog' | 'drawer' | null>(null);
  return (
    <div className="grid grid-cols-2 gap-2">
      <Button variant="outline" onClick={() => setFirst('dialog')}>
        Dialog first
      </Button>
      <Button variant="outline" onClick={() => setFirst('drawer')}>
        Drawer first
      </Button>
      <DialogFirst open={first === 'dialog'} onOpenChange={() => setFirst(null)} />
      <DrawerFirst open={first === 'drawer'} onOpenChange={() => setFirst(null)} />
    </div>
  );
}

/** A dialog, a drawer opened from it, and a confirmation opened from the drawer. */
function DialogFirst({ open, onOpenChange }: { open: boolean; onOpenChange(open: boolean): void }) {
  const [drawer, setDrawer] = useState(false);
  const [asking, setAsking] = useState(false);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>1. A dialog</DialogTitle>
          <DialogDescription>The drawer it opens must come up above it.</DialogDescription>
        </DialogHeader>
        <Button onClick={() => setDrawer(true)}>Open a drawer</Button>
        <Drawer open={drawer} onOpenChange={setDrawer}>
          <DrawerContent onOpenAutoFocus={focusContent}>
            <DrawerHeader>
              <DrawerTitle>2. A drawer</DrawerTitle>
              <DrawerDescription>
                Above the dialog. Its confirmation must come up above both.
              </DrawerDescription>
            </DrawerHeader>
            <div className="p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <Button className="w-full" onClick={() => setAsking(true)}>
                Open a confirmation
              </Button>
            </div>
            <Confirm open={asking} onOpenChange={setAsking}>
              <ConfirmSheet
                title="3. A confirmation"
                description="Above the drawer and the dialog. Either answer closes only this."
                keepLabel="Keep"
                actLabel="Act"
                onAct={() => undefined}
              />
            </Confirm>
          </DrawerContent>
        </Drawer>
      </DialogContent>
    </Dialog>
  );
}

/** A drawer, a dialog opened from it, and a drawer opened from the dialog. */
function DrawerFirst({ open, onOpenChange }: { open: boolean; onOpenChange(open: boolean): void }) {
  const [dialog, setDialog] = useState(false);
  const [second, setSecond] = useState(false);
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent onOpenAutoFocus={focusContent}>
        <DrawerHeader>
          <DrawerTitle>1. A drawer</DrawerTitle>
          <DrawerDescription>The dialog it opens must come up above it.</DrawerDescription>
        </DrawerHeader>
        <div className="p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <Button className="w-full" onClick={() => setDialog(true)}>
            Open a dialog
          </Button>
        </div>
        <Dialog open={dialog} onOpenChange={setDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>2. A dialog</DialogTitle>
              <DialogDescription>
                Above the drawer. Its drawer must come up above both.
              </DialogDescription>
            </DialogHeader>
            <Button onClick={() => setSecond(true)}>Open a drawer</Button>
            <Drawer open={second} onOpenChange={setSecond}>
              <DrawerContent onOpenAutoFocus={focusContent}>
                <DrawerHeader className="pb-[max(1.5rem,env(safe-area-inset-bottom))]">
                  <DrawerTitle>3. A drawer</DrawerTitle>
                  <DrawerDescription>Above the dialog and the first drawer.</DrawerDescription>
                </DrawerHeader>
              </DrawerContent>
            </Drawer>
          </DialogContent>
        </Dialog>
      </DrawerContent>
    </Drawer>
  );
}
