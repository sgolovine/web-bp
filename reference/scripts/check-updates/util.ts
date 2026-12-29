/**
 * A file of the build as another version: its version number and its asset names differ, as
 * they do between two real builds. Three things change:
 *
 * - the version, wherever it is a whole quoted string, which is how the bundler writes
 *   `import.meta.env.VITE_APP_VERSION`;
 * - every hashed file name (`items-CEuMVEWD.js` becomes `items-CEuMVEWD.v90.0.0.js`), so the
 *   new worker has a precache of its own to fill and the old page's chunks are gone;
 * - the revision of the shell in the worker's precache list. Without it a new version's worker
 *   would be byte for byte the old one, and the browser would find no update.
 */
export function asVersion(text: string, built: string, version: string): string {
  return text
    .replaceAll(new RegExp(`(["'\`])${built.replaceAll('.', '\\.')}\\1`, 'g'), `$1${version}$1`)
    .replaceAll(/-([\w-]{8})\.(js|css|woff2)\b/g, `-$1.v${version}.$2`)
    .replace(/(url:"index\.html",revision:")[^"]*/, `$1${version}`);
}

/** The file of the build that a path of the live version asks for. */
export function builtPath(pathname: string, version: string): string {
  return pathname.replace(`.v${version}.`, '.');
}
