(() => {
  'use strict';
  const viewport = matchMedia('(max-width: 760px)');
  const root = document.documentElement;
  const header = document.querySelector('.shell > header');
  const brand = header?.querySelector('.brand');
  const nav = header?.querySelector('nav');
  const review = document.querySelector('.review');
  const account = review?.querySelector('.top-account-actions');
  if (!header || !brand || !nav || !review || !account) return;

  const row = document.createElement('div');
  row.className = 'opbr-mobile-row';
  const settings = document.createElement('div');
  settings.className = 'opbr-mobile-settings';
  settings.id = 'opbr-mobile-settings';
  settings.hidden = true;
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'opbr-mobile-toggle';
  toggle.dataset.noL10n = '';
  nav.id ||= 'opbr-main-navigation';
  toggle.setAttribute('aria-controls', nav.id + ' ' + settings.id);
  toggle.innerHTML = '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg><span></span>';
  const profile = account.querySelector('#player-entry');
  const moved = new Map();
  const move = (element, target) => {
    if (!element || moved.has(element)) return;
    const anchor = document.createComment('opbr-mobile-slot');
    element.before(anchor);
    moved.set(element, anchor);
    target.append(element);
  };
  const labels = () => {
    const en = root.lang === 'en';
    toggle.lastElementChild.textContent = en ? 'Menu' : 'Меню';
    if (root.hasAttribute('data-opbr-mobile-shell')) {
      profile?.setAttribute('aria-label', profile.textContent.trim() || (en ? 'My profile' : 'Мой профиль'));
    }
  };

  let expanded = false;
  function setExpanded(next, focus = false) {
    expanded = next;
    header.classList.toggle('is-mobile-menu-open', next);
    settings.hidden = !next;
    toggle.setAttribute('aria-expanded', String(next));
    if (!next) review.querySelector('.theme-menu')?.removeAttribute('open');
    if (focus) toggle.focus();
  }

  function activate() {
    const mobile = viewport.matches;
    setExpanded(false);
    if (mobile) {
      header.prepend(row);
      header.append(settings);
      move(brand, row);
      move(account, row);
      const wallet = account.querySelector('[data-opbr-wallet]');
      if (wallet) move(wallet, review.querySelector('.review-actions') || review);
      row.append(toggle);
      move(review, settings);
      // The preview owns its own click handlers and state. Move, never clone, its UI.
      move(document.querySelector('.winter-launch'), settings);
      move(document.querySelector('.winter-chooser'), header);
      root.setAttribute('data-opbr-mobile-shell', '');
    } else {
      for (const [element, anchor] of [...moved].reverse()) anchor.replaceWith(element);
      moved.clear();
      row.remove();
      settings.remove();
      root.removeAttribute('data-opbr-mobile-shell');
      profile?.removeAttribute('aria-label');
    }
    labels();
  }

  toggle.addEventListener('click', () => setExpanded(!expanded));
  header.addEventListener('click', event => {
    if (!expanded || event.defaultPrevented) return;
    const link = event.target.closest('a[href]');
    if (link && (nav.contains(link) || row.contains(link) || settings.contains(link))) setExpanded(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !expanded || event.defaultPrevented) return;
    if (review.querySelector('.theme-menu[open]')) {
      const theme = review.querySelector('.theme-menu[open]');
      theme.open = false;
      theme.querySelector('summary')?.focus();
    } else {
      setExpanded(false, true);
    }
  });
  window.addEventListener('hashchange', () => { if (expanded) setExpanded(false); });
  new MutationObserver(labels).observe(root, {attributes:true, attributeFilter:['lang']});
  viewport.addEventListener('change', activate);
  activate();
})();