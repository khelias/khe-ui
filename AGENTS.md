# khe-ui

Workspace-wide rules (push, review, docs, estate ADRs) are in [khe-workspace
`AGENTS.md`](https://github.com/khelias/khe-workspace/blob/main/AGENTS.md).

`@khelias/ui` on npmjs: the KHE site header with its rooms menu and theme
toggle, and the site footer, each as CSS custom properties, an HTML-string
renderer and a React component, plus framework-free theme, language, rooms and
view modules, and the `khe-design-lint` bin, the family design check; shared
by khe-sites, khe-study, khe-ai-adventure, khe-retk, khe-stories and
khe-workshop. Shared UI packages between app repos are
allowed by
[estate ADR-014](https://github.com/khelias/khe-architecture/blob/main/decisions/014-shared-ui-packages.md):
presentation only, released with semver, pinned in each app, and never
automerged there.
The same ADR (points 6, 7 and 9) puts the theme toggle, the theme rules,
the footer and the language rules here, and
[estate ADR-035](https://github.com/khelias/khe-architecture/blob/main/decisions/035-family-shell-and-design-check-with-its-exceptions.md)
the rooms menu, the room list and the design check, and
(point 11) a demo's note and the product view of a product page;
[docs/decisions/006](docs/decisions/006-the-demo-line-links-the-real-site.md) puts the
note under the demo's name and its link to the real site in the menu.

npm, Node 26 (`.nvmrc`, `engine-strict`), TypeScript 7 compiled by plain
`tsc`, Vitest with happy-dom for the tests that need a DOM. No runtime
dependencies; `react` ^19 is an optional peer dependency. The bin runs on
Node built-ins only ([docs/decisions/005](docs/decisions/005-design-check-as-a-node-bin.md)).

## Commands

- `npm run check` - typecheck, tests, build, and `scripts/check-pack.mjs`,
  which fails unless `npm pack` would ship exactly the expected files,
  `dist/theme.js`, `dist/back.js`, `dist/locale.js`, `dist/rooms.js` and `dist/view.js`
  import nothing and `dist/design-lint.js` starts with the node shebang
- `npm test` - the tests only
- `npm run build` - `dist/`: `tsc -p tsconfig.build.json` plus copies of
  `src/site-header.css`, `src/site-footer.css`, `src/font.css`, `src/fonts/`,
  `src/menu/` and `src/mark.svg`, the mark once more as `dist/menu/home.svg`; `prepack` runs it, so `npm pack` and `npm publish` always ship a
  fresh build

## Layout

- `src/site-header.css` - anatomy, sizes, states; the `--khe-header-*`
  defaults at the top
- `src/site-footer.css` - the footer's anatomy; the `--khe-footer-*`
  defaults at the top
- `src/font.css` and `src/fonts/` - the family's typeface, Familjen Grotesk, as one
  variable font in two subsets with its `OFL.txt`; an app imports it as
  `@khelias/ui/font.css` beside the header, which loads no font itself
- `src/menu/` - the menu's pictures: `<room>.webp`, the room's box on khe.ee's front
  page (264px, cut from khe-sites' `src/landing/opening/end-wide.webp`, the globe's and
  Taskukodu's from the renders behind its `box-globe.webp` and `box-makett.webp`), and
  `<room>.svg`, its app's icon or logo. `site-header.css` loads them as backgrounds, so
  a page fetches the boxes only when its menu opens; a page without a bundler serves
  the folder beside the CSS
- `src/mark.svg` - the KHE.ee mark as a standalone file with literal
  colours, shipped as `@khelias/ui/mark.svg`; khe-sites' build copies it to
  `/logo.svg`, the tab icon, so its `viewBox` is cropped close to the block.
  The header draws the same paths inline from `core.ts` (`MARK`) with their
  margin, and a test holds the two drawings together
- `src/site-header.ts` - `renderSiteHeader(options)`, no DOM
- `src/site-footer.ts` - `renderSiteFooter(options)`, no DOM
- `src/react.tsx` - `<SiteHeader>`, `<SiteFooter>` and
  `useThemeOverride(storageKey)`
- `src/theme.ts` - the theme rules (`readThemeOverride`,
  `applyThemeOverride`, `showsDark`, `toggledOverride`, `systemDark`,
  `onSystemDarkChange`), `themeInitScript(key)` for the inline pre-paint
  script and `wireThemeToggle` for a string-rendered header. Imports
  nothing and touches no DOM at load: khe-sites copies `dist/theme.js` as it
  is, and builds import it in Node
- `src/locale.ts` - which language a page shows (estate ADR-014 point 9):
  `readLocale` at load, `chooseLocale` for a press, and the address alone in
  `readUrlLocale` and `syncUrlLocale`; the rules are in
  [docs/usage.md](docs/usage.md). Imports nothing and touches no DOM at load,
  like `theme.ts`
- `src/back.ts` - "Back" closes an open layer before it leaves the page: `wireRoomsMenu`,
  `backCloses` for a native dialog or popover, `openLayer` for the rest
  ([docs/usage.md](docs/usage.md)). Imports nothing and touches no DOM at load, like `theme.ts`
- `src/rooms.ts` - the rooms in order (`ROOM_IDS`, `ROOMS`, `ROOMS_LABEL`), the
  menu's (`MENU_ROOMS`: the front page's boxes and the front page; the
  games hub has a name and a logo but no box), `roomHref(room, locale)` with
  `?lang=`, and `setRoomsLocale(root, locale)`, which rewrites a rendered menu, a
  demo's family link, the code links and the room's name after it for a page that switches language
  without re-rendering. Imports nothing and touches no DOM at load, like
  `theme.ts`: khe-sites copies `dist/rooms.js` as it is
- `src/view.ts` - `viewInitScript(root)`, the inline pre-paint script of
  a product page under `root` (estate ADR-035 point 11): it keeps the frame for 30
  minutes after a load that came from a frame page, stored per tab in
  `sessionStorage` under `khe-view:<root>`, and otherwise, always when
  installed, sets `data-khe-view="product"` on `<html>`; and
  `checkedProductRoot`. Imports nothing and touches no DOM at load, like
  `theme.ts`
- `src/core.ts` - the option types, the shared `attrs` and `href` checks,
  the icons, the mark's drawing, and `prepareHeader()` and `prepareFooter()`, which check the
  options and return every part's attributes in contract order; the
  renderers only lay them out. Not an entry point
- `src/html.ts` - escaping and tag helpers of the string renderers. Not an
  entry point
- `src/design-lint.ts` - the `khe-design-lint` bin, node only; no browser
  entry imports it and `exports` does not list it. Its parts are in
  `src/design-lint/`: `rules.ts` (the matchers per rule and the family
  colours copied from khe-sites' `DESIGN.md`), `scan.ts` (config, file
  walk, comments and allow comments), `baseline.ts` (the baseline file and
  the one at `HEAD`), `run.ts` (the CLI) and `tailwind-v3-hex.ts`
  (generated from `tailwindcss@3.4.19`, never edited by hand)
- `test/` - parity of the two renderers, the markup contract, escaping,
  attrs, React behaviour, the theme rules, the language rules, the rooms
  module, CSS tokens, specificity and contrast, and the design check on
  fixture trees and temporary git repos

## Markup contract

Both renderers write the same markup, attributes in this order, and the
parity test holds them to it. A change here is a change to both renderers,
the tests and the consumers' checks:

- `header.site-header`, plus `site-header--fixed` with `fixed`, then with
  `product` (which needs a title) `data-khe-product` (its `root`); no
  `aria-label`
- `div.site-header__inner`
- `a.site-header__brand.brand-mark` with `href`, `aria-label`, holding
  `svg.site-header__mark` (`viewBox="0 0 160 160"`, `aria-hidden="true"`,
  `focusable="false"`; three face paths `site-header__mark-left`
  (running under the others), `-right` and `-top`, then three
  `site-header__mark-letter` paths, each with a `transform`, the K, H and E) and `span.site-header__brand-text` holding
  `<span>KHE</span><span class="brand-mark__suffix">.ee</span>`
- with `rooms`: `button.site-header__rooms` with `type="button"`,
  `popovertarget="khe-rooms"` (React writes `popoverTarget`),
  `data-khe-room` (the current room) and `aria-label` (the room's name, ", "
  and the menu's name), holding `svg.site-header__rooms-chevron` alone; then
  `nav.site-header__rooms-menu` with `id="khe-rooms"`, `popover=""` and
  `aria-label` ("Toad" / "Rooms"), holding a `ul` with one
  `li.site-header__rooms-item` per room in `MENU_ROOMS` order, each an
  `a.site-header__room` with `data-khe-room`, `href` (the room's address
  with `?lang=`, or `currentHref` as given, then `data-khe-room-own=""`),
  `aria-label` (the name, ", " and the note) and, for the current room,
  `aria-current="true"`. A `soon` room in `ROOMS` has its page, but what it sells is still to
  come: its label ends in "Varsti" / "Soon", and its box holds `span.site-header__room-soon` with
  that word, on the board in its picture; when it is there, `soon` goes and the picture loses the board. The link holds `span.site-header__room-box`
  (`aria-hidden="true"`; its logo inside, but none for `home`) and
  `span.site-header__room-name`. With `code`, `a.site-header__menu-code` with
  `href` follows the `ul`, holding `svg.site-header__code-icon` and
  `span.site-header__code-text`, its words the package's own per `locale`. With `demo`, `a.site-header__demo-link` with
  `href` (`demo.href`, through the same `javascript:` check as the other hrefs) follows
  them inside the `nav`, its words the package's own per `locale`. No rooms parts without `rooms`
- the title, with `context` or with `rooms` on any room but `home`: a
  `strong.site-header__title`, or an `a` with `href`, holding, with `rooms`, the
  room's `span.site-header__logo` (`data-khe-logo`, `aria-hidden="true"`) and
  `span.site-header__title-text`. `context` names it and makes it a link with
  `context.href`; without `context` it is the room's own name with `data-khe-room`,
  linking to the room or to `currentHref` (then `data-khe-room-own=""`). With `demo`
  (which needs `rooms` and a title), a space and `span.site-header__demo-note` (`note`)
  follow the text ([docs/decisions/006](docs/decisions/006-the-demo-line-links-the-real-site.md)).
  The space is real text, not indentation, so the parity test's `normalise` strips only
  whitespace across a line break
- `div.site-header__actions`: the React `actions`, then with `code` (which
  needs `rooms`) `a.site-header__code`, the same as the menu's, then with
  `themeToggle` the `button.site-header__theme` with `type="button"`,
  `aria-label` and `aria-pressed` (`"false"` from the string renderer, the
  `dark` prop from React), holding one `svg.site-header__theme-icon`
  (`viewBox="0 0 20 20"`, `aria-hidden="true"`, `focusable="false"`, a
  circle outline and filled half that rotates 180deg while dark shows), then
  `div.language-switcher` with `role="group"` and `aria-label`, holding one
  `button` per locale with `type="button"`, `data-lang-option` and
  `aria-pressed`
- `attrs` adds attributes after each part's own: `brand`, `rooms` (the
  button, only with `rooms`), `title` (the text, so a page script that
  writes it leaves the logo), `theme` (only with `themeToggle`),
  `switcher`, and `demoNote` (only with `demo`), and each
  locale's `attrs` on its button. Only `data-*`, `aria-*`, `id`,
  `lang`, `dir`, `title` and `translate`, never one the part sets itself

The footer, `footer.site-footer`:

- `nav` with `aria-label` (`label`), holding first, with `home`,
  `a.site-footer__home` with `href`, then, with `code`,
  `a.site-footer__code` with `href`, holding the GitHub `svg.site-footer__icon`
  and `span.site-footer__code-text`, then each link as an `a` with
  `href`; a link with `icon` (`github` or `linkedin`) has
  `svg.site-footer__icon` (`viewBox`, `aria-hidden="true"`,
  `focusable="false"`) before its label; between links a
  `span.site-footer__divider` with `aria-hidden="true"` holding `·`
- then, when `lines` is non-empty, `div.site-footer__lines` holding each
  line as `span.site-footer__line`
- `attrs` on `footer` and `nav`, and `attrs` on the home link, the code link's
  text, each link and line, under the same rules as the header's

The class names are used in khe-retk's `src/styles.css` and `src/App.tsx`
and in khe-sites' `check.mjs`: renaming one breaks them. The rooms button and links are
named by `aria-label`, not visually hidden text: Chrome puts a space
between flex and grid items, so hidden text would read "Riiul , Toad".

## Tokens

Every colour, border, radius, font family, width and weight is a
`--khe-header-*` property. The defaults are the KHE family's values, from
khe-sites' `DESIGN.md`, in both themes, and khe-sites' check compares them
([estate ADR-035](https://github.com/khelias/khe-architecture/blob/main/decisions/035-family-shell-and-design-check-with-its-exceptions.md) point 4).
They sit on `:where(.site-header, .language-switcher:not(.site-header *))`,
so they cost no specificity and a value an app sets on `.site-header`
reaches the switcher inside it. An app sets its room's accent
(`--khe-header-suffix`, which the focus ring follows) and its own
differences, such as `--khe-header-max-width`, on `.site-header` (and on a
standalone `.language-switcher`), never on `:root`. The `:root` selectors
pick the theme toggle's icon from `<html data-theme>` or the system setting,
so the icon is right before any script runs, and set the dark values on the
header under `:root[data-theme="dark"]` and the dark media query, wrapped
whole in `:where()` so an app's value on `.site-header` still wins
([docs/decisions/004](docs/decisions/004-rooms-menu-as-a-native-popover.md) point 4).
The product view's selectors, under `:root[data-khe-view="product"]`, set
only `display` on the mark, the rooms button and menu, the
demo note and the header's code link, and the title's size, weight and tracking, the brand's, since it
leads the row in the mark's place (estate ADR-035 point 11); the footer's
hides the home link and the divider after it outside that view. The demo
note is a second line beside the logo in `--khe-header-text-muted`, and a test keeps
the two lines within the row's 2.75rem, so a demo's header is as tall as any other.
The header adds `padding-top: env(safe-area-inset-top)` so installed apps
clear the status bar without per-app overrides; `--host-h` and the rooms
menu's `top` and `max-height` include it too. The menu has
`--khe-header-menu-radius`, `-bg`, `-border`, `-shadow` and `-current-bg`;
its names and the current box's outline use `--khe-header-text`. The
header fills its container; a page that puts it inside a padded container
makes it full-bleed itself. Muted text, inactive-button and menu text
contrast stay at 4.5:1 or more against the defaults (muted on the menu's current ground is 4.47:1 in
light), and the `.ee` and the focus ring at 3:1 on the family paper and
surface of each theme (tests read them from the CSS); a new property needs a default and is used through `var()` only.
The word on a closed room's board is the one fixed colour, since the board is a picture. The
toggle uses the switcher's border and background tokens (a fixed 50% radius,
a circle; the switcher's own radius, a pill by default, also sets its buttons'
radius, less the padding) and draws
its contrast disc in `--khe-header-text` (never `--khe-header-button-pressed-text`,
so the disc keeps its contrast beside inverted active pills); it has no hover look.

The sizes are those of retk, the trips atlas's own header: the brand is
1.875rem and the inner row 4.25rem high, 2.25rem and 5rem from 1024px.
`--host-h`'s default and the menu's `top` and `max-height` write the row's
height out per width, since `--host-h` sits on `html` and cannot read a
property of the header; a test holds them to it.

The page's own code (`code`) shows in one place of the header: in front of the
toggle from 48rem (768px, more with larger browser text), and at the end of the menu below that, where a phone's row
has no room. In the footer it is a pill on a row of its own below 48rem
(`--khe-footer-code-*`) and a link like the others above it. The media queries
decide, so both of the header's links are always in the markup.

The menu opens in the top layer at `position: fixed`, just below the inner
row (the heights `--host-h` defaults to), and with `fixed`
below `--host-h` itself. It opens at the inner row's start, or under the button where anchor positioning works.
Without the Popover API the button and the menu are hidden. The name
ellipsizes down to the logo when the row is short; the mark, the chevron's
44px button, the logo, the toggle and the switcher never shrink. The list's
`li` rules have two classes, so a page's `li` rules, scoped by one class or
none, do not reach them; its `ul` rule has one class and wins over a page's
element rules.

The mark is a block with K, H and E on its faces. Its faces take
`--khe-header-mark-top`, `-left` and `-right` and the letters
`--khe-header-mark-ink`, defaulting to the red and the paper of `src/mark.svg`:
one drawing for both themes, and the family's mark in every room, so an app
leaves them alone (a room's accent stays in `.ee`). It is 2.375rem
square, 2.75rem from 1024px, 0.5rem before the text. On a phone (520px and
below), inside `@supports selector(:popover-open)`, a header with a rooms
button or a title hides `.site-header__brand-text`, so the block alone leads
the row; the link keeps its `aria-label`, and a browser without the Popover
API keeps the text, since it has no rooms button.

The theme toggle is a 2.75rem filled circle and the switcher a 2.75rem pill with
2.25rem buttons, whose `::after` grows each to 44px (outward only, short of the
toggle across the row's 0.5rem gap). Both take `--khe-header-switcher-bg` and
`-border`; that border and the line under the header (`--khe-header-border`)
are transparent. The line over the menu's family link is `--khe-header-menu-divider`.

The footer's colours, border, font, sizes and weight are `--khe-footer-*`
properties with the family's values as defaults on `:where(.site-footer)`, in
both themes (text 4.5:1 or more on the header's ground, a test checks). Its
layout is a split row (links start-aligned, lines end-aligned; stacked
start-aligned at 520px and below) under a 1px `--khe-footer-border`. Apps
set its tokens on `.site-footer` and place the footer themselves: the
package sets no margin or padding on it.

The decisions behind this shape: [docs/decisions/001](docs/decisions/001-light-dom-markup-and-custom-properties.md)
and, for the rooms menu, the theme toggle and the footer,
[docs/decisions/004](docs/decisions/004-rooms-menu-as-a-native-popover.md).

## The design check

`khe-design-lint [--config <path>] [--root <dir>] [--write-baseline]`
(estate ADR-035 point 8). The app's `khe-design-lint.json` has `include`
globs, optional `exclude` globs and `content` globs, and the `baseline`
path, relative to the config; globs are relative to the root (default the
working directory). Test files, `node_modules`, `dist`, `output` and hidden
directories are always out. The rules, counted per file and occurrence:
`gradient`, `blur`, `shadow` (not `none` or a `0 0 0 Npx` ring), `radius`
(over 12px, except 999px, 9999px and 50%), `palette` (Tailwind default
palette classes and v3 hex values, not white, black or a family colour),
`caps`, `tracking` (over 0.02em), `emoji` (pictographs, not arrows or
©®™) and `dash` (an em dash outside comments). `content` globs lift
`palette`, `emoji` and `dash`. A comment on the line,
`design-lint-allow <rule>[, <rule>]: <reason>`, lifts the rules it names;
without a reason it fails. The bare `shadow` class and `dash` are read
without comments; every other rule reads comments too, so `uppercase` in a
comment counts. The check fails on a count above the baseline (it prints
that rule's lines in the file), on a count below it (stale: rewrite with
`--write-baseline`), and on a rule total raised over the baseline at
`HEAD`, unless `HEAD` has none or one of another lint version. A rule
change is a minor release.

## Release

[docs/decisions/002](docs/decisions/002-release-through-trusted-publishing.md). In
short: bump `version` in `package.json` (it stays on 0.x), commit, push the commit, and once CI on `main` is
green `git tag v<version>` and push that tag by name. The agent does this
itself where its session may push (estate
[ADR-023](https://github.com/khelias/khe-architecture/blob/main/decisions/023-agent-pushes-where-its-session-allows.md)).
A published version cannot be taken back. After the tag push,
`gh release create <tag> --verify-tag --generate-notes` adds the tag's
GitHub release with generated notes.
`release.yml` checks, refuses a tag that does not match the version,
and publishes through npm trusted publishing (environment `npm`, no token,
provenance added by npm); a prerelease such as `v0.2.0-rc.1` goes to the
`next` dist-tag, not `latest`. 0.1.0 was published by hand and its tag is
never pushed.

Automated writers
([estate ADR-007](https://github.com/khelias/khe-architecture/blob/main/decisions/007-automated-writers.md)):
Renovate automerges this repo's own npm patch and minor updates of stable
packages, 0.x patches of devDependencies, GitHub Actions minor and patch
updates, digests and pins (`renovate.json`); an npm or Actions update waits
until its release is three days old, and the monthly lock file
maintenance PR waits for a merge by hand. The way
back is to revert its commit on `main`. `release.yml` publishes the tagged
version of `@khelias/ui`; the way back from a bad release is `npm deprecate`
on that version and a fixed release, and nothing reaches an app before that
app merges its own update, because no consumer automerges this package.

## Rules

1. **Presentation only.** No app state, no data fetching, no runtime or
   business logic (estate ADR-014). The stored theme and language choices
   and their DOM functions are presentation (estate ADR-014 points 6 and 9),
   and so are the room list, the design check and the view decision of a
   product page
   ([estate ADR-035](https://github.com/khelias/khe-architecture/blob/main/decisions/035-family-shell-and-design-check-with-its-exceptions.md)
   points 7, 8 and 11).
2. **No runtime dependencies.** React stays an optional peer dependency.
3. **A public repo and a public package.** Nothing identifying, no house
   data.
