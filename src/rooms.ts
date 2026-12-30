// The KHE rooms the header's menu lists (estate ADR-035 points 6 and 7), in order: the boxes of
// khe.ee's front page and the front page itself. Imports nothing and touches no DOM at load, so
// khe-sites can serve dist/rooms.js as it is.

export type RoomLocale = 'et' | 'en';

export const ROOM_IDS = ['house', 'workshop', 'stories', 'trips', 'study', 'adventure', 'server', 'agents', 'globe', 'makett', 'home', 'games'] as const;

export type RoomId = (typeof ROOM_IDS)[number];

export interface Room {
  readonly id: RoomId;
  readonly name: Readonly<Record<RoomLocale, string>>;
  /** What the room is, said after its name to a screen reader. */
  readonly note: Readonly<Record<RoomLocale, string>>;
  /** The public address, without `lang`. A room without one is not open yet: its box says so and leads nowhere. */
  readonly href?: string;
}

export const ROOMS: readonly Room[] = [
  {
    id: 'house',
    name: { et: 'Koduautomaatika', en: 'Home automation' },
    note: { et: 'Maja juhtimine, demo', en: 'Running the house, a demo' },
    href: 'https://khe.ee/ha/',
  },
  {
    id: 'workshop',
    name: { et: 'Riiul', en: 'Shelf' },
    note: { et: 'Detailid, mida ise kavandame ja prindime', en: 'Parts we design and print' },
    href: 'https://khe.ee/workshop/',
  },
  {
    id: 'stories',
    name: { et: 'Unejänku', en: 'Sleepy Bunny' },
    note: { et: 'Etteloetud unejutud', en: 'Bedtime stories, read aloud' },
    href: 'https://khe.ee/stories/',
  },
  {
    id: 'trips',
    name: { et: 'Retk', en: 'Retk' },
    note: { et: 'Pere reisid, demo', en: 'Family trips, a demo' },
    href: 'https://khe.ee/trips/',
  },
  {
    id: 'study',
    name: { et: 'Lallipall', en: 'Lallipall' },
    note: { et: 'Õppemängud lastele', en: 'Learning games for children' },
    href: 'https://games.khe.ee/study/',
  },
  {
    id: 'adventure',
    name: { et: 'AI Seiklus', en: 'AI Adventure' },
    note: { et: 'Seltskonnamäng', en: 'A party game' },
    href: 'https://games.khe.ee/adventure/',
  },
  {
    id: 'server',
    name: { et: 'Koduserver', en: 'Home server' },
    note: { et: 'Kuidas see kõik töötab', en: 'How all of this runs' },
    href: 'https://khe.ee/architecture/',
  },
  {
    id: 'agents',
    name: { et: 'Agendid', en: 'Agents' },
    note: { et: 'Kuidas seda kõike ehitatakse', en: 'How all of this is built' },
    href: 'https://khe.ee/agents/',
  },
  {
    id: 'globe',
    name: { et: 'Lumekuul', en: 'Snow globe' },
    note: { et: 'Vaata oma kodu klaaskuulis', en: 'See your home in a globe' },
    href: 'https://kuul.khe.ee/',
  },
  { id: 'makett', name: { et: 'Taskukodu', en: 'Taskukodu' }, note: { et: 'Sinu maja makett', en: 'Your house, to scale' } },
  { id: 'home', name: { et: 'Avaleht', en: 'Front page' }, note: { et: 'khe.ee', en: 'khe.ee' }, href: 'https://khe.ee/' },
  {
    id: 'games',
    name: { et: 'Mängud', en: 'Games' },
    note: { et: 'Õppemängud ja AI Seiklus', en: 'Learning games and AI Adventure' },
    href: 'https://games.khe.ee/',
  },
];

/** The menu's rooms. The games hub is left out: both its games have a box of their own. */
export const MENU_ROOMS: readonly Room[] = ROOMS.filter((room) => room.id !== 'games');

/** The list's accessible name, also the end of the button's, after the room name. */
export const ROOMS_LABEL: Readonly<Record<RoomLocale, string>> = { et: 'Toad', en: 'Rooms' };

/** @internal On the board in the box of a room that is not open yet. */
export const SOON_LABEL: Readonly<Record<RoomLocale, string>> = { et: 'Varsti', en: 'Soon' };

/** @internal A demo's link to the real site, at the end of its menu (docs/decisions/006). */
export const FAMILY_LINK_LABEL: Readonly<Record<RoomLocale, string>> = { et: 'Pere sisselogimine →', en: 'Family sign-in →' };

/** @internal The link to the page's own code, in the header and in its menu. */
export const CODE_LINK_LABEL: Readonly<Record<RoomLocale, string>> = { et: 'Kood GitHubis', en: 'Code on GitHub' };

/** @internal Shared with the renderers; not part of the contract. */
export function checkedRoomLocale(locale: string): RoomLocale {
  if (locale !== 'et' && locale !== 'en') throw new TypeError(`rooms: unknown locale ${locale}`);
  return locale;
}

/** @internal Shared with the renderers; not part of the contract. */
export function roomById(id: string): Room {
  const room = ROOMS.find((candidate) => candidate.id === id);
  if (!room) throw new TypeError(`rooms: unknown room ${id}`);
  return room;
}

// Labels rather than visually hidden text: Chrome puts a space between the flex and grid
// items of the button and the links, so hidden text would read "Games , Rooms".

/** @internal The button's accessible name, e.g. "Games, Rooms". */
export function roomsButtonName(room: Room, locale: RoomLocale): string {
  return `${room.name[locale]}, ${ROOMS_LABEL[locale]}`;
}

/** @internal A room link's accessible name, e.g. "Front page, khe.ee"; one not open yet ends in "Soon". */
export function roomItemName(room: Room, locale: RoomLocale, open = room.href !== undefined): string {
  return [room.name[locale], room.note[locale], ...(open ? [] : [SOON_LABEL[locale]])].join(', ');
}

/** @internal `room.href` with `lang`, for a room and locale already checked. */
export function hrefWithLang(room: Room, locale: RoomLocale): string {
  if (!room.href) throw new TypeError(`rooms: ${room.id} is not open yet`);
  return `${room.href}?lang=${locale}`;
}

/** The room's public address with `?lang=<locale>`, which khe-sites, khe-trips and khe-study read. */
export function roomHref(room: RoomId, locale: RoomLocale): string {
  return hrefWithLang(roomById(room), checkedRoomLocale(locale));
}

/**
 * Rewrites a rendered rooms menu inside `root` to `locale`: the button's and the menu's
 * labels, every room's name, label and href, and the header's own name where it is the
 * room's (`data-khe-room` on the title). An href an app set itself stays
 * (`data-khe-room-own`), and a demo's family link and the code links change only their words. For a page that switches language without re-rendering the header.
 */
export function setRoomsLocale(root: ParentNode, locale: RoomLocale): void {
  const lang = checkedRoomLocale(locale);
  // Every room is looked up before anything is written, so an unknown one leaves the menu whole.
  const found = (selector: string) =>
    [...root.querySelectorAll<HTMLElement>(`${selector}[data-khe-room]`)].map((element) => ({ element, room: roomById(element.dataset.kheRoom ?? '') }));
  const buttons = found('.site-header__rooms');
  const items = found('.site-header__room');
  const titles = found('.site-header__title');
  for (const { element, room } of buttons) element.setAttribute('aria-label', roomsButtonName(room, lang));
  for (const menu of root.querySelectorAll('.site-header__rooms-menu')) menu.setAttribute('aria-label', ROOMS_LABEL[lang]);
  for (const { element, room } of items) element.setAttribute('aria-label', roomItemName(room, lang, element.hasAttribute('href')));
  for (const sign of root.querySelectorAll('.site-header__room-soon')) sign.textContent = SOON_LABEL[lang];
  for (const link of root.querySelectorAll('.site-header__demo-link')) link.textContent = FAMILY_LINK_LABEL[lang];
  for (const text of root.querySelectorAll('.site-header__code-text')) text.textContent = CODE_LINK_LABEL[lang];
  for (const { element, room } of [...items, ...titles]) {
    const name = element.querySelector('.site-header__room-name, .site-header__title-text');
    if (name) name.textContent = room.name[lang];
    if (room.href && !element.hasAttribute('data-khe-room-own')) element.setAttribute('href', hrefWithLang(room, lang));
  }
}
