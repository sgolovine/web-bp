import { createContext } from 'react';
import type { AppState } from './types/app';

/** The app shell's shared state, for the section routes; see `useApp`. */
export const AppContext = createContext<AppState | null>(null);
