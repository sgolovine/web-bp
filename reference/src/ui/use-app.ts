import { useContext } from 'react';
import { AppContext } from './app-context';

/** The app shell's shared state. Only the section routes, inside the shell, can call it. */
export function useApp() {
  const app = useContext(AppContext);
  if (!app) {
    throw new Error('useApp must be called inside the app shell');
  }
  return app;
}
