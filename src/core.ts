import { CODE_LINK_LABEL, FAMILY_LINK_LABEL, MENU_ROOMS, ROOMS_LABEL, SOON_LABEL, type Room, type RoomId, type RoomLocale, checkedRoomLocale, hrefWithLang, roomById, roomItemName, roomsButtonName } from './rooms.js';
import { checkedProductRoot } from './view.js';

/** Extra attributes for one part of a component, rendered after the part's own. */
export type Attrs = Readonly<Record<string, string>>;

export type Pairs = readonly (readonly [string, string])[];

/** An inline icon both renderers draw: the `svg`'s attributes and the `d` of each path. */
export interface Icon {
  readonly attrs: Pairs;
  readonly paths: readonly string[];
}

type Component = 'site-header' | 'site-footer';

// Names that mean the same in an HTML string and as a React prop, and are no event handler.
const ALLOWED_NAME = /^(?:data-[a-z0-9]+(?:-[a-z0-9]+)*|aria-[a-z]+|id|lang|dir|title|translate)$/;

/** A part's own attributes, then the checked `attrs` for it, which may not repeat an own name. */
function withAttrs(component: Component, part: string, own: Pairs, attrs: Attrs | undefined): Pairs {
  const extra = Object.entries(attrs ?? {}).map(([name, value]) => {
    if (!ALLOWED_NAME.test(name)) {
      throw new TypeError(`${component}: attrs.${part} has ${name}; only data-*, aria-*, id, lang, dir, title and translate are allowed`);
    }
    if (own.some(([ownName]) => ownName === name)) {
      throw new TypeError(`${component}: attrs.${part} repeats ${name}, which the part sets itself`);
    }
    if (typeof value !== 'string') {
      throw new TypeError(`${component}: attrs.${part}.${name} is not a string`);
    }
    return [name, value] as const;
  });
  return [...own, ...extra];
}

function checkedParts(component: Component, attrs: object, parts: readonly string[]): void {
  for (const part of Object.keys(attrs)) {
    if (!parts.includes(part)) throw new TypeError(`${component}: attrs has an unknown part ${part}`);
  }
}

// React 19's own test for a javascript: URL, so both renderers refuse the same hrefs.
const JAVASCRIPT_URL = /^[\u0000-\u001F ]*j[\r\n\t]*a[\r\n\t]*v[\r\n\t]*a[\r\n\t]*s[\r\n\t]*c[\r\n\t]*r[\r\n\t]*i[\r\n\t]*p[\r\n\t]*t[\r\n\t]*:/i;

function checkedHref(component: Component, where: string, href: string): string {
  if (JAVASCRIPT_URL.test(href)) throw new TypeError(`${component}: the ${where} href is a javascript: URL`);
  return href;
}

function icon(className: string, paths: readonly string[], viewBox = '0 0 24 24'): Icon {
  return {
    attrs: [
      ['class', className],
      ['viewBox', viewBox],
      ['aria-hidden', 'true'],
      ['focusable', 'false'],
    ],
    paths,
  };
}

// One geometric contrast disc; CSS rotates it 180deg while dark shows.
const THEME_ICON = icon(
  'site-header__theme-icon',
  [
    'M10 2.75a7.25 7.25 0 1 0 0 14.5a7.25 7.25 0 1 0 0-14.5',
    'M10 2.75A7.25 7.25 0 0 0 10 17.25Z',
  ],
  '0 0 20 20',
);
// Simple Icons' GitHub mark (CC0), as khe.ee has shown it.
const GITHUB_PATH =
  'M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z';
const CODE_ICON = icon('site-header__code-icon', [GITHUB_PATH]);
const CHEVRON = icon('site-header__rooms-chevron', ['M6 9l6 6 6-6']);

/** The KHE.ee mark both renderers draw, the same drawing as `src/mark.svg` (a test holds the two together). */
export interface Mark {
  readonly attrs: Pairs;
  readonly faces: readonly { readonly className: string; readonly d: string }[];
  readonly letters: readonly { readonly d: string; readonly transform: string }[];
}

const MARK: Mark = {
  attrs: [
    ['class', 'site-header__mark'],
    ['viewBox', '0 0 160 160'],
    ['aria-hidden', 'true'],
    ['focusable', 'false'],
  ],
  // A hexagon with its corners 66 from 80,80, its outline 3.5 further out and rounded by 3.5. The left face
  // also runs under the other two, inside the outline, so no ground shows through where the faces meet.
  faces: [
    { className: 'site-header__mark-left', d: 'M80 149.5A3.5 3.5 0 0 1 78.25 149.03L21.05 116.03A3.5 3.5 0 0 1 19.3 113L19.3 47A3.5 3.5 0 0 1 19.77 45.25L140.23 45.25Z' },
    { className: 'site-header__mark-right', d: 'M80 80L140.23 45.25A3.5 3.5 0 0 1 140.7 47L140.7 113A3.5 3.5 0 0 1 138.95 116.03L81.75 149.03A3.5 3.5 0 0 1 80 149.5Z' },
    { className: 'site-header__mark-top', d: 'M80 80L19.77 45.25A3.5 3.5 0 0 1 21.05 43.97L78.25 10.97A3.5 3.5 0 0 1 81.75 10.97L138.95 43.97A3.5 3.5 0 0 1 140.23 45.25Z' },
  ],
  letters: [
    { d: 'M.3 .24V.76M.7 .24L.33 .5L.7 .76', transform: 'matrix(57.16 -33 57.16 33 22.84 47)' },
    { d: 'M.3 .24V.76M.7 .24V.76M.3 .5H.7', transform: 'matrix(57.16 33 0 66 22.84 47)' },
    { d: 'M.32 .24V.76M.32 .24H.7M.32 .5H.62M.32 .76H.7', transform: 'matrix(57.16 -33 0 66 80 80)' },
  ],
};

// One header per page, so the list's id is fixed.
const ROOMS_MENU_ID = 'khe-rooms';

export interface SiteHeaderLocale<Code extends string = string> {
  /** Goes into `data-lang-option`. */
  readonly code: Code;
  /** The button's text, e.g. `ET`. */
  readonly label: string;
  /** Extra attributes for this locale's button. */
  readonly attrs?: Attrs;
}

export interface SiteHeaderContext<Node> {
  /** The app's name, in place of the room's own. */
  readonly title: Node;
  /** Makes the title a link. */
  readonly href?: string;
}

/**
 * The rooms menu (estate ADR-035 point 6): its button and a box per room. After the button comes
 * the current room's logo and, unless `context` names it, its name; the front page has neither.
 */
export interface SiteHeaderRooms {
  readonly current: RoomId;
  /** The language of the room names, and the `lang` of their hrefs. */
  readonly locale: RoomLocale;
  /** Replaces the current room's href as given, e.g. the trip atlas's own root. */
  readonly currentHref?: string;
}

/** What a demo's header says of it (estate ADR-035 point 11, docs/decisions/006). */
export interface SiteHeaderDemo {
  /** Two or three words under the page's name, e.g. `Made-up house`. */
  readonly note: string;
  /** The real site, for the family's link at the end of the rooms menu. */
  readonly href: string;
}

/** The page's own code on GitHub (estate ADR-035 point 6). The words are the package's. */
export interface SiteHeaderCode {
  readonly href: string;
}

/**
 * Marks a product page, one with the frame and the product view (estate ADR-035 point 11). The
 * page embeds `viewInitScript(root)` from `@khelias/ui/view` itself.
 */
export interface SiteHeaderProduct {
  /** The product's path, e.g. `/stories/`. */
  readonly root: string;
}

export interface SiteHeaderPartAttrs {
  readonly brand?: Attrs;
  /** The rooms button. */
  readonly rooms?: Attrs;
  /** The name after the button. */
  readonly title?: Attrs;
  readonly theme?: Attrs;
  readonly switcher?: Attrs;
  /** The note under a demo's name, only with `demo`. */
  readonly demoNote?: Attrs;
}

/**
 * What both renderers take. `Node` is the type of the title (a string, or a
 * React node); `Code` narrows the locale codes to the app's own type, e.g. `'et' | 'en'`.
 */
export interface SiteHeaderBaseOptions<Node, Code extends string = string> {
  /** The KHE.ee mark: where it leads and its accessible name. */
  readonly brand: { readonly href: string; readonly label: string };
  /** Every page but the khe.ee landing has it. */
  readonly rooms?: SiteHeaderRooms;
  readonly context?: SiteHeaderContext<Node>;
  /** A light/dark toggle in front of the switcher; `label` is its accessible name, e.g. `Dark theme`. */
  readonly themeToggle?: { readonly label: string };
  readonly locales: readonly SiteHeaderLocale<Code>[];
  readonly activeLocale: Code;
  /** The switcher group's accessible name, e.g. `Keel`. */
  readonly languageLabel: string;
  /** Over a page laid out with `position: fixed`; see `--host-h` in the CSS. */
  readonly fixed?: boolean;
  /** A demo's note and family link, shown in the frame view; needs `rooms` and a title. */
  readonly demo?: SiteHeaderDemo;
  /** A link in front of the theme toggle from 48rem, in the rooms menu below that; needs `rooms`. */
  readonly code?: SiteHeaderCode;
  readonly product?: SiteHeaderProduct;
  readonly attrs?: SiteHeaderPartAttrs;
}

const HEADER_PARTS = ['brand', 'rooms', 'title', 'theme', 'switcher', 'demoNote'] as const;

const logoAttrs = (room: RoomId): Pairs => [
  ['class', 'site-header__logo'],
  ['data-khe-logo', room],
  ['aria-hidden', 'true'],
];

/** A link to a room, where the app may lead the current one to its own address; setRoomsLocale reads both marks. */
function roomLink({ current, currentHref, locale }: SiteHeaderRooms, room: Room): Pairs {
  const own = room.id === current ? currentHref : undefined;
  if (own === undefined && !room.href) return [['data-khe-room', room.id]];
  return [
    ['data-khe-room', room.id],
    ['href', own === undefined ? hrefWithLang(room, checkedRoomLocale(locale)) : checkedHref('site-header', 'rooms.currentHref', own)],
    ...(own === undefined ? [] : [['data-khe-room-own', ''] as const]),
  ];
}

function prepareRooms(rooms: SiteHeaderRooms, attrs: Attrs | undefined) {
  const current = roomById(rooms.current);
  const locale = checkedRoomLocale(rooms.locale);
  return {
    button: withAttrs(
      'site-header',
      'rooms',
      [
        ['class', 'site-header__rooms'],
        ['type', 'button'],
        ['popovertarget', ROOMS_MENU_ID],
        ['data-khe-room', current.id],
        ['aria-label', roomsButtonName(current, locale)],
      ],
      attrs,
    ),
    chevron: CHEVRON,
    menu: [
      ['class', 'site-header__rooms-menu'],
      ['id', ROOMS_MENU_ID],
      ['popover', ''],
      ['aria-label', ROOMS_LABEL[locale]],
    ] as Pairs,
    items: MENU_ROOMS.map((room) => {
      const link = roomLink(rooms, room);
      const open = link.some(([name]) => name === 'href');
      return {
        id: room.id,
        attrs: [
          ['class', 'site-header__room'],
          ...link,
          // out of the tab order, and still read out as a link that does not work yet
          ...(open ? [] : ([['role', 'link'], ['aria-disabled', 'true']] as const)),
          ['aria-label', roomItemName(room, locale, open)],
          ...(room.id === current.id ? [['aria-current', 'true'] as const] : []),
        ] as Pairs,
        name: room.name[locale],
        // The front page's box is the mark itself, which needs no logo.
        logo: room.id === 'home' ? undefined : logoAttrs(room.id),
        soon: open ? undefined : SOON_LABEL[locale],
      };
    }),
  };
}

/**
 * The checked parts of the header, in contract order, that both renderers only lay
 * out. `dark` sets the toggle's `aria-pressed`. Throws on options that would render
 * a broken header, attrs of a toggle not rendered included.
 */
export function prepareHeader<Node, Code extends string>(options: SiteHeaderBaseOptions<Node, Code>, dark = false) {
  const { brand, rooms, context, themeToggle, locales, activeLocale, languageLabel, fixed, demo, code, product, attrs = {} } = options;
  if (locales.length === 0) throw new TypeError('site-header: locales is empty');
  if (new Set(locales.map((locale) => locale.code)).size !== locales.length) {
    throw new TypeError('site-header: two locales have the same code');
  }
  if (!locales.some((locale) => locale.code === activeLocale)) {
    throw new TypeError(`site-header: activeLocale ${activeLocale} is not one of the locales`);
  }
  checkedParts('site-header', attrs, HEADER_PARTS);
  if (attrs.theme && !themeToggle) throw new TypeError('site-header: attrs.theme without themeToggle');
  if (attrs.rooms && !rooms) throw new TypeError('site-header: attrs.rooms without rooms');
  if (demo && !rooms) throw new TypeError('site-header: demo without rooms');
  // A phone has the link only in the menu.
  if (code && !rooms) throw new TypeError('site-header: code without rooms');
  // The front page has no name of its own beside the mark.
  const room = rooms && rooms.current !== 'home' ? roomById(rooms.current) : undefined;
  // The product view shows only the title on the left, so a product needs one.
  if (product && !context && !room) throw new TypeError('site-header: product without a title');
  // The note stands under the title.
  if (demo && !context && !room) throw new TypeError('site-header: demo without a title');
  if (attrs.demoNote && !demo) throw new TypeError('site-header: attrs.demoNote without demo');
  const part = (name: string, own: Pairs, extra: Attrs | undefined) => withAttrs('site-header', name, own, extra);
  const headerClass = fixed ? 'site-header site-header--fixed' : 'site-header';
  const contextHref: Pairs = context?.href === undefined ? [] : [['href', checkedHref('site-header', 'context', context.href)]];
  // The name an app gives, else the room's own, which leads to the room.
  const named: { name: Node | string; href: Pairs } | undefined = context
    ? { name: context.title, href: contextHref }
    : rooms && room && { name: room.name[checkedRoomLocale(rooms.locale)], href: roomLink(rooms, room) };
  // On the name rather than the link, whose logo a page script that writes text would wipe.
  // Checked even without a title, so a bad name fails on every page, not only some.
  const titleText = part('title', [['class', 'site-header__title-text']], attrs.title);

  return {
    header: product
      ? ([['class', headerClass], ['data-khe-product', checkedProductRoot(product.root)]] as Pairs)
      : ([['class', headerClass]] as Pairs),
    brand: part(
      'brand',
      [
        ['class', 'site-header__brand brand-mark'],
        ['href', checkedHref('site-header', 'brand', brand.href)],
        ['aria-label', brand.label],
      ],
      attrs.brand,
    ),
    mark: MARK,
    rooms: rooms && prepareRooms(rooms, attrs.rooms),
    title: named && {
      tag: named.href.some(([name]) => name === 'href') ? ('a' as const) : ('strong' as const),
      attrs: [['class', 'site-header__title'], ...named.href] as Pairs,
      text: titleText,
      logo: room && logoAttrs(room.id),
      name: named.name,
    },
    theme: themeToggle && {
      attrs: part(
        'theme',
        [
          ['class', 'site-header__theme'],
          ['type', 'button'],
          ['aria-label', themeToggle.label],
          ['aria-pressed', String(dark)],
        ],
        attrs.theme,
      ),
      icon: THEME_ICON,
    },
    switcher: part(
      'switcher',
      [
        ['class', 'language-switcher'],
        ['role', 'group'],
        ['aria-label', languageLabel],
      ],
      attrs.switcher,
    ),
    demo: demo && rooms && {
      note: { attrs: part('demoNote', [['class', 'site-header__demo-note']], attrs.demoNote), text: demo.note },
      link: {
        attrs: [
          ['class', 'site-header__demo-link'],
          ['href', checkedHref('site-header', 'demo', demo.href)],
        ] as Pairs,
        text: FAMILY_LINK_LABEL[checkedRoomLocale(rooms.locale)],
      },
    },
    code: code && rooms && {
      link: [
        ['class', 'site-header__code'],
        ['href', checkedHref('site-header', 'code', code.href)],
      ] as Pairs,
      menuLink: [
        ['class', 'site-header__menu-code'],
        ['href', code.href],
      ] as Pairs,
      icon: CODE_ICON,
      textAttrs: [['class', 'site-header__code-text']] as Pairs,
      text: CODE_LINK_LABEL[checkedRoomLocale(rooms.locale)],
    },
    buttons: locales.map(({ code, label, attrs: extra }) => ({
      code,
      label,
      attrs: part(
        'button',
        [
          ['type', 'button'],
          ['data-lang-option', code],
          ['aria-pressed', String(code === activeLocale)],
        ],
        extra,
      ),
    })),
  };
}

// The LinkedIn mark is Simple Icons' (CC0) too.
const FOOTER_ICONS = {
  github: icon('site-footer__icon', [GITHUB_PATH]),
  linkedin: icon('site-footer__icon', [
    'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 1 1 0-4.125 2.062 2.062 0 0 1 0 4.125zM7.119 20.452H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z',
  ]),
} as const;

export interface SiteFooterLink<Node> {
  readonly label: Node;
  readonly href: string;
  /** A built-in brand mark in front of the label. */
  readonly icon?: keyof typeof FOOTER_ICONS;
  readonly attrs?: Attrs;
}

/** The KHE.ee link of the product view: a link without an icon. */
export type SiteFooterHome<Node> = Omit<SiteFooterLink<Node>, 'icon'>;

/** The link to the page's own code: its mark is always GitHub's. */
export type SiteFooterCode<Node> = Omit<SiteFooterLink<Node>, 'icon'>;

export interface SiteFooterLine<Node> {
  readonly text: Node;
  readonly attrs?: Attrs;
}

export interface SiteFooterPartAttrs {
  readonly footer?: Attrs;
  readonly nav?: Attrs;
}

/** What both footer renderers take. `Node` is the type of link labels and lines. */
export interface SiteFooterBaseOptions<Node> {
  /** The link list's accessible name, e.g. `Page links`. */
  readonly label: string;
  /** The KHE.ee link in front of the links, shown in the product view only (estate ADR-035 point 11). */
  readonly home?: SiteFooterHome<Node>;
  /**
   * The page's own code, first after `home`, with the GitHub mark; below 48rem a pill on a row of
   * its own. `attrs` go on its text, so a page script that writes it leaves the mark.
   */
  readonly code?: SiteFooterCode<Node>;
  /** In order; at least one, unless there is `code`. */
  readonly links: readonly SiteFooterLink<Node>[];
  /** Lines of text under the links, e.g. where the site is hosted. */
  readonly lines?: readonly SiteFooterLine<Node>[];
  readonly attrs?: SiteFooterPartAttrs;
}

const FOOTER_PARTS = ['footer', 'nav'] as const;

/** The checked parts of the footer, in contract order, that both renderers only lay out. */
export function prepareFooter<Node>(options: SiteFooterBaseOptions<Node>) {
  const { label, home, code, links, lines = [], attrs = {} } = options;
  if (links.length === 0 && !code) throw new TypeError('site-footer: links is empty');
  checkedParts('site-footer', attrs, FOOTER_PARTS);
  const part = (name: string, own: Pairs, extra: Attrs | undefined) => withAttrs('site-footer', name, own, extra);
  const anchor = (name: string, where: string, own: Pairs, link: SiteFooterHome<Node>) => ({
    label: link.label,
    attrs: part(name, [...own, ['href', checkedHref('site-footer', where, link.href)]], link.attrs),
  });

  return {
    footer: part('footer', [['class', 'site-footer']], attrs.footer),
    nav: part('nav', [['aria-label', label]], attrs.nav),
    // The home and code links come first, so CSS finds the divider after each.
    links: [
      ...(home ? [{ ...anchor('home', 'home', [['class', 'site-footer__home']], home), icon: undefined, text: undefined }] : []),
      ...(code
        ? [
            {
              ...anchor('code', 'code', [['class', 'site-footer__code']], { label: code.label, href: code.href }),
              icon: FOOTER_ICONS.github,
              text: part('code', [['class', 'site-footer__code-text']], code.attrs),
            },
          ]
        : []),
      ...links.map((link, index) => {
        if (link.icon !== undefined && !Object.hasOwn(FOOTER_ICONS, link.icon)) throw new TypeError(`site-footer: unknown icon ${link.icon}`);
        return { ...anchor('link', `links[${index}]`, [], link), icon: link.icon === undefined ? undefined : FOOTER_ICONS[link.icon], text: undefined };
      }),
    ],
    // Hidden from assistive technology, which lists the links anyway.
    divider: [
      ['class', 'site-footer__divider'],
      ['aria-hidden', 'true'],
    ] as Pairs,
    lines: lines.map((line) => ({
      text: line.text,
      attrs: part('line', [['class', 'site-footer__line']], line.attrs),
    })),
  };
}
