// The family language rule (estate ADR-014 point 9): `?lang` from the address, then the
// choice stored under the consumer's key, then the consumer's own default. Only a press on
// the switcher is stored: rooms on one origin share the key, and every room link carries a
// `?lang`, chosen or not. Imports nothing and touches no DOM at load, like theme.ts.

const PARAM = 'lang';
// The parameter links carried before `lang`; still read, and dropped when the address is written.
const LEGACY_PARAM = 'locale';

function known<L extends string>(value: string | null, locales: readonly L[]): L | null {
  return locales.find((locale) => locale === value) ?? null;
}

/** The language the address names, `?lang` or the older `?locale`; `null` when neither is one of `locales`. */
export function readUrlLocale<L extends string>(locales: readonly L[]): L | null {
  const params = new URLSearchParams(window.location.search);
  return known(params.get(PARAM), locales) ?? known(params.get(LEGACY_PARAM), locales);
}

export interface LocaleOptions<L extends string> {
  /** The storage key, e.g. `app_locale`, shared by the pages of an origin that should agree. */
  readonly key: string;
  readonly locales: readonly L[];
  /** Shown when neither the address nor storage names one of `locales`. */
  readonly fallback: NoInfer<L>;
}

/** The language to show at load. Stores nothing, so a link's language holds for this visit only. */
export function readLocale<L extends string>({ key, locales, fallback }: LocaleOptions<L>): L {
  try {
    return readUrlLocale(locales) ?? known(window.localStorage.getItem(key), locales) ?? fallback;
  } catch {
    // Blocked storage, reached only when the address names no language.
    return fallback;
  }
}

/**
 * Puts the language into the address as `?lang`, in place of the history entry; the other
 * parameters, the hash and `history.state` stay.
 */
export function syncUrlLocale(locale: string): void {
  const url = new URL(window.location.href);
  url.searchParams.set(PARAM, locale);
  url.searchParams.delete(LEGACY_PARAM);
  // The whole address: a path that starts with `//` would by itself read as another host, and throw.
  window.history.replaceState(window.history.state, '', url.href);
}

/** For a press on the switcher: stores the language and puts it into the address, where it would else be outranked. */
export function chooseLocale(locale: string, key: string): void {
  try {
    window.localStorage.setItem(key, locale);
  } catch {
    // Blocked storage: the choice holds while the address carries it.
  }
  syncUrlLocale(locale);
}
