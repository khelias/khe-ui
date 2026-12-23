import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ROOM_IDS } from '../src/rooms.js';
import { ACTION_HIDES_TITLE, TITLE_WITHOUT_ACTION } from './selectors.js';

const read = (name: string) => readFileSync(new URL(`../src/${name}`, import.meta.url), 'utf8');
const css = read('site-header.css');
const footerCss = read('site-footer.css');

const declarations = (body: string) =>
  new Map([...body.matchAll(/(--[a-z-]+):\s*([^;]+);/g)].map(([, name, value]) => [name!, value!.trim()]));

// The defaults block is the one that declares the font token.
function defaultsOf(source: string, prefix: string): Map<string, string> {
  const block = new RegExp(`\\{([^}]*${prefix}font:[^}]*)\\}`).exec(source)?.[1] ?? '';
  return new Map([...declarations(block)].filter(([name]) => name.startsWith(prefix)));
}
const defaults = defaultsOf(css, '--khe-header-');
const footerDefaults = defaultsOf(footerCss, '--khe-footer-');

// Every rule as its selector and body, comments dropped, media query wrappers skipped.
/** The body of the top-level @media block with this exact query. */
const mediaBlock = (query: string) => new RegExp(`@media \\(${query.replace(/[()]/g, '\\$&')}\\) \\{([\\s\\S]*?)\\n\\}`).exec(css)?.[1] ?? '';

const rules = (source: string) =>
  [...source.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body]) => ({
    selector: selector!.trim(),
    body: body!,
  }));

/** The body of the first rule with exactly this selector. */
const body = (selector: string, from = css) => rules(from).find((rule) => rule.selector === selector)!.body;

type Rgb = [number, number, number];
type Theme = 'light' | 'dark';
const THEMES: readonly Theme[] = ['light', 'dark'];

const LONE_SWITCHER = '.language-switcher:not(.site-header *)';
/** A stylesheet's two dark rules: by the page's own choice, and by the system's. */
const darkSelectors = (target: string) => [`:where(:root[data-theme="dark"] ${target})`, `:where(:root:not([data-theme="light"]) ${target})`];
const HEADER_DARK = darkSelectors(`:is(.site-header, ${LONE_SWITCHER})`);
const FOOTER_DARK = darkSelectors('.site-footer');
const headerDarkRules = rules(css).filter((rule) => HEADER_DARK.includes(rule.selector));
const footerDarkRules = rules(footerCss).filter((rule) => FOOTER_DARK.includes(rule.selector));

const values: Record<Theme, ReadonlyMap<string, string>> = {
  light: new Map([...defaults, ...footerDefaults]),
  dark: new Map([...defaults, ...footerDefaults, ...declarations(headerDarkRules[0]!.body), ...declarations(footerDarkRules[0]!.body)]),
};

/** A default's colour in a theme, through the defaults it points at. */
function colour(name: string, theme: Theme): Rgb {
  const value = values[theme].get(name) ?? '';
  const pointed = /^var\((--[a-z-]+)\)$/.exec(value);
  if (pointed) return colour(pointed[1]!, theme);
  return hex(value, name);
}

function hex(value: string, name = value): Rgb {
  const parts = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(value);
  if (!parts) throw new Error(`${name} is not a hex colour: ${value}`);
  return [parseInt(parts[1]!, 16), parseInt(parts[2]!, 16), parseInt(parts[3]!, 16)];
}

function luminance([r, g, b]: Rgb): number {
  const channel = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function contrast(a: Rgb, b: Rgb): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light! + 0.05) / (dark! + 0.05);
}

const HOME_HIDDEN = ':root:not([data-khe-view="product"]) .site-footer__home,\n:root:not([data-khe-view="product"]) .site-footer__home + .site-footer__divider';

const LITERAL_COLOUR = /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|color-mix)\(/i;

const ROOM_DOTS = ROOM_IDS.map((id) => `--khe-header-room-${id}`);
// The family paper and surface of each theme, from khe-sites' DESIGN.md: the grounds
// a consumer puts the menu on.
const FAMILY_GROUNDS = {
  light: { paper: '#f6f6f2', surface: '#ffffff' },
  dark: { paper: '#0c0e0f', surface: '#15181a' },
};

// Specificity as one number (ids, then classes, attributes and pseudo-classes, then
// types); :where() and its argument count nothing.
function specificity(selector: string): number {
  let rest = '';
  for (let i = 0; i < selector.length; i++) {
    if (!selector.startsWith(':where(', i)) {
      rest += selector[i];
      continue;
    }
    let depth = 0;
    for (i += ':where'.length; i < selector.length; i++) {
      if (selector[i] === '(') depth++;
      else if (selector[i] === ')' && --depth === 0) break;
    }
  }
  const flat = rest.replace(/\[[^\]]*\]/g, '.a').replace(/:not\(|\)/g, ' ');
  const count = (pattern: RegExp) => (flat.match(pattern) ?? []).length;
  return count(/#[\w-]+/g) * 10000 + count(/\.[\w-]+|:(?!:)[\w-]+/g) * 100 + count(/(?:^|[\s>+~])[a-z][\w-]*/gi);
}

describe('site-header.css', () => {
  it('defines a default for every token it uses', () => {
    const used = new Set([...css.matchAll(/var\((--khe-header-[a-z-]+)/g)].map(([, name]) => name!));
    expect(used.size).toBeGreaterThan(20);
    expect([...used].filter((name) => !defaults.has(name))).toEqual([]);
  });

  it.each(THEMES)('gives muted text, an inactive language button and the theme toggle at least 4.5:1 (%s)', (theme) => {
    for (const ground of ['--khe-header-bg', '--khe-header-switcher-bg']) {
      expect(contrast(colour('--khe-header-text-muted', theme), colour(ground, theme)), ground).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('gives the brand weight 700, the names 500 and the buttons 600, and has no font face', () => {
    const weights = [...defaults].filter(([name]) => name.endsWith('-weight'));
    expect(weights).toEqual([['--khe-header-brand-weight', '700'], ['--khe-header-title-weight', '500'], ['--khe-header-button-weight', '600']]);
    expect(css).not.toMatch(/@font-face|@import/);
  });

  it('reads :root only for the theme icon, the dark values and the view, and sets only the defaults\' colours there', () => {
    const rooted = rules(css).filter((rule) => rule.selector.includes(':root'));
    expect(rooted.length).toBeGreaterThanOrEqual(6);
    for (const rule of rooted) {
      if (rule.selector.includes('data-khe-view')) {
        // It may read a token (the title takes the brand's weight) but sets none.
        expect(declarations(rule.body).size).toBe(0);
        const names = [...rule.body.matchAll(/([a-z-]+):/g)].map(([, name]) => name ?? '');
        expect(names).not.toHaveLength(0);
        expect(names.every((name) => /^(?:display|font-size|font-weight|letter-spacing|min-width|justify-content|margin-inline)$/.test(name))).toBe(true);
        continue;
      }
      if (HEADER_DARK.includes(rule.selector)) {
        // Every default that is a colour of its own has a dark one, but the mark's, the same in both.
        const coloured = [...defaults].filter(([name, value]) => value.startsWith('#') && !name.startsWith('--khe-header-mark-')).map(([name]) => name);
        expect([...declarations(rule.body).keys()].sort()).toEqual(coloured.sort());
        expect(rule.body.replace(/--khe-header-[a-z-]+:\s*#[0-9a-f]{6};/g, '').trim()).toBe('');
        continue;
      }
      for (const selector of rule.selector.split(',')) expect(selector.trim()).toMatch(/\.site-header__theme-icon$/);
      expect(rule.body).not.toContain('--');
    }
    expect(headerDarkRules).toHaveLength(2);
    expect(css).toMatch(/@media \(prefers-color-scheme: dark\) \{\s*:where\(:root:not\(\[data-theme="light"\]\) :is\(\.site-header/);
  });

  it('gives both dark rules the same values', () => {
    const [byAttribute, bySystem] = headerDarkRules.map((rule) => declarations(rule.body));
    expect(bySystem).toEqual(byAttribute);
  });

  it('lets a value an app sets on .site-header beat the dark values and the defaults', () => {
    const app = specificity('.site-header');
    expect(app).toBe(100);
    for (const selector of HEADER_DARK) expect(specificity(selector)).toBeLessThan(app);
    expect(specificity(':where(.site-header, .language-switcher:not(.site-header *))')).toBe(0);
    expect(specificity(':root[data-theme="dark"] .site-header__theme-icon')).toBe(300);
  });

  it('colours the dot of every room', () => {
    for (const id of ROOM_IDS) {
      const dot = rules(css).find((rule) => rule.selector === `.site-header__room[data-khe-room="${id}"] > .site-header__room-dot`);
      expect(dot?.body, id).toContain(`var(--khe-header-room-${id})`);
    }
  });

  it('has the menu tokens and the light dots in the defaults block', () => {
    for (const name of ['--khe-header-menu-radius', '--khe-header-menu-bg', '--khe-header-menu-border', '--khe-header-menu-shadow', '--khe-header-menu-current-bg', ...ROOM_DOTS]) {
      expect(defaults.has(name), name).toBe(true);
    }
  });

  // The family's light muted grey is 4.47:1 on its sunken ground (DESIGN.md), a hair under 4.5.
  it.each(THEMES)('gives the rooms list and the demo line readable names and notes (%s)', (theme) => {
    for (const ground of ['--khe-header-menu-bg', '--khe-header-menu-current-bg', '--khe-header-demo-bg']) {
      expect(contrast(colour('--khe-header-text', theme), colour(ground, theme)), ground).toBeGreaterThanOrEqual(4.5);
      expect(contrast(colour('--khe-header-text-muted', theme), colour(ground, theme)), ground).toBeGreaterThanOrEqual(ground === '--khe-header-menu-bg' ? 4.5 : 4.46);
    }
  });

  it.each(THEMES)('gives every %s dot, the .ee and focus at least 3:1 on the family paper and surface', (theme) => {
    for (const name of [...ROOM_DOTS, '--khe-header-suffix', '--khe-header-focus']) {
      for (const ground of ['paper', 'surface'] as const) {
        expect(contrast(colour(name, theme), hex(FAMILY_GROUNDS[theme][ground])), `${name} on ${theme} ${ground}`).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it.each(THEMES)('takes the header\'s ground and the list\'s from the family (%s)', (theme) => {
    expect(colour('--khe-header-bg', theme)).toEqual(hex(FAMILY_GROUNDS[theme].paper));
    expect(colour('--khe-header-menu-bg', theme)).toEqual(hex(FAMILY_GROUNDS[theme].surface));
  });

  it('hides the button, the list and the slash without the Popover API', () => {
    const block = /@supports not selector\(:popover-open\) \{([\s\S]*?)\n\}/.exec(css)?.[1] ?? '';
    const [rule] = rules(block);
    expect(rule!.selector.split(',').map((selector) => selector.trim())).toEqual([
      '.site-header__rooms',
      '.site-header__rooms-menu',
      '.site-header__slash',
    ]);
    expect(rule!.body.trim()).toBe('display: none;');
  });

  // khe-sites' privacy pages put a dash before every li in main.
  it('keeps a page\'s own li rules, element or class scoped, out of the list', () => {
    const all = rules(css);
    const item = all.find((rule) => rule.selector === '.site-header__rooms-menu .site-header__rooms-item');
    expect(specificity(item!.selector)).toBeGreaterThan(specificity('.prose main li'));
    expect(item!.body).toMatch(/display: block;[\s\S]*margin: 0;[\s\S]*padding: 0;/);
    const marks = all.find((rule) => rule.selector.startsWith('.site-header__rooms-menu .site-header__rooms-item::before'));
    expect(marks!.selector.split(',').map((selector) => selector.trim())).toEqual([
      '.site-header__rooms-menu .site-header__rooms-item::before',
      '.site-header__rooms-menu .site-header__rooms-item::after',
    ]);
    expect(specificity('.site-header__rooms-menu .site-header__rooms-item::before')).toBeGreaterThan(specificity('.privacy-page main li::before'));
    expect(marks!.body.trim()).toBe('content: none;');
    const list = all.find((rule) => rule.selector === '.site-header__rooms-menu ul');
    expect(list!.body).toMatch(/margin: 0;[\s\S]*padding: 0;[\s\S]*list-style: none;/);
  });

  it('hides the title and the slash beside an app\'s action at 520px and below', () => {
    const block = mediaBlock('max-width: 520px');
    const rule = rules(block).find((candidate) => candidate.selector.includes(':has(.site-header__actions'));
    expect(rule!.selector).toBe(ACTION_HIDES_TITLE);
    expect(rule!.body.trim()).toBe('display: none;');
  });

  it('hides the room\'s name beside an app\'s title above 360px and up to 520px, and keeps the button 44px', () => {
    const block = mediaBlock('360px < width <= 520px');
    expect(rules(block).map((rule) => [rule.selector, rule.body.trim()])).toEqual([
      [`${TITLE_WITHOUT_ACTION} .site-header__rooms-name`, 'display: none;'],
      [`${TITLE_WITHOUT_ACTION} .site-header__rooms`, 'min-width: 2.75rem;\n    justify-content: center;\n    margin-inline: -0.5rem -0.875rem;'],
    ]);
    expect(rules(css).find((rule) => rule.selector === '.site-header__rooms')!.body).toMatch(/min-height: 2\.75rem;/);
    const narrowest = mediaBlock('max-width: 360px');
    expect(rules(narrowest).map((rule) => [rule.selector, rule.body.trim()])).toEqual([
      [':where(:root:not([data-khe-view="product"])) :is(.site-header__title, .site-header__slash)', 'display: none;'],
    ]);
  });

  it('keeps every room item a 44px target', () => {
    const item = rules(css).find((rule) => rule.selector === '.site-header__room');
    expect(item!.body).toMatch(/min-height: 2\.75rem;/);
  });

  it('lays the demo line out on the row\'s gutters, in the header\'s own values', () => {
    const line = rules(css).find((rule) => rule.selector === '.site-header__demo');
    expect(line!.body).toMatch(/min-height: 2\.25rem;[\s\S]*padding: 0\.5rem 0;[\s\S]*border-top: 1px solid var\(--khe-header-demo-border\);[\s\S]*background: var\(--khe-header-demo-bg\);/);
    expect(line!.body).toMatch(/font-size: 0\.8125rem;/);
    expect(body('.site-header__demo-inner')).toMatch(/gap: 0\.625rem;/);
    expect(body('.site-header__demo-label')).toMatch(/flex-shrink: 0;[\s\S]*color: var\(--khe-header-text\);[\s\S]*font-weight: var\(--khe-header-title-weight\);/);
    expect(body('.site-header__demo-body')).toMatch(/min-width: 0;/);
    expect(body('.site-header__demo-text')).toMatch(/color: var\(--khe-header-text-muted\);/);
    // The link reads like the label's colour, underlined, and wraps whole.
    expect(body('.site-header__demo-link')).toMatch(/color: var\(--khe-header-text\);[\s\S]*text-decoration: underline;[\s\S]*white-space: nowrap;/);
    expect(rules(css).find((rule) => rule.selector.includes('.site-header__demo-link:focus-visible'))!.body).toMatch(/outline: 2px solid var\(--khe-header-focus\);/);
    // The line's gutters are the row's, at both widths.
    const narrow = mediaBlock('max-width: 520px');
    const padding = (selector: string, from: string) => /padding: ([^;]+);/.exec(body(selector, from))![1]!.match(/max\([^()]*\([^()]*\)\)/g);
    expect(padding('.site-header__demo-inner', css)).toEqual(padding('.site-header__inner', css));
    expect(padding('.site-header__demo-inner', narrow)).toEqual(padding('.site-header__inner', narrow));
  });

  it('hides the mark, the rooms, the slash and the demo line in the product view, and keeps the title', () => {
    const view = rules(css).filter((rule) => rule.selector.includes('[data-khe-view="product"]') && !rule.selector.includes(':not('));
    const hidden = view.find((rule) => rule.body.trim() === 'display: none;');
    expect(hidden!.selector).toBe(
      ':root[data-khe-view="product"] :is(.site-header__brand, .site-header__rooms, .site-header__rooms-menu, .site-header__slash, .site-header__demo)',
    );
    // The title leads the row in the mark's place, so it takes the mark's type at both widths.
    const title = ':root[data-khe-view="product"] .site-header__title';
    expect(view.find((rule) => rule.selector === title)!.body.trim()).toBe(
      'font-size: 1.875rem;\n  font-weight: var(--khe-header-brand-weight);\n  letter-spacing: -0.03em;',
    );
    expect(body('.site-header__brand')).toMatch(/font-size: 1\.875rem;[\s\S]*letter-spacing: -0\.03em;/);
    const wide = mediaBlock('min-width: 1024px');
    expect(body(title, wide).trim()).toBe('font-size: 2.25rem;');
    expect(body('.site-header__brand', wide).trim()).toBe('font-size: 2.25rem;');
    // The narrow rules that hide the title make room for the mark and the room, so the frame alone has them.
    const narrow = mediaBlock('max-width: 360px');
    expect(rules(narrow).map((rule) => rule.selector)).toEqual([':where(:root:not([data-khe-view="product"])) :is(.site-header__title, .site-header__slash)']);
    expect(ACTION_HIDES_TITLE.startsWith(':where(:root:not([data-khe-view="product"])) ')).toBe(true);
    expect(specificity(hidden!.selector)).toBeGreaterThan(specificity('.site-header__rooms'));
  });

  it('draws the mark in tokens with the red defaults, over mark.svg\'s literals', () => {
    const svg = readFileSync(new URL('../src/mark.svg', import.meta.url), 'utf8');
    const fills = [...svg.matchAll(/<path d="([^"]+)" fill="(#[0-9a-f]{6})"\/>/g)];
    expect(fills.map(([, , fill]) => fill)).toEqual(['#ab1c2c', '#7d1220', '#d12839']);
    // The right and top faces start at the block's centre, where all three meet.
    expect(fills.slice(1).every(([, d]) => d!.startsWith('M80 80L'))).toBe(true);
    // Fill only: a stroke of its own would push a face over its neighbours.
    for (const [i, face] of ['left', 'right', 'top'].entries()) {
      expect(defaults.get(`--khe-header-mark-${face}`)).toBe(fills[i]![2]);
      expect(body(`.site-header__mark-${face}`)).toBe(`\n  fill: var(--khe-header-mark-${face});\n`);
    }
    expect(defaults.get('--khe-header-mark-ink')).toBe(/<g fill="none" stroke="(#[0-9a-f]{6})"/.exec(svg)![1]);
    expect(body('.site-header__mark-letter')).toContain('stroke: var(--khe-header-mark-ink);');
    // The red is Home's, light: the mark is the family's in every room.
    expect(defaults.get('--khe-header-mark-top')).toBe(defaults.get('--khe-header-room-home'));
  });

  it('sizes the mark 2.75rem from 1024px, and keeps the brand link a 44px target', () => {
    expect(body('.site-header__mark', mediaBlock('min-width: 1024px')).trim()).toBe('width: 2.75rem;\n    height: 2.75rem;');
    expect(body('.site-header__brand')).toMatch(/min-width: 2\.75rem;[\s\S]*gap: 0\.5rem;/);
  });

  it('shows the block alone in a room\'s header on a phone, only where the rooms button shows', () => {
    const block = /@supports selector\(:popover-open\) \{([\s\S]*?)\n\}/.exec(css)?.[1] ?? '';
    const inner = /@media \(max-width: 520px\) \{([\s\S]*?)\n  \}/.exec(block)?.[1] ?? '';
    expect(rules(inner).map((rule) => [rule.selector, rule.body.trim()])).toEqual([
      ['.site-header:has(.site-header__rooms, .site-header__title) .site-header__brand-text', 'display: none;'],
    ]);
    // The same rule outside the @supports block would hide the text without a rooms button.
    expect(rules(css.replace(block, '')).some((rule) => rule.selector.includes('__brand-text'))).toBe(false);
  });

  it('makes the theme toggle a 44px filled circle and the switcher a 44px pill with 36px buttons', () => {
    expect(body('.site-header__theme')).toMatch(/width: 2\.75rem;[\s\S]*height: 2\.75rem;[\s\S]*border-radius: 50%;/);
    expect(rules(css).some((rule) => rule.selector === '.site-header__theme::after')).toBe(false);
    // 2 x 1px border + 2 x 0.1875rem padding + a 2.25rem button = 2.75rem.
    expect(body('.language-switcher')).toMatch(/padding: 0\.1875rem;/);
    expect(body('.language-switcher button')).toMatch(/min-width: 2\.25rem;\s*min-height: 2\.25rem;/);
    // The button's area grows 4px up and down to 44px, and 8px outward at the ends only,
    // short of the toggle across the 0.5rem gap.
    expect(body('.language-switcher button::after')).toContain('inset: -4px 0;');
    expect(body('.language-switcher button:first-child::after')).toContain('left: -8px;');
    expect(body('.language-switcher button:last-child::after')).toContain('right: -8px;');
    expect(body('.site-header__actions')).toMatch(/gap: 0\.5rem;/);
  });

  it('has no kicker any more', () => {
    expect(css).not.toMatch(/kicker|site-header__context/);
  });

  it('colours the theme toggle with header tokens only and keeps hover readable', () => {
    const toggle = rules(css).filter((rule) => rule.selector.includes('site-header__theme'));
    expect(toggle.length).toBeGreaterThanOrEqual(6);
    for (const { body } of toggle) {
      expect(body).not.toMatch(LITERAL_COLOUR);
      for (const [, name] of body.matchAll(/var\((--[a-z-]+)/g)) expect(name).toMatch(/^--khe-header-/);
    }
    const hover = toggle.find((rule) => rule.selector === '.site-header__theme:hover');
    expect(hover?.body).toContain('var(--khe-header-text)');
    expect(hover?.body).not.toContain('--khe-header-button-pressed-text');
  });

  it('includes env(safe-area-inset-top) on the header, fixed --host-h and rooms popover', () => {
    expect(body('.site-header')).toContain('padding-top: env(safe-area-inset-top);');
    const fixed = rules(css).filter((rule) => rule.selector === 'html:has(.site-header--fixed)');
    expect(fixed.length).toBe(2);
    for (const rule of fixed) expect(rule.body).toContain('env(safe-area-inset-top)');
    const menus = rules(css).filter((rule) => rule.selector === '.site-header__rooms-menu' && rule.body.includes('top:'));
    expect(menus.length).toBe(2);
    for (const rule of menus) expect(rule.body).toContain('env(safe-area-inset-top)');
  });

  // The row's height is written out where it cannot be shared, so the copies must agree.
  it.each([
    ['below 1024px', () => css, '4.25rem'],
    ['from 1024px', () => mediaBlock('min-width: 1024px'), '5rem'],
  ] as const)('opens --host-h and the rooms menu right under the row %s', (_, source, height) => {
    const at = (selector: string) => body(selector, source());
    expect(at('.site-header__inner')).toContain(`min-height: ${height};`);
    expect(at('html:has(.site-header--fixed)')).toContain(`--host-h: calc(${height} + 1px + env(safe-area-inset-top));`);
    expect(at('.site-header__rooms-menu')).toContain(`top: calc(${height} + 1px + env(safe-area-inset-top));`);
    expect(at('.site-header__rooms-menu')).toContain(`max-height: calc(100dvh - ${height} - 1px - env(safe-area-inset-top) - 0.75rem);`);
  });

});

describe('site-footer.css', () => {
  it('uses its tokens through var() only, each with a default', () => {
    const used = new Set([...footerCss.matchAll(/var\((--[a-z-]+)/g)].map(([, name]) => name!));
    expect(used.size).toBeGreaterThanOrEqual(7);
    expect([...used].filter((name) => !footerDefaults.has(name))).toEqual([]);
    const outsideDefaults = rules(footerCss).filter((rule) => !rule.body.includes('--khe-footer-font:') && !FOOTER_DARK.includes(rule.selector));
    for (const { body } of outsideDefaults) {
      expect(body).not.toMatch(LITERAL_COLOUR);
      expect(body).not.toMatch(/(?:font-family|font-weight|font-size):(?!\s*var\()/);
    }
  });

  it.each(THEMES)('matches the header\'s values and gives the text at least 4.5:1 on its ground (%s)', (theme) => {
    for (const [footer, header] of [['border', 'demo-border'], ['text', 'text-muted'], ['text-hover', 'text'], ['focus', 'focus']] as const) {
      expect(colour(`--khe-footer-${footer}`, theme), footer).toEqual(colour(`--khe-header-${header}`, theme));
    }
    expect(contrast(colour('--khe-footer-text', theme), colour('--khe-header-bg', theme))).toBeGreaterThanOrEqual(4.5);
    expect(footerDarkRules.map((rule) => declarations(rule.body))).toEqual([declarations(footerDarkRules[0]!.body), declarations(footerDarkRules[0]!.body)]);
    expect(footerDefaults.get('--khe-footer-font')).toBe(defaults.get('--khe-header-font'));
  });

  it('sets no margin or padding on the footer itself, and has no :root rule but the dark values\' and the view\'s, nor a font face', () => {
    const own = rules(footerCss).filter((rule) => rule.selector === '.site-footer');
    expect(own).toHaveLength(1);
    expect(own[0]!.body).not.toMatch(/margin|padding/);
    expect(footerCss).not.toMatch(/@font-face|@import/);
    expect(rules(footerCss).filter((rule) => rule.selector.includes(':root')).map((rule) => rule.selector)).toEqual([...FOOTER_DARK, HOME_HIDDEN]);
  });

  it('shows the home link and the divider after it in the product view only, over the link rule', () => {
    const rule = rules(footerCss).find((candidate) => candidate.selector === HOME_HIDDEN);
    expect(rule!.body.trim()).toBe('display: none;');
    for (const selector of HOME_HIDDEN.split(',')) expect(specificity(selector.trim())).toBeGreaterThan(specificity('.site-footer nav a'));
  });

});

describe('font.css', () => {
  const source = read('font.css');
  const faces = rules(source);

  it('has the family\'s font for both subsets, from files beside it, up to the header\'s weights', () => {
    expect(faces.map((rule) => rule.selector)).toEqual(['@font-face', '@font-face']);
    const files = faces.map((rule) => /url\('\.\/(fonts\/[a-z-]+\.woff2)'\)/.exec(rule.body)?.[1]);
    expect(new Set(files).size).toBe(2);
    for (const file of files) expect(readFileSync(new URL(`../src/${file!}`, import.meta.url)).subarray(0, 4).toString('latin1')).toBe('wOF2');
    for (const rule of faces) {
      expect(rule.body).toContain(`font-family: ${/^'[^']+'/.exec(defaults.get('--khe-header-font')!)![0]};`);
      expect(rule.body).toContain('font-weight: 400 700;');
      expect(rule.body).toMatch(/unicode-range: U\+/);
    }
  });
});

describe.each([
  ['site-header.css', css],
  ['site-footer.css', footerCss],
])('%s', (_, source) => {
  it('keeps hover states behind a fine pointer', () => {
    const outside = source.replace(/@media \(hover: hover\) and \(pointer: fine\) \{[\s\S]*?\n\}/g, '');
    expect(outside).not.toContain(':hover');
  });
});
