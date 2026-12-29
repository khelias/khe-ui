// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SiteFooter } from '../src/react.js';
import { type SiteFooterOptions, renderSiteFooter } from '../src/site-footer.js';
import { normalise, parse } from './dom.js';

const links = [
  { label: 'GitHub', href: 'https://github.com/khelias', icon: 'github' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/example/', icon: 'linkedin' },
  { label: 'Privaatsus', href: '/privacy?lang=et' },
] as const;

const base = {
  label: 'Lehe lingid',
  links,
  lines: [{ text: 'Ise majutatud Eestis' }],
} satisfies SiteFooterOptions;

const fixtures: Record<string, SiteFooterOptions> = {
  'icons and a line': base,
  'one link, no lines': { label: 'Links', links: [{ label: 'Privacy', href: '/privacy' }] },
  'no icons, two lines': {
    label: 'Page links',
    links: [
      { label: 'GitHub', href: 'https://github.com/khelias/khe-ai-adventure' },
      { label: 'Privacy', href: '/privacy?lang=en' },
    ],
    lines: [{ text: '18+ · The story is written by AI' }, { text: 'Self-hosted in Estonia' }],
  },
  'escaped text': {
    label: `Links "x" & 'y'`,
    links: [{ label: 'Tom & <Jerry>', href: '/?a=1&b="2"' }],
    lines: [{ text: 'Say "hi" <script>' }],
  },
  'a home link': { ...base, home: { label: 'KHE.ee', href: 'https://khe.ee/?lang=et', attrs: { 'data-link': 'home' } } },
  'a home link and one link': { label: 'Links', home: { label: 'KHE.ee', href: 'https://khe.ee/' }, links: [{ label: 'Privacy', href: '/privacy' }] },
  'the page\'s code': { ...base, code: { label: 'Kood & "GitHub"', href: 'https://github.com/x/y', attrs: { 'data-i18n': 'codeLink' } } },
  'a home link and the code alone': { label: 'Links', home: { label: 'KHE.ee', href: '/' }, code: { label: 'Code', href: '/code' }, links: [] },
  'every attrs part': {
    ...base,
    links: [links[0], links[1], { ...links[2], attrs: { 'data-link': 'privacy', 'data-i18n': 'privacyLink' } }],
    lines: [{ text: 'Ise majutatud Eestis', attrs: { 'data-i18n': 'footer' } }],
    attrs: { footer: { id: 'footer' }, nav: { 'data-i18n-aria': 'footerLinksLabel' } },
  },
};


describe('both footer renderers', () => {
  it.each(Object.entries(fixtures))('give the same markup: %s', (_, options) => {
    expect(normalise(renderSiteFooter(options))).toBe(renderToStaticMarkup(<SiteFooter {...options} />));
  });
});

describe('renderSiteFooter', () => {
  it('keeps the attribute order of the contract', () => {
    const html = renderSiteFooter(fixtures['every attrs part']!);
    expect(html).toMatch(/^<footer class="site-footer" id="footer">\n {2}<nav aria-label="Lehe lingid" data-i18n-aria="footerLinksLabel">/);
    expect(html).toContain('<a href="https://github.com/khelias"><svg class="site-footer__icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 0C');
    expect(html).toContain('</path></svg>GitHub</a>');
    expect(html).toContain('<span class="site-footer__divider" aria-hidden="true">·</span>');
    expect(html).toContain('<a href="/privacy?lang=et" data-link="privacy" data-i18n="privacyLink">Privaatsus</a>');
    expect(html).toContain('<span class="site-footer__line" data-i18n="footer">Ise majutatud Eestis</span>');
  });

  it('nests the parts as the contract says', () => {
    const doc = parse(renderSiteFooter(base));
    const nav = doc.querySelector('footer.site-footer > nav[aria-label="Lehe lingid"]')!;
    expect([...nav.children].map((child) => child.tagName.toLowerCase())).toEqual(['a', 'span', 'a', 'span', 'a']);
    expect(nav.querySelectorAll('a > svg.site-footer__icon:first-child')).toHaveLength(2);
    expect(nav.querySelector('a[href^="/privacy"] svg')).toBeNull();
    expect(doc.querySelectorAll('footer > .site-footer__lines > span.site-footer__line')).toHaveLength(1);
    const two = parse(renderSiteFooter(fixtures['no icons, two lines']!));
    expect(two.querySelectorAll('footer > .site-footer__lines')).toHaveLength(1);
    expect(two.querySelectorAll('footer > .site-footer__lines > span.site-footer__line')).toHaveLength(2);
  });

  it('puts the home link first, with its class, and a divider after it', () => {
    const html = renderSiteFooter(fixtures['a home link']!);
    expect(html).toContain('<a class="site-footer__home" href="https://khe.ee/?lang=et" data-link="home">KHE.ee</a>');
    const nav = parse(html).querySelector('footer.site-footer > nav')!;
    expect([...nav.children].map((child) => child.className || child.localName)).toEqual([
      'site-footer__home',
      'site-footer__divider',
      'a',
      'site-footer__divider',
      'a',
      'site-footer__divider',
      'a',
    ]);
    expect(nav.querySelector('.site-footer__home + .site-footer__divider')).not.toBeNull();
    const one = parse(renderSiteFooter(fixtures['a home link and one link']!)).querySelector('nav')!;
    expect([...one.children].map((child) => child.className || child.localName)).toEqual(['site-footer__home', 'site-footer__divider', 'a']);
    expect(parse(renderSiteFooter(base)).querySelector('.site-footer__home')).toBeNull();
  });

  it('shows the home link and the divider after it in the product view only', () => {
    document.head.innerHTML = `<style>${readFileSync(`${import.meta.dirname}/../src/site-footer.css`, 'utf8')}</style>`;
    document.body.innerHTML = renderSiteFooter(fixtures['a home link']!);
    const shown = () =>
      [...document.querySelectorAll('nav > *')].map((node) => `${node.className || node.localName}:${getComputedStyle(node).display !== 'none'}`);
    try {
      expect(shown()).toEqual([
        'site-footer__home:false',
        'site-footer__divider:false',
        'a:true',
        'site-footer__divider:true',
        'a:true',
        'site-footer__divider:true',
        'a:true',
      ]);
      // happy-dom keeps computed styles across an attribute change on <html>, so render again.
      document.documentElement.setAttribute('data-khe-view', 'product');
      document.body.innerHTML = renderSiteFooter(fixtures['a home link']!);
      expect(shown().every((entry) => entry.endsWith(':true'))).toBe(true);
    } finally {
      document.documentElement.removeAttribute('data-khe-view');
      document.head.innerHTML = '';
      document.body.innerHTML = '';
    }
  });

  it('puts the page\'s code first, with the mark and its attrs on the text, and takes it without other links', () => {
    const html = renderSiteFooter(fixtures['the page\'s code']!);
    expect(html).toMatch(/<a class="site-footer__code" href="https:\/\/github\.com\/x\/y"><svg class="site-footer__icon"[^>]*>.*<\/svg><span class="site-footer__code-text" data-i18n="codeLink">Kood &amp; &quot;GitHub&quot;<\/span><\/a>/);
    expect(parse(html).querySelector('nav > .site-footer__code:first-child + .site-footer__divider')).not.toBeNull();
    const alone = parse(renderSiteFooter({ label: 'Links', code: { label: 'Code', href: '/code' }, links: [] })).querySelector('nav')!;
    expect([...alone.children].map((child) => child.className)).toEqual(['site-footer__code']);
    expect(() => renderSiteFooter({ label: 'Links', links: [] })).toThrow(/links is empty/);
    expect(() => renderSiteFooter({ ...base, code: { label: 'x', href: 'javascript:alert(1)' } })).toThrow(/code href is a javascript: URL/);
    expect(() => renderSiteFooter({ ...base, code: { label: 'x', href: '/', attrs: { class: 'x' } } })).toThrow(/only data-\*/);
  });

  it('refuses a javascript: home link and attrs that repeat its own', () => {
    expect(() => renderSiteFooter({ ...base, home: { label: 'x', href: 'javascript:alert(1)' } })).toThrow(/home href is a javascript: URL/);
    expect(() => renderSiteFooter({ ...base, home: { label: 'x', href: '/', attrs: { href: '/' } } })).toThrow(/only data-\*/);
    expect(() => renderSiteFooter({ ...base, home: { label: 'x', href: '/', attrs: { class: 'x' } } })).toThrow(/only data-\*/);
  });

  it('puts no divider by a single link and no line without lines', () => {
    const doc = parse(renderSiteFooter(fixtures['one link, no lines']!));
    expect(doc.querySelector('.site-footer__divider')).toBeNull();
    expect(doc.querySelector('.site-footer__lines')).toBeNull();
    expect(doc.querySelector('.site-footer__line')).toBeNull();
  });

  it('escapes & < > " in text and attributes', () => {
    const html = renderSiteFooter(fixtures['escaped text']!);
    expect(html).toContain('aria-label="Links &quot;x&quot; &amp; &#x27;y&#x27;"');
    expect(html).toContain('<a href="/?a=1&amp;b=&quot;2&quot;">Tom &amp; &lt;Jerry&gt;</a>');
    expect(html).toContain('>Say &quot;hi&quot; &lt;script&gt;</span>');
    expect(html).not.toMatch(/<(Jerry|script)>/);
  });

  it('indents every line', () => {
    const lines = renderSiteFooter({ ...base, indent: '  ' }).split('\n');
    expect(lines[0]).toBe('  <footer class="site-footer">');
    expect(lines.every((line) => line.startsWith('  <') || line.startsWith('    '))).toBe(true);
    expect(() => renderSiteFooter({ ...base, indent: '<b>' })).toThrow(/only spaces and tabs/);
  });

  it('refuses empty links, a javascript: link, an unknown icon and bad attrs', () => {
    expect(() => renderSiteFooter({ ...base, links: [] })).toThrow(/links is empty/);
    expect(() => renderSiteFooter({ ...base, links: [{ label: 'x', href: 'javascript:alert(1)' }] })).toThrow(/links\[0\] href is a javascript: URL/);
    expect(() => renderSiteFooter({ ...base, links: [{ label: 'x', href: '/', icon: 'mastodon' as never }] })).toThrow(/unknown icon/);
    expect(() => renderSiteFooter({ ...base, attrs: { nav: { 'aria-label': 'x' } } })).toThrow(/repeats aria-label/);
    expect(() => renderSiteFooter({ ...base, attrs: { footer: { class: 'x' } } })).toThrow(/only data-\*/);
    expect(() => renderSiteFooter({ ...base, links: [{ label: 'x', href: '/', attrs: { onclick: 'x' } }] })).toThrow(/onclick/);
    expect(() => renderSiteFooter({ ...base, lines: [{ text: 'x', attrs: { style: 'x' } }] })).toThrow(/only data-\*/);
    expect(() => renderSiteFooter({ ...base, attrs: { link: {} } as never })).toThrow(/unknown part link/);
  });
});

describe('SiteFooter', () => {
  it('renders nodes as link labels and lines', () => {
    const html = renderToStaticMarkup(
      <SiteFooter label="Links" links={[{ label: <em>GitHub</em>, href: '/gh', icon: 'github' }]} lines={[{ text: <strong>18+</strong> }]} />,
    );
    expect(html).toContain('</svg><em>GitHub</em></a>');
    expect(html).toContain('<span class="site-footer__line"><strong>18+</strong></span>');
  });
});
