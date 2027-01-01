# Using @khelias/ui

How an app renders the header and footer, wires the theme toggle, picks the
language and runs the design check. The markup contract and the tokens in full are in
[AGENTS.md](../AGENTS.md).

## Install

```sh
npm install @khelias/ui
```

Load `@khelias/ui/font.css` (the typeface) and `@khelias/ui/site-header.css`
once, then render the header with either renderer.

## HTML string, for a page built without a framework

```js
import { renderSiteHeader } from '@khelias/ui/site-header';

const html = renderSiteHeader({
  brand: { href: 'https://khe.ee/', label: 'KHE home' },
  rooms: { current: 'server', locale: 'en' },
  locales: [{ code: 'et', label: 'ET' }, { code: 'en', label: 'EN' }],
  activeLocale: 'en',
  languageLabel: 'Language',
});
```

The current room's logo and name follow the menu's button, and the name links to the
room; `context: { title, href }` gives another name, or the same one with another link or
none. A page without a bundler serves `dist/menu/`, the menu's pictures, beside the CSS.

The page wires the `data-lang-option` buttons itself. The rooms menu needs no
script: it is a native popover. A page that switches language without
re-rendering calls `setRoomsLocale(document, locale)` from
`@khelias/ui/rooms`. Leave `rooms` out on the khe.ee front page.

## React

```jsx
import '@khelias/ui/font.css';
import '@khelias/ui/site-header.css';
import { SiteHeader } from '@khelias/ui/react';

<SiteHeader
  brand={{ href: 'https://khe.ee/', label: 'KHE home' }}
  rooms={{ current: 'trips', locale, currentHref: '/' }}
  locales={[{ code: 'et', label: 'ET' }, { code: 'en', label: 'EN' }]}
  activeLocale={locale}
  languageLabel={t('language')}
  onLocaleChange={setLocale}
/>;
```

## The mark

The brand link leads with the KHE.ee mark, a red block with K, H and E on its
faces, drawn inline in both renderers; its colours are the
`--khe-header-mark-*` properties and the family leaves them at their defaults.
For a page's tab icon or a share image the package ships the same drawing as
a file, cropped close to the block: `@khelias/ui/mark.svg`. On a phone (520px
and below) a header with a rooms menu or a title hides the "KHE.ee" text and
shows the block alone.

## Theme toggle

`themeToggle` adds a light/dark button in front of the language switcher.
The visitor's choice overrides the system setting, is stored under a key
the app names, and is cleared when it equals the system again
([estate ADR-014](https://github.com/khelias/khe-architecture/blob/main/decisions/014-shared-ui-packages.md) point 6).
Put the pre-paint script in `<head>`, before the first stylesheet, so a
stored choice shows on first paint:

```js
import { themeInitScript } from '@khelias/ui/theme';

const head = `<script>${themeInitScript('my-site-theme')}</script>`;
```

On a page built as an HTML string, render the header with
`themeToggle: { label: 'Dark theme' }` and wire it in the browser:

```js
import { wireThemeToggle } from '@khelias/ui/theme';

wireThemeToggle({ storageKey: 'my-site-theme' });
```

In React the toggle is controlled, like the locale:

```jsx
import { SiteHeader, useThemeOverride } from '@khelias/ui/react';

const { dark, toggle } = useThemeOverride('my-site-theme');
<SiteHeader {...headerProps} themeToggle={{ label: t('darkTheme'), dark, onToggle: toggle }} />;
```

Style the page from `<html data-theme="light|dark">`, falling back to
`prefers-color-scheme` when it is absent.

## The phone's "Back"

`wireRoomsMenu()` from `@khelias/ui/back`, called once at load, makes the phone's "Back" and an iPhone's
swipe close the rooms menu instead of leaving the page. `backCloses(element)` does the same for a native
`<dialog>` or `popover`, and `openLayer(close)` for anything else: call what it returns once the layer
is closed. Undo `backCloses` before its element leaves the page.

Call `wireRoomsMenu()` at load also where there is no menu: it takes "Back" past what a reload left. Call
it before the page adds a `popstate` listener of its own, since Chrome asks a window's listeners in the
order they were added. In React call it in an effect of the component that renders the header, and return
its undo.

An open layer stands on an entry of its own in the browser's history, and the entry stays when the layer
is closed by its button: the next layer takes it, and "Back" goes past it. What follows from that:

- A page that calls `replaceState` passes `history.state` on, and one that calls `pushState` starts a
  state of its own, without the old one's `kheLayers`.
- The page's own later `popstate` listeners do not hear of a step that only a layer took. An address that the
  page writes while a layer is open is lost when "Back" closes that layer, so write it again then.
- "Forward" onto the entry of a closed layer is the page's own step, with the address it was left with.
- Where nothing lies before the page in the history, the first "Back" after a layer was closed by its
  button does nothing but bring the address from before the layer, and the next one leaves.
- A page that steps back by itself from under an open layer adds the layer's steps: `history.go(-1 - depth)`,
  with `depth` from `history.state.kheLayers`.
- Safari forgets the mark on a page whose iframe has written to the history, so a second "Back" may be needed.

```js
import { backCloses, wireRoomsMenu } from '@khelias/ui/back';

wireRoomsMenu();
backCloses(document.querySelector('dialog'));
```

## Language

`@khelias/ui/locale` decides which language a page shows and remembers a
press on the switcher
([estate ADR-014](https://github.com/khelias/khe-architecture/blob/main/decisions/014-shared-ui-packages.md) point 9):

```js
import { chooseLocale, readLocale } from '@khelias/ui/locale';

const KEY = 'app_locale';
const locale = readLocale({ key: KEY, locales: ['et', 'en'], fallback: 'et' });

// In the switcher's click handler or onLocaleChange:
chooseLocale('en', KEY);
```

`readLocale` takes the address's `?lang`, then the stored choice, then the
fallback, and stores nothing, so a link's language is shown and not
remembered. `chooseLocale` stores the language and puts it into the address,
which would otherwise win over it on a reload. The app sets `<html lang>` and
its own strings. `syncUrlLocale` writes the address alone, and
`readUrlLocale` reads it alone. The older `?locale` is still read, behind
`?lang`.

## Demo note and product view

`demo: { note: 'Made-up house', href }` puts two or three words under the
page's name on a demo, and the family's link to the real site at the end of
the rooms menu
([ADR-006](decisions/006-the-demo-line-links-the-real-site.md)).
A product page shows the KHE frame when the tab came from khe.ee, the games
hub or another page of its own origin outside the product, and keeps it in
that tab for 30 minutes; otherwise, and always as an installed app, it shows
its own header: the logo, the title, the toggle and the switcher
([estate ADR-035](https://github.com/khelias/khe-architecture/blob/main/decisions/035-family-shell-and-design-check-with-its-exceptions.md) point 11).
It passes `product: { root: '/my-app/' }` and has a title, gives the footer a
`home: { label: 'KHE.ee', href: 'https://khe.ee/' }` link, and puts the
view script into `<head>` before the first stylesheet:

```js
import { viewInitScript } from '@khelias/ui/view';

const head = `<script>${viewInitScript('/my-app/')}</script>`;
```

## The page's own code

`code: { href: 'https://github.com/khelias/my-app' }` on a header with `rooms`
links the page's code on GitHub: in front of the theme toggle from 48rem (768px), at the
end of the rooms menu below that. The words are the package's. The footer takes
`code: { label, href }` and shows it first, as a pill below that. The product view
has it in the footer only
([estate ADR-035](https://github.com/khelias/khe-architecture/blob/main/decisions/035-family-shell-and-design-check-with-its-exceptions.md) point 6).

## Footer

Load `@khelias/ui/site-footer.css`, then render with either renderer; the
app places the footer on its page.

```js
import { renderSiteFooter } from '@khelias/ui/site-footer';

const html = renderSiteFooter({
  label: 'Page links',
  links: [
    { label: 'GitHub', href: 'https://github.com/khelias', icon: 'github' },
    { label: 'Privacy', href: '/privacy' },
  ],
  lines: [{ text: 'Self-hosted in Estonia' }],
});
```

`<SiteFooter>` from `@khelias/ui/react` takes the same options as props.

## Theming

The defaults are the family's look, light and dark. An app sets its room's
accent and what differs in its layout:

```css
.site-header {
  --khe-header-suffix: var(--accent);
  --khe-header-max-width: 1180px;
}
```

The footer's `--khe-footer-*` properties go on `.site-footer`. Every
property and its default is at the top of
[`src/site-header.css`](../src/site-header.css) and
[`src/site-footer.css`](../src/site-footer.css).

## Design check

`npx khe-design-lint` checks an app's source against the family's design
rules and a baseline that only shrinks, configured in `khe-design-lint.json`;
it reads text, so a class built by string concatenation is not seen.
