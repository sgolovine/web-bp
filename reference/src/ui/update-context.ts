import { createContext } from 'react';

/**
 * Opens the update sheet right away, for a user who looked for an update and got one. The root
 * route provides it, since the sheet lives there; the Info screen calls it.
 */
export const OfferUpdateContext = createContext<() => void>(() => undefined);
