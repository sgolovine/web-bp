/** The content types of the files a build holds. */
export const TYPES: Readonly<Record<string, string>> = {
  '.css': 'text/css',
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json',
  '.woff2': 'font/woff2',
};

/** The files that name the version or other files, so the ones served as another version. */
export const TEXT: ReadonlySet<string> = new Set(['.css', '.html', '.js']);

/** Where the app opens: not `/`, so every launch is a deep link answered with the shell. */
export const START_PATH = '/items';

/** A phone, as in the performance checks. */
export const PHONE = { width: 375, height: 812 };
/** The other width every UI change is looked at. */
export const DESKTOP = { width: 1280, height: 800 };

/** Long enough for a download, a quiet moment and the notes. */
export const SHOWN_MS = 12_000;
/** How long a sheet that must not open gets to open anyway: longer than a quiet moment takes. */
export const ABSENT_MS = 5000;
/** How long a closed app needs before a waiting worker takes over. */
export const CLOSED_MS = 1500;
/** How long a sheet's opening animation takes, before a screenshot. */
export const SETTLED_MS = 800;
