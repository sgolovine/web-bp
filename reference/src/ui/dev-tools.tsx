import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/toast';
import { KEY_PREFIX } from '../store/const/storage-keys';
import { seedItems } from '../store/dev-seed';
import { resetPersistentStorageRequest } from '../store/util/persist';
import { SEED_COUNTS } from './const/dev-tools';
import { DevLayers } from './dev-layers';
import { useApp } from './use-app';

/**
 * Developer tools for testing on a real device, at `/menu/dev`: fill or empty the list, start
 * over as a new user, and check how sheets stack. In every build, once turned on under Info in
 * the Menu; the route loads this file only when it opens.
 */
export function DevTools() {
  const { items, replaceItems } = useApp();

  const startOver = () => {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith(KEY_PREFIX)) {
        localStorage.removeItem(key);
      }
    }
    resetPersistentStorageRequest();
    // a full load, so that nothing in memory is saved again: it opens on the first-visit page
    window.location.assign('/');
  };

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-4 p-4 md:py-6">
      <Tool
        title="Items"
        note={`${items.length.toLocaleString()} saved. Sample items replace the list.`}
      >
        <div className="grid grid-cols-3 gap-2">
          {SEED_COUNTS.map((count) => (
            <Button
              key={count}
              variant="outline"
              onClick={() => {
                replaceItems(seedItems(count));
                toast.success(`${count.toLocaleString()} sample items`);
              }}
            >
              {count.toLocaleString()}
            </Button>
          ))}
        </div>
        <Button variant="outline" onClick={() => replaceItems([])}>
          Empty the list
        </Button>
      </Tool>

      <Tool
        title="Layers"
        note="Three sheets, each opened from inside the last. Each must come up above the one before."
      >
        <DevLayers />
      </Tool>

      {/* PLACE(updates), previews: the update sheet's states go here, a `Tool` of buttons. */}

      <Tool
        title="Start over"
        note="Deletes everything the app saved in this browser and opens the first-visit page."
      >
        <Button variant="destructive" onClick={startOver}>
          Delete everything
        </Button>
      </Tool>
    </div>
  );
}

/** One tool: what it is for, over its buttons. */
function Tool({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-xl border bg-card p-4">
      <div className="flex flex-col gap-1">
        <h2 className="font-heading font-semibold">{title}</h2>
        <p className="text-sm text-muted-foreground">{note}</p>
      </div>
      {children}
    </section>
  );
}
