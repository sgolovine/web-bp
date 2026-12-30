/**
 * What makes a link or a row a tap target and not a piece of a web page: no wait for a
 * double-tap zoom, no text selected by a long press, no iOS callout (the link preview and its
 * menu) and no dragging the link away. `button` gets the first two from src/css/index.css. A
 * link or a label has to say it itself, with this, and the element that is tapped must be the
 * one that carries it: the section links, every row that is a link or a label, and the big
 * button, which is a link where it leads to a screen.
 *
 * Ported from the section links of xcats. Nobody has long-pressed a row or the big button on
 * a phone here: do that on an iPhone, in Safari and in the installed app, before you count on it.
 */
export const TAP_TARGET =
  'touch-manipulation select-none [-webkit-touch-callout:none] [-webkit-user-drag:none]';
