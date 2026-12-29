import { hasStarted } from '../../store/started';
import { isInstalledApp } from './device';

/**
 * Whether to open on the first-visit page: a browser that never used the app, and not the
 * installed app, which on an iPhone has a storage of its own and so always looks new.
 */
export const isFirstVisit = (): boolean => !hasStarted() && !isInstalledApp();
