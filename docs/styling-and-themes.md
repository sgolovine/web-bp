# Styling and themes

Paths in this guide are under `reference/` unless they start with `docs/`.

## What it is and when you need it

How an app gets its look: Tailwind CSS v4, a fixed list of color tokens, color themes written in
OKLCH with a light and a dark side each, a mode (System, Light or Dark), the browser's
`theme-color`, and a self-hosted font.

Read it when you:

- set up styling in a new app;
- add a theme, a token, a font or a stylesheet;
- change how the mode or the theme is saved or applied;
- meet a wrong color: a flash at load, a white bar over a dark app, a class that will not win.

Other guides cover what sits next to it: [app-shell.md](app-shell.md) for the document shell that
carries the head tags, [mobile-and-ios.md](mobile-and-ios.md) for safe areas, the status bar style
and taps, [settings-and-info.md](settings-and-info.md) for the Appearance screen,
[state-and-storage.md](state-and-storage.md) for storage keys.

## The rules

**Colors**

- **Every color is a token.** Write `bg-background`, `text-muted-foreground`, `border-border`. Never
  a palette class (`bg-zinc-900`), a hex value or an `oklch()` in a class or a stylesheet. A color
  of your own belongs to no theme and no mode, so it stays the same when the user changes either.
- **Color values live in the theme files and nowhere else.** `src/css/index.css` only maps names.
  One place per theme is what makes a new theme one file and one line.
- **A theme sets every token, for light and for dark.** The default theme's block also applies on
  `:root`, so a token another theme leaves out silently shows the default theme's color. A test
  fails on a missing or extra token.
- **A theme passes the contrast test.** Text pairs at 4.5:1, fills at 3:1. When a palette fails,
  change the color, not the test: the test is the only review a theme gets.
- **Do not pick a color with `dark:`.** A token already has both sides. `dark:` is for the rare case
  a pair of tokens can't say, such as a different opacity in dark; the shadcn components use it that
  way.

**Mode and theme**

- **The mode and the theme are attributes on `<html>`, set before the first paint.**
  `data-color-scheme` and `data-theme`, written by an inline script. Never set them from a React
  effect: an effect runs after the first paint, so a dark device shows a light page first.
- **Save a choice only when the user makes one.** Nothing writes these keys at launch. Two reasons:
  System must keep following the device, and the first-visit page shows while storage has no key of
  the app (see [state-and-storage.md](state-and-storage.md)).
- **No Save button.** Each control on the Appearance screen applies and saves on change. The result
  is on screen at once, so there is nothing to confirm.

**Where CSS lives**

- **Every stylesheet is in `src/css/`**, never beside a component. One place to look, and the lint
  plugin `biome-plugins/css-in-src-css.grit` rejects a local `.css` import from anywhere else.
- **Reach for these in order:** Tailwind classes on the element; a CSS module
  (`src/css/<name>.module.css`) where Tailwind can't express it; plain CSS (`src/css/<name>.css`)
  only for what neither can do, such as global keyframes. The owner dictated this order.
- **No `!important`,** and no Tailwind `!` suffix, in your code or in a generated component. The
  layer order (below) already lets a utility beat a component's base style. When a class does not
  win, find out why. shadcn's badge came with one, `[&>svg]:size-3!`, and it was removed: the
  selector `.badge > svg` already outweighs an icon's own `size-4`, and an icon in a badge measured
  12px with and without the `!`. `shadcn add badge` writes it again; take it out again.
- **Another look is a variant, not a fight.** A component that needs a second size or color gets a
  variant (`size="xl"` on `Button` in `src/components/ui/button.tsx`), not classes that override the
  ones it has.
- **What moves has a reduced-motion answer.** Some users get sick from motion; the system setting
  must turn it off. A slide, a zoom or a spin goes behind `motion-safe:` or gets
  `motion-reduce:transition-none`; a change of color or opacity may stay. The table of every
  animation and its answer is in `mobile-and-ios.md`.

**Layout and type**

- **One breakpoint: `md`, 48rem.** Below it is the phone layout, from it up the desktop one. The
  same width is used in Tailwind (`md:`), in CSS (`@media (min-width: 48rem)`) and in JavaScript
  (`DESKTOP` in `src/ui/const/media.ts`). Keep them the same number, or the layout and the code that
  reads it disagree for a range of widths. See [navigation.md](navigation.md).
- **Fonts are a package import, not a link to a font host.** `@import "@fontsource-variable/geist"`
  in the stylesheet. The font files become build assets with a hash in their name, so they are
  cached for good, the app needs no other server, and it works offline (see [pwa.md](pwa.md)).
- **Numbers that change are `tabular-nums`.** A counter that ticks from 9 to 10 must not shift the
  text beside it.

## How it works

### From a theme file to a class

```
src/themes/ocean.ts            token → OKLCH color, for light and for dark
  → themesCss()                one CSS block per theme: --background: light-dark(<light>, <dark>);
  → <style> in the <head>      inlined by the root route, so the first paint has the colors
  → @theme inline              --color-background: var(--background);
  → bg-background              the class you write
```

1. **Tokens.** `src/themes/const/tokens.ts` lists them, 29 in the reference: the shadcn names
   (`background`, `foreground`, `card`, `popover`, `primary`, `secondary`, `muted`, `accent`,
   `destructive`, `border`, `input`, `ring`, `chart-1` to `chart-5`, and their `-foreground`
   partners) plus six shadcn lacks: `destructive-foreground`, `destructive-soft`, `success`,
   `success-foreground`, `success-soft` and `highlight`. shadcn's `sidebar-*` tokens are left out
   because the app has no sidebar.
2. **A theme** (`src/themes/types/theme.ts`) is `{ id, label, light, dark }`. `id` is kebab-case and
   becomes the value of `data-theme`. `label` is a proper name, the same in every language. `light`
   and `dark` each map every token to a color string.
3. **The registry** (`src/themes/registry.ts`) lists the themes in the order the picker shows them
   and names the default.
4. **The CSS** is made by `themesCss(THEMES, DEFAULT_THEME_ID)` in `src/themes/util/css.ts`. Each
   theme is one block, `[data-theme="<id>"] { … }`, and each token one line, `--background:
   light-dark(<light>, <dark>);`.
5. **The root route** (`src/routes/__root.tsx`) calls it once as the module loads and returns it
   from `head()` as `styles: [{ children: THEMES_CSS }]`. The build prerenders the shell, so the
   colors are inside `index.html` itself.
6. **The stylesheet** (`src/css/index.css`) maps each variable to a Tailwind color in `@theme
   inline`. That is what makes `bg-background` exist.

### The mode

The mode is `data-color-scheme` on `<html>`: `system`, `light` or `dark`. Three rules in
`src/css/index.css` turn it into the CSS `color-scheme` property (`light dark`, `light`, `dark`),
and `light-dark()` in every token picks its side from that property. With System the browser picks,
so following the device needs no JavaScript and is right before any script runs.

Tailwind's `dark:` follows the same attribute through a `@custom-variant dark` block in the
stylesheet: it applies under `[data-color-scheme="dark"]`, and under `[data-color-scheme="system"]`
while the device is dark. Without it, `dark:` classes in shadcn components would follow the device
even after the user chose Light.

### Saving and the first paint

`src/store/appearance.ts` defines the two preferences with the UI SDK: `createColorScheme` for the
mode and `createPreference` for the theme, each with `global: true` (the attribute goes on `<html>`)
and a `createLocalStorage(<key>)` storage. The root route passes both to `<Preferences>`, the first
thing in `<body>`. When the shell is prerendered, `Preferences` emits an inline script that reads
the two keys and sets the two attributes before the first paint.

The script is given the list of valid values, so a saved theme that no longer exists falls back to
the default. Components read a preference with `usePreference(colorScheme)` and change it with
`colorScheme.set(value)` or `theme.set(value)` (`src/ui/appearance.tsx`). The UI SDK also keeps
other open tabs in step.

### The browser's bars

`theme-color` colors the browser's toolbar and, where the system uses it, the bar above an installed
app. The shell renders two tags, one per device scheme:

```html
<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0a0a0a" media="(prefers-color-scheme: dark)">
```

They carry the default theme's backgrounds, so they are right before any script runs. After
hydration `ThemeColorMeta` (`src/ui/theme-color-meta.tsx`) sets both to the chosen theme: with
System each tag gets its own side, with Light or Dark both get the chosen one. The hex comes from
`themeColorHex` (`src/themes/util/theme-color.ts`), which maps the OKLCH background into sRGB first.

The web app manifest can't follow a choice: `theme_color` and `background_color` in
`public/manifest.webmanifest` are fixed, and the reference sets both to the default theme's light
background. `src/__tests__/manifest.test.ts` fails when they drift apart.

### The layer order

`src/css/index.css` begins:

```css
@layer ui-sdk;

@import "@fontsource-variable/geist";
@import "@ui-sdk/core/layer.css";
@import "tailwindcss";
@import "tw-animate-css";
@import "shadcn/tailwind.css";
```

The UI SDK's base styles go into a cascade layer named `ui-sdk`. Declaring that layer before
Tailwind's layers makes every Tailwind utility win over it, whatever the selectors. That is why no
`!important` is ever needed to restyle a component.

`@ui-sdk/core/layer.css` is the UI SDK's own file for this, and its skill says to import it above
Tailwind. In 0.1.0-beta.26 it declares the same layer and adds a few rules that markup rendered on
the server needs before the page hydrates. The first line of the stylesheet repeats the
declaration, so the order holds whatever is imported before that file, as the font is here. An
earlier version of the package had no such file (see "What broke before"): read the skill inside
`node_modules` for the version you have.

The same rule cuts the other way for a library that brings CSS outside any layer: unlayered CSS
beats every layer, so no Tailwind class can override it. vaul is the one such library here. The
last block of `src/css/index.css` is therefore plain, unlayered CSS that out-specifies vaul's own
selectors by one attribute, to give the drawers their reduced-motion fade. It is the one place in
the app where specificity is counted on purpose. See "Reduced motion in the drawer" in
`sheets-and-dialogs.md`.

The other imports: `tw-animate-css` gives `animate-in`, `fade-in`, `slide-in-from-*` and the like;
`shadcn/tailwind.css` (from the `shadcn` package, a dev dependency) gives the variants shadcn
components use, such as `data-open:` and `data-disabled:`. There is no `tailwind.config.js` and no
PostCSS config: Tailwind v4 is the Vite plugin `@tailwindcss/vite` plus this file.

The root route imports the stylesheet as `import appCss from '../css/index.css?url'` and links it
from `head()`. With `?url` the import is the built file's address, which is what a `<link>` in a
prerendered shell needs.

### What is load-bearing

Change these only with the reason in hand:

| Detail | Why it must stay |
| --- | --- |
| `@layer ui-sdk;` as the first line of the stylesheet | Layers are ordered by first mention. Mention it after Tailwind's, and UI SDK base styles beat Tailwind classes. |
| `inline` in `@theme inline` | The utility then refers to `var(--background)` itself, so it follows the theme block that applies to its element. Without it the utility reads a variable resolved once on `:root`, and an element with its own `data-theme` (a card in the picker) keeps the page's colors. |
| The default theme's block comes first, with `:root` added to its selector | `:root` and `[data-theme]` have the same specificity, so the later block wins on `<html>`. `themesCss` sorts for this; a test checks it. |
| The `@supports not (color: light-dark(white, black))` block at the end of the theme CSS | A browser without `light-dark()` (Safari before 17.5) drops the whole declaration, and every color is gone. The block gives it the light colors. |
| The theme CSS inlined in `<head>`, not loaded later | The first paint needs the colors. |
| `<Preferences>` first in `<body>`, and `suppressHydrationWarning` on `<html>` | The script must run before anything paints, and it changes `<html>` before React hydrates. |
| The two `theme-color` tags written in the shell's `<head>` JSX, not in `head()` | TanStack's `head()` keeps one meta per name, so only one of the two would survive. |
| `theme-color` as hex | The themes are OKLCH and can be outside sRGB. Hex is the form every browser takes for this tag (the reason is inferred; lembrar's code does not give one). |
| `global: true` on both preferences | The attributes must be on `<html>`: the stylesheet and the theme blocks select from there. |
| The `@custom-variant dark` block | Makes `dark:` follow the user's choice, not only the device. |
| The three `color-scheme` rules | They are what `light-dark()` reads. They also make form controls and scrollbars follow the mode. |

Free to change: the palettes, how many themes there are and their names, which theme is the default,
the radius scale, the font, the extra tokens, and the picker's layout.

### Add a theme

1. Copy `src/themes/ocean.ts` to `src/themes/<id>.ts`. Change `id`, `label` and the colors. Every
   color is an `oklch(…)` string.
2. Add it to `THEMES` in `src/themes/registry.ts`.
3. Run `pnpm test`. `src/themes/__tests__/themes.test.ts` checks the token set, the OKLCH form and
   the contrast of every theme, and names the pair that fails.
4. Look at it in light and in dark, at 375px and 1280px. The picker on the Appearance screen draws
   each theme's card under its own `data-theme`, so the swatches show that theme's colors.

If you change the default theme, also set `theme_color` and `background_color` in
`public/manifest.webmanifest` to its light background; the manifest test tells you the value.

**With one theme,** which is enough for a first version, the app takes `src/themes/neutral.ts`
as it is, unless the request names a color: a palette of the app's own is a question of taste,
and those go to the owner as options on one page (`working-with-the-owner.md`). `THEMES` then has
one entry, `src/themes/__tests__/css.test.ts` makes its second theme inside the test
(`{ ...neutral, id: 'other' }`), and the Appearance screen has no Theme group
(`settings-and-info.md`). That last part is a default the owner has not confirmed.

### Add a token

1. Add the name to `TOKENS` in `src/themes/const/tokens.ts`.
2. Give it a light and a dark color in every theme file. TypeScript fails until each has it.
3. Map it in `@theme inline` in `src/css/index.css`: `--color-<name>: var(--<name>);`. Without this
   line the class does not exist and nothing warns you.
4. If text sits on it, or it is a fill, add the pair to `TEXT_PAIRS` or the token to `FILLS` in
   `src/themes/__tests__/themes.test.ts`.

## Reference files

The second column says how each file is taken; the four marks are explained under
[Where the line is](start-a-new-app.md#where-the-line-is) in `start-a-new-app.md`.

| File | Take it | What it holds |
| --- | --- | --- |
| `src/css/index.css` | As it is | The one stylesheet: layer order, imports, the `dark` variant, the token map, the `color-scheme` rules, base styles, the drawers' reduced-motion block. It comes in three parts, by step ([start-a-new-app.md](start-a-new-app.md#what-each-step-adds)) |
| `src/themes/const/tokens.ts` | As it is | The token list |
| `src/themes/types/theme.ts` | As it is | `Token`, `TokenMap`, `Theme` |
| `src/themes/neutral.ts` | As it is | shadcn's neutral with the six extra tokens. The first theme, until the app has a palette of its own |
| `src/themes/ocean.ts` | As a model | A second theme |
| `src/themes/registry.ts` | Changed: your themes | `THEMES`, `DEFAULT_THEME_ID`, `THEME_IDS` |
| `src/themes/util/css.ts` | As it is | `themesCss`: themes to one CSS string |
| `src/themes/util/theme-color.ts` | As it is | `themeColorHex`: a theme's background as hex |
| `src/themes/__tests__/themes.test.ts`, `src/themes/__tests__/theme-color.test.ts` | As it is | Token set, contrast, hex values |
| `src/themes/__tests__/css.test.ts` | Changed: it imports the second theme; with one, make a second in the test | CSS order and fallback |
| `src/store/appearance.ts` | As it is | The two saved preferences |
| `src/routes/__root.tsx` | Not taken: the scaffold wrote yours | Inlines the theme CSS, links the stylesheet, renders `Preferences` and the `theme-color` tags |
| `src/ui/theme-color-meta.tsx` | As it is | Keeps `theme-color` on the chosen theme and mode |
| `src/ui/appearance.tsx` | Changed: with one theme, without the Theme group | The Appearance screen: mode rows and theme cards |
| `src/ui/const/appearance.ts` | As it is | The modes |
| `src/__tests__/manifest.test.ts` | As it is | Manifest colors equal the default theme's light background |
| `src/components/ui/button.tsx` | Not taken: `shadcn add` writes yours | A variant (`xl`) in place of override classes |
| `biome-plugins/css-in-src-css.grit` | As it is | The lint rule for where stylesheets live |
| `components.json` | Not taken: the scaffold wrote yours | shadcn settings: `"css": "src/css/index.css"`, `"utils": "cn"` |

## What broke before

- **A dark-only app with colors typed by hand.** xcats had one dark palette in hex, the `.dark`
  class variant, and the bar color repeated in three places. Nothing could switch, `dark:` classes
  were dead code, and a change of background meant three edits. Rule now: tokens only, values in
  theme files, `theme-color` computed from the theme.
- **About 30 `!important` declarations.** In xcats the bottom bar's links were styled over a tab
  component's classes, and a global `.big-button` class forced a size onto `Button`. Both needed
  `!important` to win, and every pull request carried the same 30 lint warnings. Rule now: no
  `!important`; a variant on the component; the `ui-sdk` layer declared first.
- **Layer instructions that did not match the installed package.** lembrar kept a copy of the UI
  SDK's skill in the repo. The copy told agents to import `@ui-sdk/core/layer.css`; the installed
  version had no such file and needed `@layer ui-sdk;`. Rule now: read the skill inside
  `node_modules`, never a copy.
- **A stylesheet import the lint rule missed.** xcats' plugin matched `'./x.css'` but not
  `'./x.css?url'`, the form the root route uses. The reference's plugin matches both.
- **Two `theme-color` tags became one.** Returned from `head()`, only one of the two survived,
  because the router keeps one meta per name (lembrar, during PR #53). Rule now: both tags in the
  shell's JSX.
- **A font import that pulled every alphabet.** `@fontsource/<font>/400.css` loads all subsets;
  `latin-400.css` loads one. In xcats the switch cut the font files from 38 to 10 and halved the
  CSS. A variable font package (`@fontsource-variable/*`) is one import for all weights, but look at
  what the build emits whenever you add a font. The reference's one import emits six files, one
  for each subset the package has (Latin, Latin Extended, Cyrillic, Cyrillic Extended, Vietnamese
  and one more), 88 kB together. A browser fetches a subset only when the page has its letters;
  the service worker precaches all six. That package ships no stylesheet for a single subset, so
  the reference keeps them all.

## What to re-check because tools change

- **The UI SDK is before 1.0** (`0.1.0-beta.26` in the reference, pinned exactly). The preferences
  API and the layer setup both changed between betas. Before you write either, read
  `node_modules/@ui-sdk/core/skills/ui-sdk/SKILL.md` (the layer line) and, in
  `node_modules/@ui-sdk/react/docs/`, the pages `core.md` (sections "createPreference" and
  "createColorScheme") and `server-rendering.md` (section "Saved Preferences and Storage"). After a
  build, open `dist/client/index.html` and confirm the body starts with the inline script and names
  both keys.
- **Token names come from shadcn.** A fresh scaffold's stylesheet is the current truth for them.
  Compare when you start an app: `pnpm dlx shadcn@latest init` in a scratch folder, or read
  `https://ui.shadcn.com/r/colors/neutral.json`. A new shadcn component may use a token the list
  lacks; then the class does nothing, so add the token (above).
- **`shadcn add` writes to the stylesheet named in `components.json`.** Read the diff of
  `src/css/index.css` after adding a component. It may add color values or a `.dark` block; move the
  values into the theme files and delete the block.
- **Tailwind.** `npm view tailwindcss version`, then the release notes (`gh release list --repo
  tailwindlabs/tailwindcss --limit 5`). Version 4.2 deprecated `start-*` and `end-*` for `inset-s-*`
  and `inset-e-*`; expect more renames.
- **Biome must parse Tailwind's at-rules.** `css.parser.tailwindDirectives: true` in `biome.json`.
  If lint fails on `@theme` or `@custom-variant` after an upgrade, look there first.
- **`light-dark()` support.** The fallback is for Safari before 17.5. When the oldest Safari you
  support is newer, the `@supports` block can go; until then keep it.
- **Not checked on a phone.** Nobody has verified the status bar of an installed app on a real
  iPhone in dark mode, in either source app. There the bar also depends on
  `apple-mobile-web-app-status-bar-style` (see [mobile-and-ios.md](mobile-and-ios.md)). Check it on
  the device when you build an app from this, and say in your report whether you could.

## Where it came from

- The theme system is lembrar's, built in lembrar PR #53 to the owner's brief: OKLCH, several
  themes, each valid in light and dark, one file per theme, easy to add one later. lembrar ships six
  themes; the reference ships two, enough to prove the switch.
- xcats was dark only and is not the model for colors. From xcats come the `src/css/` rule and its
  lint plugin, the Tailwind, then CSS module, then plain CSS order, and the `util/`, `types/`,
  `const/` folder names (lembrar used `utils/` and `constants/`).
- The storage keys follow xcats' form, `starter:color-scheme:v1` and `starter:theme:v1`; lembrar's
  were `lembrar.color-scheme` and `lembrar.theme`.
- The font: lembrar used Geist, xcats two display fonts. The reference has one variable font, and
  `--font-heading` points at it so a second font is one line.
