/**
 * From here up the layout is the desktop one: no bottom bar, a menu button in the header,
 * dialogs for sheets. The same width as Tailwind's `md:`, so CSS and `useMediaQuery` agree.
 */
export const DESKTOP = '(min-width: 48rem)';

/**
 * The user asked the device for less motion. CSS answers it with `motion-safe:` and
 * `motion-reduce:`; script asks this before it moves anything itself, such as a smooth scroll.
 */
export const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';
