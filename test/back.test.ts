// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** The browser's history, whose steps back arrive later, as in a browser. */
function fakeHistory() {
  const entries: { state: unknown; href: string }[] = [
    { state: 'before', href: 'https://khe.ee/before' },
    { state: null, href: 'https://khe.ee/' },
  ];
  let at = 1;
  const href = vi.spyOn(window.location, 'href', 'get').mockImplementation(() => entries[at]!.href);
  const move = (by: number) => {
    setTimeout(() => {
      if (!entries[at + by]) return;
      at += by;
      window.dispatchEvent(new Event('popstate'));
    }, 5);
  };
  const history = {
    scrollRestoration: 'auto',
    get state() { return entries[at]!.state; },
    pushState(state: unknown, _title: string, to = entries[at]!.href) {
      entries.splice(at + 1);
      entries.push({ state, href: to });
      at++;
    },
    replaceState(state: unknown, _title: string, to = entries[at]!.href) { entries[at] = { state, href: to }; },
    go: move,
    back: () => move(-1),
    forward: () => move(1),
  };
  vi.stubGlobal('history', history);
  return { history, href, at: () => at, count: () => entries.length };
}

/** Loads the module as a new page does: what the last one listened to is gone. */
const heard: EventListenerOrEventListenerObject[] = [];
async function load() {
  for (const listener of heard.splice(0)) window.removeEventListener('popstate', listener);
  vi.resetModules();
  const add = window.addEventListener.bind(window);
  vi.spyOn(window, 'addEventListener').mockImplementation((type: string, listener: EventListenerOrEventListenerObject) => {
    if (type === 'popstate') heard.push(listener);
    add(type, listener);
  });
  return import('../src/back.js');
}

let page: ReturnType<typeof fakeHistory>;
let back: typeof import('../src/back.js');
const arrive = () => vi.advanceTimersByTime(50);
const goBack = () => {
  page.history.back();
  arrive();
};
/** What the rest of the page hears; the module listens first, as capturing does in a browser. */
const hear = () => {
  back.wireRoomsMenu();
  const heardByPage = vi.fn();
  window.addEventListener('popstate', heardByPage);
  heard.push(heardByPage);
  return heardByPage;
};
/** The places in the history: the site before, the page, and the layer over it. */
const [BEFORE, PAGE, LAYER] = [0, 1, 2];
const open = () => {
  const close = vi.fn();
  return { close, closed: back.openLayer(close) };
};

beforeEach(async () => {
  vi.useFakeTimers();
  page = fakeHistory();
  back = await load();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
});

describe('"Back" over a page with open layers', () => {
  it('closes the layer and stays on the page', () => {
    const menu = open();
    expect(page.at()).toBe(LAYER);
    goBack();
    expect(menu.close).toHaveBeenCalledTimes(1);
    menu.closed();
    expect(page.at()).toBe(PAGE);
    goBack();
    expect(page.at()).toBe(BEFORE);
  });

  it('leaves the page at once when the layer was closed by its own button', () => {
    const menu = open();
    menu.closed();
    goBack();
    expect(page.at()).toBe(BEFORE);
    expect(menu.close).not.toHaveBeenCalled();
  });

  it('closes the newest of two alone', () => {
    const [under, over] = [open(), open()];
    goBack();
    expect(over.close).toHaveBeenCalledTimes(1);
    expect(under.close).not.toHaveBeenCalled();
    goBack();
    expect(under.close).toHaveBeenCalledTimes(1);
    expect(page.at()).toBe(PAGE);
  });

  it('closes the older one when the newer was closed by its own button, and then leaves', () => {
    const [under, over] = [open(), open()];
    over.closed();
    goBack();
    expect(under.close).toHaveBeenCalledTimes(1);
    expect(over.close).not.toHaveBeenCalled();
    goBack();
    expect(page.at()).toBe(BEFORE);
  });

  it('closes both when somebody goes two steps back at once', () => {
    const [under, over] = [open(), open()];
    page.history.go(-2);
    arrive();
    expect(over.close).toHaveBeenCalledTimes(1);
    expect(under.close).toHaveBeenCalledTimes(1);
  });

  it('takes no more entries however often the layer is opened', () => {
    for (let i = 0; i < 3; i++) open().closed();
    expect(page.count()).toBe(3);
    const last = open();
    goBack();
    expect(last.close).toHaveBeenCalledTimes(1);
    expect(page.at()).toBe(PAGE);
  });

  it('goes past a step that a reload left, in a page that only has a layer', async () => {
    open();
    vi.mocked(window.addEventListener).mockRestore();
    back = await load();
    document.body.innerHTML = '<div popover class="site-header__rooms-menu"></div>';
    back.backCloses(document.body.firstElementChild as HTMLElement);
    goBack();
    expect(page.at()).toBe(BEFORE);
  });
});

describe('the page beside its layers', () => {
  it('does not hear of a step that a layer took, and hears of its own', () => {
    const heardByPage = hear();
    page.history.pushState({ view: 2 }, '');
    open().closed();
    open();
    goBack();
    expect(heardByPage).not.toHaveBeenCalled();
    goBack();
    expect(heardByPage).toHaveBeenCalledTimes(1);
    expect(page.at()).toBe(PAGE);
  });

  it('hears of the step back from a view that it opened after a layer closed, and "Forward" finds it again', () => {
    const heardByPage = hear();
    open().closed();
    page.history.pushState({ view: 2 }, '', 'https://khe.ee/two');
    goBack();
    expect(heardByPage).toHaveBeenCalledTimes(1);
    expect(window.location.href).toBe('https://khe.ee/');
    page.history.forward();
    arrive();
    expect(window.location.href).toBe('https://khe.ee/two');
    goBack();
    goBack();
    expect(page.at()).toBe(BEFORE);
  });

  it('steps nowhere by itself, so a link tapped as the layer closes is not held back', () => {
    const steps = vi.spyOn(page.history, 'back');
    const go = vi.spyOn(page.history, 'go');
    open().closed();
    vi.advanceTimersByTime(1000);
    expect(steps).not.toHaveBeenCalled();
    expect(go).not.toHaveBeenCalled();
  });

  it('keeps the address and the state written over a closed layer when the next one is closed by "Back"', () => {
    page.history.replaceState({ behind: 'x' }, '');
    open().closed();
    page.history.replaceState(page.history.state, '', 'https://khe.ee/?lang=en');
    open();
    goBack();
    expect(window.location.href).toBe('https://khe.ee/?lang=en');
    expect(page.history.state).toMatchObject({ behind: 'x' });
    page.history.replaceState(null, '', 'https://khe.ee/?lang=et');
    page.history.forward();
    arrive();
    goBack();
    expect(window.location.href).not.toBe('https://khe.ee/?lang=en');
  });

  it('keeps them also under two layers, with the address as it was, and over a state that is no object', () => {
    page.history.replaceState({ step: 1 }, '');
    const [under, over] = [open(), open()];
    over.closed();
    under.closed();
    page.history.replaceState({ ...page.history.state as object, step: 2 }, '');
    open();
    goBack();
    expect(page.history.state).toMatchObject({ step: 2 });
    page.history.pushState('guard', '');
    open().closed();
    page.history.replaceState(page.history.state, '', 'https://khe.ee/?lang=en');
    open();
    goBack();
    expect(page.history.state).toBe('guard');
    expect(window.location.href).toBe('https://khe.ee/?lang=en');
  });

  it('is scrolled its own way again before "Back" goes past a closed layer', () => {
    open().closed();
    page.history.scrollRestoration = 'manual';
    page.history.back();
    let mode = '';
    vi.spyOn(page.history, 'back').mockImplementation(() => { mode = page.history.scrollRestoration; });
    arrive();
    expect(mode).toBe('auto');
  });

  it('keeps its own way of scrolling', () => {
    page.history.scrollRestoration = 'manual';
    for (let i = 0; i < 2; i++) {
      open();
      goBack();
      open();
      goBack();
      vi.advanceTimersByTime(200);
      expect(page.history.scrollRestoration).toBe('manual');
    }
  });

  it('keeps a state that is no object as it was', () => {
    page.history.replaceState('guard', '');
    const menu = open();
    goBack();
    expect(menu.close).toHaveBeenCalledTimes(1);
    expect(page.history.state).toBe('guard');
  });

  it('keeps a layer open when a link inside it only moves within the page', () => {
    const menu = open();
    page.history.pushState(null, '', 'https://khe.ee/#part');
    window.dispatchEvent(new Event('popstate'));
    expect(menu.close).not.toHaveBeenCalled();
    goBack();
    expect(menu.close).not.toHaveBeenCalled();
    goBack();
    expect(menu.close).toHaveBeenCalledTimes(1);
  });

  it('comes back whole from another page with its layer closed', () => {
    const menu = open();
    page.history.back();
    vi.advanceTimersByTime(5);
    menu.close.mockClear();
    const next = open();
    window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }));
    expect(next.close).not.toHaveBeenCalled();
    page.history.replaceState(null, '');
    window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }));
    expect(next.close).toHaveBeenCalledTimes(1);
  });
});

describe('a native dialog', () => {
  it('is closed by "Back", and does not hold "Back" up after it closed itself', async () => {
    document.body.innerHTML = '<dialog></dialog>';
    const dialog = document.querySelector('dialog')!;
    back.backCloses(dialog);
    dialog.showModal();
    await vi.advanceTimersByTimeAsync(1);
    expect(page.at()).toBe(LAYER);
    page.history.back();
    await vi.advanceTimersByTimeAsync(50);
    expect(dialog.open).toBe(false);
    dialog.showModal();
    await vi.advanceTimersByTimeAsync(1);
    dialog.close();
    await vi.advanceTimersByTimeAsync(1);
    page.history.back();
    await vi.advanceTimersByTimeAsync(50);
    expect(page.at()).toBe(BEFORE);
  });

  it('is closed by "Back" also when it was opened again at once', async () => {
    document.body.innerHTML = '<dialog></dialog>';
    const dialog = document.querySelector('dialog')!;
    back.backCloses(dialog);
    dialog.showModal();
    await vi.advanceTimersByTimeAsync(1);
    dialog.addEventListener('close', () => { dialog.showModal(); }, { once: true });
    page.history.back();
    await vi.advanceTimersByTimeAsync(50);
    expect(dialog.open).toBe(true);
    page.history.back();
    await vi.advanceTimersByTimeAsync(50);
    expect(dialog.open).toBe(false);
    expect(page.at()).toBe(PAGE);
  });

  it('is nothing to a page without the menu, nor to a browser without dialogs and popovers', () => {
    expect(() => back.wireRoomsMenu()()).not.toThrow();
    vi.stubGlobal('HTMLDialogElement', undefined);
    expect(() => back.backCloses(Object.create(null) as HTMLElement)()).not.toThrow();
  });
});
