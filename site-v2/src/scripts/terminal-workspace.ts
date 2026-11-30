import { navigate, type TransitionBeforePreparationEvent, type TransitionBeforeSwapEvent } from 'astro:transitions/client';

const isTerminal = () => document.documentElement.dataset.theme === 'terminal';
const terminalMotion = window.matchMedia('(prefers-reduced-motion: no-preference)');

type OpenDocument = { href: string; file: string; label: string };
const tabLimit = 4;
const tabKey = 'portfolio-workspace-documents';
let documents: OpenDocument[] = [];

try {
  const saved: unknown = JSON.parse(sessionStorage.getItem(tabKey) ?? '[]');
  if (Array.isArray(saved)) {
    documents = saved.filter((item): item is OpenDocument => item &&
      typeof item.href === 'string' && /^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)?)?$/.test(item.href) &&
      typeof item.file === 'string' && typeof item.label === 'string').slice(0, tabLimit);
  }
} catch { /* Session storage is optional. */ }

const folders = new Map<string, boolean>();
let pointerNavigation = false;
let contextHandoff: { signal: AbortSignal; direction: 'open' | 'close' } | undefined;
let activeWorkspace: HTMLElement | null = null;
let searchDialog: HTMLDialogElement | null = null;
let searchOrigin: HTMLElement | null = null;

function saveDocuments() {
  try { sessionStorage.setItem(tabKey, JSON.stringify(documents)); } catch { /* Keep this visit usable. */ }
}

function renderDocuments() {
  const documentBar = document.querySelector<HTMLElement>('[data-document-route]');
  const bar = documentBar?.querySelector<HTMLElement>('[data-document-tabs]');
  if (!documentBar || !bar || !documentBar.dataset.documentFile) return;
  const { documentRoute: href = '/', documentFile: file, documentLabel: label = file } = documentBar.dataset;
  if (!documents.some(item => item.href === href)) {
    documents = [...documents, { href, file, label }].slice(-tabLimit);
  }
  saveDocuments();

  bar.replaceChildren(...documents.map(item => {
    const tab = document.createElement('div');
    tab.className = 'workspace-tab';
    const link = document.createElement('a');
    link.href = item.href;
    link.textContent = item.file;
    link.title = item.label;
    if (item.href === href) link.setAttribute('aria-current', 'page');
    tab.append(link);

    if (documents.length > 1) {
      const close = document.createElement('button');
      close.type = 'button';
      close.textContent = '×';
      close.setAttribute('aria-label', `Close ${item.label}`);
      close.addEventListener('click', () => {
        const index = documents.findIndex(entry => entry.href === item.href);
        documents = documents.filter(entry => entry.href !== item.href);
        saveDocuments();
        if (item.href === href) {
          void navigate(documents[Math.max(0, index - 1)].href);
          return;
        }
        renderDocuments();
        const links = bar.querySelectorAll('a');
        links[Math.min(index, links.length - 1)]?.focus({ preventScroll: true });
      });
      tab.append(close);
    }
    return tab;
  }));
  const selected = bar.querySelector('[aria-current="page"]')?.parentElement;
  if (selected) {
    const bounds = bar.getBoundingClientRect();
    const tab = selected.getBoundingClientRect();
    if (tab.right > bounds.right) bar.scrollLeft += tab.right - bounds.right;
    if (tab.left < bounds.left) bar.scrollLeft -= bounds.left - tab.left;
  }
}

function initialize() {
  const explorer = document.querySelector<HTMLElement>('#terminal-explorer');
  if (!explorer || explorer === activeWorkspace) return;
  activeWorkspace = explorer;
  const browse = document.querySelector<HTMLButtonElement>('[data-browse]');
  const quick = document.querySelector<HTMLButtonElement>('[data-quick-open]');
  const dialog = document.querySelector<HTMLDialogElement>('[data-quick-dialog]');
  searchDialog = dialog;
  browse?.removeAttribute('hidden');
  quick?.removeAttribute('hidden');

  const closeExplorer = (restoreFocus = false) => {
    const wasOpen = explorer.hasAttribute('data-browsing');
    explorer.removeAttribute('data-browsing');
    browse?.setAttribute('aria-expanded', 'false');
    if (restoreFocus) {
      explorer.removeAttribute('data-browse-motion');
      if (wasOpen) browse?.focus();
    }
  };
  browse?.addEventListener('click', event => {
    explorer.toggleAttribute('data-browse-motion', event.detail > 0);
    if (explorer.hasAttribute('data-browsing')) {
      closeExplorer();
      return;
    }
    explorer.setAttribute('data-browsing', '');
    browse.setAttribute('aria-expanded', 'true');
    explorer.querySelector<HTMLAnchorElement>('a')?.focus({ preventScroll: true });
  });
  explorer.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeExplorer(true);
  });
  explorer.addEventListener('click', event => {
    if (!(event.target as Element).closest('a')) return;
    explorer.toggleAttribute('data-browse-motion', event.detail > 0);
    closeExplorer();
  });

  explorer.querySelectorAll<HTMLButtonElement>('[data-explorer-folder]').forEach(button => {
    const list = document.getElementById(button.getAttribute('aria-controls') ?? '');
    if (!list) return;
    const name = button.dataset.explorerFolder!;
    const open = button.getAttribute('aria-expanded') === 'true' || folders.get(name) === true;
    const toggle = (expanded: boolean) => {
      button.setAttribute('aria-expanded', String(expanded));
      list.toggleAttribute('inert', !expanded);
      list.classList.toggle('is-expanded', expanded);
    };
    button.hidden = false;
    list.classList.add('is-managed');
    toggle(open);
    button.addEventListener('click', event => {
      const expanded = button.getAttribute('aria-expanded') !== 'true';
      folders.set(name, expanded);
      list.classList.toggle('pointer-disclosure', event.detail > 0);
      button.classList.toggle('pointer-disclosure', event.detail > 0);
      toggle(expanded);
    });
  });

  const outline = document.querySelector<HTMLDetailsElement>('[data-case-outline]');
  if (outline) outline.open = !window.matchMedia('(max-width: 800px)').matches;
  renderDocuments();
  if (!dialog || !quick) return;
  const input = dialog.querySelector<HTMLInputElement>('input')!;
  const results = Array.from(dialog.querySelectorAll<HTMLElement>('[data-quick-result]'));
  const empty = dialog.querySelector<HTMLElement>('[data-quick-empty]')!;
  const count = dialog.querySelector<HTMLElement>('[data-quick-count]')!;
  const filter = () => {
    const words = input.value.toLowerCase().trim().split(/\s+/);
    results.forEach(result => {
      const text = `${result.textContent} ${result.dataset.keywords}`.toLowerCase();
      result.hidden = !words.every(word => text.includes(word));
    });
    const visible = results.filter(result => !result.hidden).length;
    empty.hidden = visible > 0;
    count.textContent = `${visible} matching ${visible === 1 ? 'item' : 'items'}`;
  };
  input.addEventListener('input', filter);
  quick.addEventListener('click', event => openSearch(event.detail > 0));
  dialog.addEventListener('click', event => {
    if (event.target === dialog || (event.target as Element).closest('a')) dialog.close();
  });
  dialog.addEventListener('close', () => {
    dialog.removeAttribute('data-pointer');
    input.value = '';
    filter();
    searchOrigin?.focus({ preventScroll: true });
    searchOrigin = null;
  });
  dialog.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      dialog.close();
      return;
    }
    const links = results.filter(result => !result.hidden).map(result => result.querySelector('a')!);
    if (event.key === 'Enter' && event.target === input && links.length) {
      event.preventDefault();
      links[0].click();
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (event.target !== input && !links.includes(event.target as HTMLAnchorElement)) return;
      event.preventDefault();
      const index = links.indexOf(document.activeElement as HTMLAnchorElement);
      const next = event.key === 'ArrowDown' ? links[index + 1] : links[index < 0 ? links.length - 1 : index - 1];
      (next ?? input).focus();
    }
  });
}

function openSearch(pointer = false) {
  if (!searchDialog || searchDialog.open || !isTerminal()) return;
  searchOrigin = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  searchDialog.toggleAttribute('data-pointer', pointer);
  searchDialog.showModal();
}

document.addEventListener('keydown', event => {
  if (event.defaultPrevented || !isTerminal() || event.altKey || event.shiftKey ||
      (!event.ctrlKey && !event.metaKey) || event.key.toLowerCase() !== 'k') return;
  if ((event.target as Element).closest('input, textarea, select, [contenteditable], [role="dialog"]') ||
      document.querySelector('dialog[open]')) return;
  event.preventDefault();
  openSearch();
});

document.addEventListener('astro:before-preparation', event => {
  const { sourceElement, from, to, signal } = event as TransitionBeforePreparationEvent;
  pointerNavigation = isTerminal() && terminalMotion.matches && sourceElement === pointerLink;
  pointerLink = null;
  if (!pointerNavigation || !document.startViewTransition || (window.visualViewport?.scale ?? 1) !== 1) return;

  const source = from.pathname.replace(/\/$/, '');
  const destination = to.pathname.replace(/\/$/, '');
  const opening = source === '/work' && destination === '/work/context-graph';
  const closing = source === '/work/context-graph' && destination === '/work' && to.hash === '#context-graph';
  if (!opening && !closing) return;

  const bounds = document.querySelector('[data-context-preview]')?.getBoundingClientRect();
  if (!bounds?.width || bounds.bottom <= 0 || bounds.top >= window.innerHeight) return;

  const direction = opening ? 'open' : 'close';
  contextHandoff = { signal, direction };
  document.documentElement.dataset.contextHandoff = direction;
  signal.addEventListener('abort', () => clearContextHandoff(signal), { once: true });
});

let pointerLink: Element | null = null;
document.addEventListener('click', event => {
  const target = event.target as Element;
  if (activeWorkspace?.hasAttribute('data-browsing') &&
      !activeWorkspace.contains(target) && !target.closest('[data-browse]')) {
    activeWorkspace.toggleAttribute('data-browse-motion', event.detail > 0);
    activeWorkspace.removeAttribute('data-browsing');
    document.querySelector('[data-browse]')?.setAttribute('aria-expanded', 'false');
  }
  const link = event.detail > 0 ? (event.target as Element).closest('a[href]') : null;
  pointerLink = link;
  window.setTimeout(() => { if (pointerLink === link) pointerLink = null; }, 0);
}, { capture: true });

function clearContextHandoff(signal: AbortSignal) {
  if (contextHandoff?.signal !== signal) return;
  contextHandoff = undefined;
  delete document.documentElement.dataset.contextHandoff;
}

document.addEventListener('astro:before-swap', event => {
  const { newDocument, signal, viewTransition } = event as TransitionBeforeSwapEvent;
  const handoff = contextHandoff?.signal === signal ? contextHandoff : undefined;
  newDocument.body.toggleAttribute('data-pointer-navigation', pointerNavigation && !handoff);
  pointerNavigation = false;
  if (handoff) {
    newDocument.documentElement.dataset.contextHandoff = handoff.direction;
    void viewTransition.finished.then(() => clearContextHandoff(signal), () => clearContextHandoff(signal));
  }
});

initialize();
document.addEventListener('astro:after-swap', () => {
  if (document.documentElement.hasAttribute('data-context-handoff')) renderDocuments();
});
document.addEventListener('astro:page-load', initialize);
