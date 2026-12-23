import { type Pairs, type SiteHeaderBaseOptions, prepareHeader } from './core.js';
import { escapeHtml, iconHtml, indented, markHtml, tag } from './html.js';

export type { Attrs, SiteHeaderContext, SiteHeaderDemo, SiteHeaderLocale, SiteHeaderPartAttrs, SiteHeaderProduct, SiteHeaderRooms } from './core.js';
export { escapeHtml } from './html.js';

export interface SiteHeaderOptions<Code extends string = string> extends SiteHeaderBaseOptions<string, Code> {
  /** Put in front of every line, e.g. the indent of the line the header replaces. */
  readonly indent?: string;
}

const logo = (attrs: Pairs | undefined) => (attrs ? `${tag('span', attrs)}</span>` : '');

/**
 * The KHE site header as an HTML string, for pages built without a framework.
 * It holds no behaviour: the page wires the `data-lang-option` buttons itself, and
 * the theme toggle through `wireThemeToggle` from `@khelias/ui/theme`; the rooms menu
 * is a native popover.
 */
export function renderSiteHeader<Code extends string>(options: SiteHeaderOptions<Code>): string {
  const { header, brand, mark, rooms, title, theme, switcher, demo, buttons } = prepareHeader(options);
  const link = demo?.link ? ` ${tag('a', demo.link.attrs)}${escapeHtml(demo.link.text)}</a>` : '';
  const lines = [
    tag('header', header),
    '  <div class="site-header__inner">',
    `    ${tag('a', brand)}`,
    `      ${markHtml(mark)}`,
    '      <span class="site-header__brand-text"><span>KHE</span><span class="brand-mark__suffix">.ee</span></span>',
    '    </a>',
    ...(rooms
      ? [
          `    ${tag('button', rooms.button)}${iconHtml(rooms.chevron)}</button>`,
          `    ${tag('nav', rooms.menu)}`,
          '      <ul>',
          ...rooms.items.map(
            (item) =>
              `        <li class="site-header__rooms-item">${tag('a', item.attrs)}<span class="site-header__room-box" aria-hidden="true">${logo(item.logo)}</span>` +
              `<span class="site-header__room-name">${escapeHtml(item.name)}</span></a></li>`,
          ),
          '      </ul>',
          '    </nav>',
        ]
      : []),
    ...(title ? [`    ${tag(title.tag, title.attrs)}${logo(title.logo)}${tag('span', title.text)}${escapeHtml(title.name)}</span></${title.tag}>`] : []),
    '    <div class="site-header__actions">',
    ...(theme ? [`      ${tag('button', theme.attrs)}`, `        ${iconHtml(theme.icon)}`, '      </button>'] : []),
    `      ${tag('div', switcher)}`,
    ...buttons.map((button) => `        ${tag('button', button.attrs)}${escapeHtml(button.label)}</button>`),
    '      </div>',
    '    </div>',
    '  </div>',
    ...(demo
      ? [
          `  ${tag('p', demo.line)}`,
          '    <span class="site-header__demo-inner">',
          `      ${tag('strong', demo.label.attrs)}${escapeHtml(demo.label.text)}</strong>`,
          '      <span class="site-header__demo-body">',
          `        ${tag('span', demo.text.attrs)}${escapeHtml(demo.text.text)}</span>${link}`,
          '      </span>',
          '    </span>',
          '  </p>',
        ]
      : []),
    '</header>',
  ];
  return indented('site-header', lines, options.indent);
}
