import { BigButton } from './big-button';
import { errorText } from './util/error-text';

/**
 * What the router shows in place of a route that threw (`defaultErrorComponent` in
 * src/router.tsx): a few words and one button. It can stand where any route stood: inside the
 * app's bars, in place of the whole app, or alone in the document when the root route threw. So
 * it reads no app state, no route, no context and no lazy chunk, and its texts don't need the
 * language gate (`errorText`).
 *
 * The button reloads the page. That gets the new files when a deploy replaced the ones this page
 * was built from, which a second try inside the page would not.
 */
export function ErrorScreen() {
  return (
    <div
      role="alert"
      // fills the space between the bars; alone in the document it is tall enough to sit near
      // the middle of the screen
      className="flex min-h-[70dvh] flex-1 flex-col items-center justify-center gap-6 px-4 py-8 text-center"
    >
      <div className="flex flex-col gap-2">
        <p className="font-heading text-xl font-semibold">{errorText('title')}</p>
        <p className="text-muted-foreground">{errorText('note')}</p>
      </div>
      <BigButton className="max-w-sm" onClick={() => window.location.reload()}>
        {errorText('reload')}
      </BigButton>
    </div>
  );
}
