# Languages

Starter uses [i18next](https://www.i18next.com) and `react-i18next`. English is in `locales/en/ui.json`; every other language has the same file with the same keys. No text a user can read belongs in a component, a helper or a constant table.

- [Add a text](#add-a-text): the steps, in order
- [Keys](#keys), [counts](#counts), [sentences](#sentences)
- [Helpers and constant tables](#helpers-and-constant-tables)
- [Tests](#tests), [the checks](#the-checks)
- [Add a language](#add-a-language)
- [How it works](#how-it-works)
- [Brazilian Portuguese](#brazilian-portuguese)

## Add a text

1. Put the English text in `locales/en/ui.json`, in your screen's group.
2. Use it: `const { t } = useTranslation();`, then `t('items.empty')`. The key is typed (`i18next.d.ts`), so a misspelled one fails `pnpm typecheck`.
3. Run `pnpm i18n:sync`. It gives every other language the new keys, empty. An empty text shows the English.
4. Fill in the other languages.
5. Run `pnpm i18n:check`.

## Keys

- **Nested by screen, named for what the text does**, not for what it says: `items.empty`, `menu.info.version`. A key called `noItemsYet` is wrong the day the text changes.
- The top-level groups are fixed, in this order: `common`, `nav`, `home`, `items`, `menu`, `confirm`, `update`, `install`, `landing`, `error`. A new area adds its group to `GROUPS` in `scripts/i18n/__tests__/locales.test.ts`, so a typo can't start a second group for the same screen.
- `common` is for words several areas use with the same meaning (`common.back`, `close`, `done`, `delete`, `keepIt`, `keepThem`). When unsure, use your own group: the same English word can need two translations.
- **Never build a key from pieces** (`t('menu.' + id)`): the checks can't see it and the types can't either. Use a table of whole keys (below).
- `_` is reserved for plurals. Don't use it in a name.

## Counts

Anything with a number in it that changes the words is a plural. Give `t` a `count`:

```json
"status_zero": "All done. Nothing left to do.",
"status_one": "{{count}} item to do",
"status_other": "{{count}} items to do"
```

```ts
t('home.status', { count });
```

- Don't write `count === 1 ? … : …`. Other languages have other rules.
- `_zero` is optional, for a different sentence at 0. Portuguese counts 0 as `_one` ("0 item"), so a count that can show 0 needs a `_zero` with the plural ("0 itens"). English needs the key too: repeat its `_other` (`items.count_zero`).
- Two counts in one sentence need two keys: one phrase is passed into the other as a slot.
- `{{count}}` alone prints bare digits. Write `{{count, number}}` where it can pass 999.
- `pnpm i18n:sync` gives each language the plural forms it needs, which are not always English's.

## Sentences

- **One sentence is one key.** Never join translated pieces with `+`, a template string or JSX siblings: word order differs between languages. Use slots: `t('menu.language.following', { language })` with `"System · {{language}}"`. A screen reader suffix such as ", 3 to do" is its own key, comma included (`nav.itemsOpen`).
- **An element inside a sentence** is a `Trans` with named components:

  ```tsx
  <Trans i18nKey="install.hint.steps" components={{ strong: <strong /> }} />
  ```

  ```json
  "steps": "Tap Share, then <strong>Add to Home Screen</strong>."
  ```

  Name the tags. Numbered ones (`<1>`) break when someone reformats the JSX.

- **Never change the case of a translated label** (`label.toLowerCase()`): German nouns stay uppercase. Give the mid-sentence form its own key.
- **The app's name is `APP_NAME`** (`src/ui/const/app-name.ts`), never typed into a text. Pass it as a slot: `t('install.hint.title', { app: APP_NAME })`.
- Values are not HTML-escaped, since React does that. Never put a translation in `dangerouslySetInnerHTML`.

## Helpers and constant tables

A helper that returns text takes `t` first:

```ts
import type { TFunction } from 'i18next';

export const confirmStatus = (t: TFunction, settings: Settings): string => …;
```

A constant table holds keys, not text. Text made when a module loads never changes language:

```ts
export const CONFIRM_WORDS = {
  deleteItem: { label: 'confirm.deleteItem.label', note: 'confirm.deleteItem.note' },
} as const satisfies Record<ConfirmId, { label: ParseKeys; note: ParseKeys }>;

t(CONFIRM_WORDS[id].label);
```

- `ParseKeys` (from `i18next`) is any key. `as const` keeps the exact ones, so `t` still knows them.
- Every component that shows text calls `useTranslation()` itself. That is what renders it again after a change of language.
- The one exception is the error screen (`src/ui/error-screen.tsx`), which can show before i18next has started, or because it didn't. Its helper `errorText` (`src/ui/util/error-text.ts`) asks i18next once it has started and reads the English file until then, so the `error` group is the one read both ways.
- `t` is new for each language: list it in the dependencies of a `useMemo` or `useCallback` that uses it.
- **`src/store/` never imports i18next.** It returns data (an id, a number); `src/ui/` turns it into words. Errors for developers stay in English.

## Tests

Tests run in English: `__tests__/util/setup.ts` starts i18next before each test file (`setupFiles` in `vitest.config.ts`). Pass its `t` to helpers:

```ts
import { t } from 'i18next';

expect(confirmStatus(t, settings)).toBe('All on');
```

Browser checks open Chromium in `en-US` and find buttons by their English names, so a changed English text can break one.

## The checks

| Command           | Does                                                                                                                                                                                                 |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm i18n:sync`  | Gives every language the keys of the English file, in its order. New ones are empty, keys English no longer has are removed                                                                          |
| `pnpm i18n:check` | Fails when a sync is needed, when code uses a key English lacks, for hardcoded text, for a translation with other slots or tags than English, and for an empty one in a `ready` language. CI runs it |

An empty text in a `draft` language is allowed.

The hardcoded-text check (`i18next-cli lint`) sees JSX text and text props: `aria-label`, `title`, `label`, and the props of our own components listed as `TEXT_PROPS` in `i18next.config.ts`. Add a new text prop there. **It doesn't see** text in `.ts` files, in template strings or in either side of a `? :`. Those are on you.

`i18next.config.ts` has one list of files the check skips, `ENGLISH_ONLY`: the dev tools page. Only the owner reads it.

If two branches change `ui.json`, keep both sides of the conflict, then run `pnpm i18n:sync`.

## Add a language

1. Add a line to `languages.ts`, as `draft`.
2. Run `pnpm i18n:sync` to create its file.
3. Translate it.
4. Run `pnpm i18n:check` and `pnpm test`, then look at each screen in a dev build.
5. Tell the owner it is a draft and what a fluent reader should check. It becomes `ready` when one has, and the owner says so: don't make that change on your own.

A `draft` language is in dev builds only: production neither offers nor detects it. With one language to offer, the Menu has no Language row and `/menu/language` goes back to the Menu. List a language with two scripts by its script (`zh-Hans`), see `closestLanguage` in `available.ts`.

## How it works

- **Choice.** `language` in the settings save (`src/store/settings.ts`) is `system` or a language code. Nothing else stores it. A language this build doesn't have loads as `system`.
- **Detection.** On `system`, the first of the browser's languages that we have wins, else English. A region we lack gets the one we have: `pt-PT` gets `pt-BR` (`closestLanguage`). The Language screen lists System first and says which language that is now.
- **Start.** The page shell is prerendered in English with no text. `src/ui/translated.tsx` starts i18next as it loads, in the browser only. English is all in the bundle, so it is ready for the first render and nobody waits. Another language asks for its file right then, and the routes show nothing until it is in, so English never flashes first.
- **No Suspense.** `useTranslation` never suspends (`useSuspense: false`): React holds what suspended back for 300 ms.
- **Loading.** Each other language is a chunk of its own, loaded when it is needed. If it fails, the app stays in the language it was in, or starts in English, and a toast offers to try again (`src/ui/use-language-switch.ts`). While one loads, any other choice replaces it. The choice is saved only once it is on screen.
- **Offline.** English is in the main bundle, so it is there whenever the app is. Every other language a build offers is downloaded by the service worker when it installs, with the rest of the app, so the user can switch to it offline even if nobody chose it before. The service worker build tells the chunks apart by name: each is named after its language (`assets/locale-pt-BR.ui-….js`, `localeChunkName` in `scripts/build-sw/locale-chunks.ts`), and the ones this build doesn't offer are left out of the precache (`unusedLocaleGlobs`). So the chunk of a `draft` language is among the build's files, but nobody downloads it. Until the service worker has installed, a language's chunk comes from the network, and offline it fails as under Loading: the app stays in the language it was in, or starts in English, and the toast offers to try again.
- **Drafts in a production build.** `VITE_DRAFT_LANGUAGES=1 pnpm build` includes them, to look at a draft in the real build.

## Brazilian Portuguese

Written for readers in Brazil, in plain interface language: short and friendly.

- **`você`,** with its verb forms ("Escolha", "Toque"), and dropped where the verb is enough. Never `tu`.
- **Buttons are infinitives** ("Excluir", "Salvar"); instructions are imperatives ("Toque em Compartilhar").
- `para`, never `pra`.
- Brazilian words, never European ones (`tela`, not `ecrã`; `carregando`, not `a carregar`).
- **Zero takes the plural** ("0 itens"): see [Counts](#counts).
