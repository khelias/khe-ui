// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { chooseLocale, readLocale, readUrlLocale, syncUrlLocale } from '../src/locale.js';
import { blockStorage } from './dom.js';

const KEY = 'app_locale';
const LOCALES = ['et', 'en'] as const;
const read = () => readLocale({ key: KEY, locales: LOCALES, fallback: 'et' });
const stored = () => window.localStorage.getItem(KEY);
const address = () => `${window.location.pathname}${window.location.search}${window.location.hash}`;
const open = (path: string, state: unknown = null) => window.history.replaceState(state, '', path);

afterEach(() => {
  vi.restoreAllMocks();
  window.localStorage.clear();
  open('/stories/');
});

describe('readLocale', () => {
  it('takes the address, then the stored choice, then the fallback', () => {
    expect(read()).toBe('et');
    window.localStorage.setItem(KEY, 'en');
    expect(read()).toBe('en');
    open('/stories/?lang=et');
    expect(read()).toBe('et');
  });

  it('shows a language from a link without storing it', () => {
    open('/stories/?lang=en');
    expect(read()).toBe('en');
    expect(stored()).toBeNull();
    open('/stories/');
    expect(read()).toBe('et');
  });

  it('leaves a stored choice alone when a link names another language', () => {
    window.localStorage.setItem(KEY, 'et');
    open('/stories/?lang=en');
    expect(read()).toBe('en');
    expect(stored()).toBe('et');
  });

  it('passes over a value that is not one of the languages', () => {
    window.localStorage.setItem(KEY, 'en');
    open('/stories/?lang=ru');
    expect(read()).toBe('en');
    window.localStorage.setItem(KEY, 'ru');
    expect(read()).toBe('et');
  });

  it('falls back when storage is blocked', () => {
    blockStorage();
    expect(read()).toBe('et');
    open('/stories/?lang=en');
    expect(read()).toBe('en');
  });
});

describe('readUrlLocale', () => {
  it('reads the older parameter behind the current one', () => {
    expect(readUrlLocale(LOCALES)).toBeNull();
    open('/stories/?locale=en');
    expect(readUrlLocale(LOCALES)).toBe('en');
    open('/stories/?lang=et&locale=en');
    expect(readUrlLocale(LOCALES)).toBe('et');
    open('/stories/?lang=ru&locale=en');
    expect(readUrlLocale(LOCALES)).toBe('en');
  });
});

describe('chooseLocale', () => {
  it('is remembered by a later visit without a language in the address', () => {
    chooseLocale('en', KEY);
    expect(stored()).toBe('en');
    open('/stories/');
    expect(read()).toBe('en');
  });

  it('replaces a language that came from a link, in storage and in the address', () => {
    open('/stories/?lang=en');
    chooseLocale('et', KEY);
    expect(stored()).toBe('et');
    expect(address()).toBe('/stories/?lang=et');
    expect(read()).toBe('et');
  });

  it('still puts the language into the address when storage is blocked', () => {
    blockStorage();
    chooseLocale('en', KEY);
    expect(address()).toBe('/stories/?lang=en');
    expect(read()).toBe('en');
  });
});

describe('syncUrlLocale', () => {
  it('drops the older parameter and keeps the rest of the address and the history entry', () => {
    const state = { behind: '?lang=et' };
    open('/stories/?kood=ab12&locale=et#kuu', state);
    const entries = window.history.length;
    syncUrlLocale('en');
    expect(address()).toBe('/stories/?kood=ab12&lang=en#kuu');
    expect(window.history.state).toEqual(state);
    expect(window.history.length).toBe(entries);
    expect(stored()).toBeNull();
  });

  it('stays on the page when its path starts with two slashes', () => {
    open(`${window.location.origin}//stories/`);
    syncUrlLocale('en');
    expect(window.location.href).toBe(`${window.location.origin}//stories/?lang=en`);
  });
});
