// 状态分两层。可分享的查询条件、缩放与选中项保存在 hash，展开证据、焦点与阅读位置保存在本条浏览历史。
export function setReading(fields: Record<string, string | undefined>) {
  const url = new URL(location.href);
  const [base, query] = url.hash.split('?');
  const params = new URLSearchParams(query);
  for (const [k, value] of Object.entries(fields)) {
    if (value) {
      params.set(k, value);
    } else {
      params.delete(k);
    }
  }
  const hash = base + (params.size ? `?${params}` : '');
  if (hash === location.hash) {
    return;
  }
  history.replaceState({ ...history.state, reading: undefined }, '', hash);
  window.dispatchEvent(new Event('atlasfilter'));
}
function links() {
  return [...document.querySelectorAll<HTMLAnchorElement>('main a[href^="#/"]')];
}
function details() {
  return [...document.querySelectorAll<HTMLDetailsElement>('main details')];
}
export function remember(target?: HTMLAnchorElement) {
  const which = target ? links().indexOf(target) : -1;
  const reading = {
    hash: location.hash,
    y: scrollY,
    which,
    open: details().flatMap((el, i) => (el.open ? [i] : [])),
    panel: document.querySelector('.inspect')?.scrollTop || 0,
    focus: document.body.classList.contains('focus'),
  };
  history.replaceState({ ...history.state, reading }, '');
}
export function resume() {
  const mem = history.state?.reading;
  if (!mem || mem.hash !== location.hash) {
    return false;
  }
  const blocks = details();
  for (const index of mem.open) {
    if (blocks[index]) {
      blocks[index].open = true;
    }
  }
  const panel = document.querySelector<HTMLElement>('.inspect');
  if (panel) {
    panel.scrollTop = mem.panel;
  }
  const current = links()[mem.which];
  current?.focus({ preventScroll: true });
  window.scrollTo(0, mem.y);
  return true;
}
export function registerReading() {
  document.addEventListener(
    'click',
    (event) => {
      const link = (event.target as Element).closest<HTMLAnchorElement>('main a[href^="#/"]');
      if (!link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey) {
        return;
      }
      if (link.matches('[data-back]') && link.hash === history.state?.previous) {
        event.preventDefault();
        history.back();
        return;
      }
      if (link.hash === location.hash) {
        return;
      }
      remember(link);
      if (
        link.hasAttribute('data-walk-jump') ||
        (link.hash.startsWith('#/index?path=') && !location.hash.startsWith('#/index?'))
      ) {
        const back = location.hash.slice(2);
        const dest = new URL(link.href);
        const [base, qs] = dest.hash.split('?');
        const params = new URLSearchParams(qs);
        params.set('back', back);
        event.preventDefault();
        history.pushState({ previous: location.hash }, '', `${base}?${params}`);
        window.dispatchEvent(new Event('hashchange'));
      }
    },
    true,
  );
  window.addEventListener('pagehide', () =>
    remember(document.activeElement?.closest<HTMLAnchorElement>('a') || undefined),
  );
}
