import { type ComponentType, lazy, type ReactNode, Suspense, useEffect, useState } from 'react';
// here, not only in the page: the browser's install offer can come before the page has loaded
import '../install-prompt';
import { markStarted } from '../store/started';
import { isFirstVisit } from './util/first-visit';

/** Takes the page's place when it can't be loaded: straight into the app. */
function StartAtOnce({ onStart }: { onStart(): void }) {
  useEffect(onStart, [onStart]);
  return null;
}

/**
 * A chunk of its own, so that users who are past it never download it. A failed load (offline,
 * or a deploy replaced the file) must not leave a blank page: it falls through to the app.
 */
const Landing = lazy<ComponentType<{ onStart(): void }>>(() =>
  import('./landing/landing').catch(() => ({ default: StartAtOnce })),
);

/**
 * The first-visit page in place of the app (`children`), on any URL, until the user starts.
 * Nothing of the app mounts before that: it could save, and any save makes this a browser that
 * has used the app.
 */
export function FirstVisit({ children }: { children: ReactNode }) {
  const [waiting, setWaiting] = useState(isFirstVisit);
  if (!waiting) {
    return children;
  }
  return (
    <Suspense fallback={null}>
      <Landing
        onStart={() => {
          markStarted();
          setWaiting(false);
        }}
      />
    </Suspense>
  );
}
