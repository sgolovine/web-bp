import { type ReactNode, useState } from 'react';
import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/toast';
import { KEY_PREFIX } from '../store/const/storage-keys';
import { seedItems } from '../store/dev-seed';
import { resetPersistentStorageRequest } from '../store/util/persist';
import { PREVIEW_UPDATING_MS, SEED_COUNTS, UPDATE_PREVIEWS } from './const/dev-tools';
import { DevLayers } from './dev-layers';
import { UpdateSheet } from './update-sheet';
import { useApp } from './use-app';

/**
 * Developer tools for testing on a real device, at `/menu/dev`: fill or empty the list, start
 * over as a new user, check how sheets stack, and look at the update sheet in each of its
 * states. In every build, once turned on under Info in the Menu; the route loads this file
 * only when it opens.
 */
export function DevTools() {
  const { items, replaceItems } = useApp();
  // Which state the update sheet shows, and how many times it was opened: each opening is a
  // new sheet, so that one left on "Updating…" doesn't come back that way.
  const [preview, setPreview] = useState({ state: UPDATE_PREVIEWS[0], opened: 0 });
  const [previewOpen, setPreviewOpen] = useState(false);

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

      <Tool
        title="Update sheet"
        note="Each state of the sheet a user can meet. Nothing here updates the app or is saved."
      >
        <div className="grid grid-cols-2 gap-2">
          {UPDATE_PREVIEWS.map((state) => (
            <Button
              key={state.label}
              variant="outline"
              onClick={() => {
                setPreview(({ opened }) => ({ state, opened: opened + 1 }));
                setPreviewOpen(true);
              }}
            >
              {state.label}
            </Button>
          ))}
        </div>
        <UpdateSheet
          key={preview.opened}
          open={previewOpen}
          current={preview.state.current}
          news={preview.state.news}
          // the real one ends in a reload; this one shows "Updating…" for a moment and closes
          onUpdate={
            preview.state.installed
              ? undefined
              : () => window.setTimeout(() => setPreviewOpen(false), PREVIEW_UPDATING_MS)
          }
          onClose={() => setPreviewOpen(false)}
        />
      </Tool>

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
