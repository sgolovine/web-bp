/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** The version in package.json, put in by vite.config.ts. */
  readonly VITE_APP_VERSION: string;
  /** `1` to offer the draft languages in a production build. */
  readonly VITE_DRAFT_LANGUAGES?: string;
}
