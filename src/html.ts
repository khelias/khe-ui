import type { Icon, Mark, Pairs } from './core.js';

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#x27;' };

/** Escapes text and attribute values the way React does, so both renderers agree. */
export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ESCAPES[char] ?? char);
}

export function tag(name: string, pairs: Pairs = []): string {
  return `<${name}${pairs.map(([attr, value]) => ` ${attr}="${escapeHtml(value)}"`).join('')}>`;
}

/** An icon on one line, closing tags written out as React writes them. */
export function iconHtml({ attrs, paths }: Icon): string {
  return `${tag('svg', attrs)}${paths.map((d) => `${tag('path', [['d', d]])}</path>`).join('')}</svg>`;
}

/** The mark on one line, like an icon. */
export function markHtml({ attrs, faces, letters }: Mark): string {
  const path = (pairs: Pairs) => `${tag('path', pairs)}</path>`;
  return (
    tag('svg', attrs) +
    faces.map(({ className, d }) => path([['class', className], ['d', d]])).join('') +
    letters.map(({ d, transform }) => path([['class', 'site-header__mark-letter'], ['d', d], ['transform', transform]])).join('') +
    '</svg>'
  );
}

export function indented(component: string, lines: readonly string[], indent = ''): string {
  if (!/^[ \t]*$/.test(indent)) throw new TypeError(`${component}: indent may hold only spaces and tabs`);
  return lines.map((line) => indent + line).join('\n');
}
