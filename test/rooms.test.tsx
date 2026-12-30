// @vitest-environment happy-dom
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SiteHeader } from '../src/react.js';
import { MENU_ROOMS, ROOMS, ROOM_IDS, roomHref, setRoomsLocale } from '../src/rooms.js';
import { renderSiteHeader } from '../src/site-header.js';
import { normalise, parse } from './dom.js';

const header = (currentHref?: string) =>
  parse(
    renderSiteHeader({
      brand: { href: '/', label: 'KHE' },
      rooms: { current: 'trips', locale: 'en', ...(currentHref === undefined ? {} : { currentHref }) },
      locales: [{ code: 'en', label: 'EN' }],
      activeLocale: 'en',
      languageLabel: 'Language',
    }),
  );

describe('ROOMS', () => {
  it('lists the rooms in order, the games hub outside the menu', () => {
    expect(ROOM_IDS).toEqual(['house', 'workshop', 'stories', 'trips', 'study', 'adventure', 'server', 'agents', 'globe', 'makett', 'home', 'games']);
    expect(MENU_ROOMS.map((room) => room.id)).toEqual(ROOM_IDS.slice(0, 11));
    expect(ROOMS.map((room) => room.id)).toEqual([...ROOM_IDS]);
  });

  it('names and notes every room in both locales, and gives an open one a public https address', () => {
    for (const room of ROOMS) {
      for (const locale of ['et', 'en'] as const) {
        expect(room.name[locale]).toMatch(/\S/);
        expect(room.note[locale]).toMatch(/\S/);
      }
      if (room.id === 'makett') expect(room.href).toBeUndefined();
      else expect(room.href).toMatch(/^https:\/\/(?:games\.|kuul\.)?khe\.ee\/(?:[a-z]+\/)?$/);
    }
  });
});

describe('roomHref', () => {
  it('adds the lang parameter', () => {
    expect(roomHref('home', 'et')).toBe('https://khe.ee/?lang=et');
    expect(roomHref('server', 'en')).toBe('https://khe.ee/architecture/?lang=en');
  });

  it('refuses an unknown room or locale', () => {
    expect(() => roomHref('attic' as never, 'et')).toThrow(/unknown room attic/);
    expect(() => roomHref('home', 'fi' as never)).toThrow(/unknown locale fi/);
  });

  it('has no address for a room not open yet', () => {
    expect(() => roomHref('makett', 'et')).toThrow(/makett is not open yet/);
  });
});

describe('setRoomsLocale', () => {
  it('rewrites the page\'s name, both labels, and every name and href', () => {
    const doc = header();
    setRoomsLocale(doc, 'et');
    expect(doc.querySelector('.site-header__title')!.getAttribute('href')).toBe('https://khe.ee/trips/?lang=et');
    expect(doc.querySelector('.site-header__title .site-header__logo')).not.toBeNull();
    expect(doc.querySelector('.site-header__rooms')!.getAttribute('aria-label')).toBe('Retk, Toad');
    expect(doc.querySelector('.site-header__rooms-menu')!.getAttribute('aria-label')).toBe('Toad');
    const items = [...doc.querySelectorAll('a.site-header__room')];
    expect(items.map((item) => item.querySelector('.site-header__room-name')!.textContent)).toEqual(MENU_ROOMS.map((room) => room.name.et));
    expect(items.map((item) => item.getAttribute('aria-label'))).toEqual(MENU_ROOMS.map((room) => `${room.name.et}, ${room.note.et}${room.href ? '' : ', Varsti'}`));
    expect(items.map((item) => item.getAttribute('href'))).toEqual(MENU_ROOMS.map(({ id, href }) => (href ? roomHref(id, 'et') : null)));
    expect(doc.querySelector('[aria-current="true"]')!.getAttribute('data-khe-room')).toBe('trips');
    setRoomsLocale(doc, 'en');
    expect(doc.querySelector('.site-header__rooms')!.getAttribute('aria-label')).toBe('Retk, Rooms');
    expect(items[0]!.getAttribute('aria-label')).toBe('Home automation, Running the house, a demo');
    expect(items[0]!.getAttribute('href')).toBe('https://khe.ee/ha/?lang=en');
    const games = parse(renderSiteHeader({ brand: { href: '/', label: 'KHE' }, rooms: { current: 'games', locale: 'en' }, locales: [{ code: 'en', label: 'EN' }], activeLocale: 'en', languageLabel: 'Language' }));
    setRoomsLocale(games, 'et');
    expect(games.querySelector('.site-header__title')!.textContent).toBe('Mängud');
  });

  it('leaves a name the app gave alone', () => {
    const doc = parse(renderSiteHeader({ brand: { href: '/', label: 'KHE' }, rooms: { current: 'trips', locale: 'en' }, context: { title: 'Rome', href: '/rome' }, locales: [{ code: 'en', label: 'EN' }], activeLocale: 'en', languageLabel: 'Language' }));
    setRoomsLocale(doc, 'et');
    const title = doc.querySelector('.site-header__title')!;
    expect([title.textContent, title.getAttribute('href')]).toEqual(['Rome', '/rome']);
  });

  it('gives the same menu as a fresh render in that locale, from either renderer', () => {
    const options = {
      brand: { href: '/', label: 'KHE' },
      locales: [{ code: 'en', label: 'EN' }],
      activeLocale: 'en',
      languageLabel: 'Language',
      demo: { note: 'Demo', href: 'https://example.org/' },
      code: { href: 'https://github.com/x/y' },
    };
    const menu = (doc: ParentNode) => ['.site-header__rooms', '.site-header__rooms-menu', '.site-header__title', '.site-header__code'].map((part) => doc.querySelector(part)!.outerHTML).join('');
    const fresh = parse(renderSiteHeader({ ...options, rooms: { current: 'games', locale: 'et' } }));
    const switched = parse(renderSiteHeader({ ...options, rooms: { current: 'games', locale: 'en' } }));
    setRoomsLocale(switched, 'et');
    expect(menu(switched)).toBe(menu(fresh));
    const react = parse(renderToStaticMarkup(<SiteHeader {...options} rooms={{ current: 'games', locale: 'en' }} />));
    setRoomsLocale(react, 'et');
    expect(normalise(menu(react)).replace(/ popoverTarget="/, ' popovertarget="')).toBe(normalise(menu(fresh)));
  });

  it('leaves the href of the app\'s own item alone', () => {
    const doc = header('/');
    setRoomsLocale(doc, 'et');
    const trips = doc.querySelector('a.site-header__room[data-khe-room="trips"]')!;
    expect(doc.querySelector('.site-header__title')!.getAttribute('href')).toBe('/');
    expect(trips.getAttribute('href')).toBe('/');
    expect(trips.querySelector('.site-header__room-name')!.textContent).toBe('Retk');
    expect(doc.querySelector('a[data-khe-room="home"]')!.getAttribute('href')).toBe('https://khe.ee/?lang=et');
  });

  it('refuses an unknown locale and leaves the menu as it was', () => {
    const doc = header();
    expect(() => setRoomsLocale(doc, 'fi' as never)).toThrow(/unknown locale fi/);
    expect(doc.querySelector('.site-header__rooms-menu')!.getAttribute('aria-label')).toBe('Rooms');
  });

  it('refuses an unknown room before writing anything', () => {
    const doc = header();
    doc.querySelector('a[data-khe-room="server"]')!.setAttribute('data-khe-room', 'attic');
    expect(() => setRoomsLocale(doc, 'et')).toThrow(/unknown room attic/);
    expect(doc.querySelector('.site-header__rooms')!.getAttribute('aria-label')).toBe('Retk, Rooms');
    expect(doc.querySelector('a[data-khe-room="home"]')!.getAttribute('aria-label')).toBe('Front page, khe.ee');
    expect(doc.querySelector('a[data-khe-room="home"]')!.getAttribute('href')).toBe('https://khe.ee/?lang=en');
  });

  it('does nothing on a page without the menu', () => {
    const doc = parse('<header class="site-header"></header>');
    expect(() => setRoomsLocale(doc, 'et')).not.toThrow();
  });
});
