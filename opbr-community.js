(() => {
  'use strict';
  const mount = () => {
    if (document.querySelector('.opbr-community-dock')) return;
    const element = (tag, className, text) => {
      const node = document.createElement(tag);
      if (className) node.className = className;
      if (text !== undefined) node.textContent = text;
      return node;
    };
    const btn = (label, cls) => {
      const node = element('button', cls, label); node.type = 'button'; return node;
    };
    const format = new Intl.DateTimeFormat('ru', { hour: '2-digit', minute: '2-digit' });
    const dock = element('aside', 'opbr-community-dock');
    dock.setAttribute('aria-label', 'Сообщество OPBRBase');
    const chatButton = btn('Чат', 'opbr-community-launch');
    const feedbackButton = document.getElementById('opbr-feedback-entry') || btn('Отзывы', 'opbr-community-launch');
    feedbackButton.setAttribute('aria-label', 'Пожелания и отзывы');
    for (const item of [chatButton, feedbackButton]) {
      item.setAttribute('aria-haspopup', 'dialog');
      item.setAttribute('aria-controls', 'opbr-community-dialog');
      item.setAttribute('aria-expanded', 'false');
    }
    const presence = element('span', 'opbr-community-presence', 'Онлайн: —');
    presence.setAttribute('aria-live', 'off');
    dock.append(chatButton, presence);
    if (!feedbackButton.isConnected) dock.append(feedbackButton);
    feedbackButton.hidden = false;
    const dialog = element('dialog', 'opbr-community-dialog');
    dialog.id = 'opbr-community-dialog';
    dialog.setAttribute('aria-labelledby', 'opbr-community-title');
    const head = element('header', 'opbr-community-head');
    const headText = element('div');
    const eyebrow = element('p', 'opbr-community-eyebrow', 'OPBRBASE');
    const heading = element('h2', '', 'Сообщество');
    heading.id = 'opbr-community-title';
    headText.append(eyebrow, heading);
    const close = btn('×', 'opbr-community-close');
    close.setAttribute('aria-label', 'Закрыть сообщество');
    head.append(headText, close);
    const tabs = element('div', 'opbr-community-tabs'); tabs.setAttribute('role', 'tablist');
    tabs.setAttribute('aria-label', 'Разделы сообщества');
    const chatTab = btn('Чат', 'opbr-community-tab');
    const feedbackTab = btn('Пожелания и отзывы', 'opbr-community-tab');
    const chatPanel = element('section', 'opbr-community-panel');
    const feedbackPanel = element('section', 'opbr-community-panel');
    const pairs = { chat: [chatTab, chatPanel], feedback: [feedbackTab, feedbackPanel] };
    for (const [key, [tab, panel]] of Object.entries(pairs)) {
      tab.id = 'opbr-community-tab-' + key;
      panel.id = 'opbr-community-panel-' + key;
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-controls', panel.id);
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', tab.id);
      tabs.append(tab);
    }
    const chatSub = element('p', 'opbr-community-copy', 'Общий чат для игроков OPBRBase.');
    const chatState = element('p', 'opbr-community-state');
    chatState.setAttribute('role', 'status');
    const messages = element('div', 'opbr-community-messages');
    messages.setAttribute('role', 'log');
    messages.setAttribute('aria-label', 'Сообщения чата');
    messages.setAttribute('aria-live', 'off');
    messages.tabIndex = 0;
    const feedSub = element('p', 'opbr-community-copy', 'Отзывы и пожелания видит только владелец сайта. В общем чате они не появятся.');
    const makeForm = (isChat) => {
      const guest = element('div', 'opbr-community-guest');
      const guestText = element('p', 'opbr-community-copy');
      const portal = element('a', 'opbr-community-secondary', 'Войти в аккаунт');
      portal.href = '#player/login';
      guest.append(guestText, portal);
      const form = element('form', 'opbr-community-form');
      const status = element('p', 'opbr-community-state');
      status.setAttribute('role', 'status');
      const textLabel = element('label', 'opbr-community-label', isChat ? 'Сообщение' : 'Что хотите рассказать?');
      textLabel.htmlFor = 'opbr-community-text-' + (isChat ? 'chat' : 'feedback');
      const input = element('textarea', 'opbr-community-input');
      input.id = textLabel.htmlFor;
      input.name = 'text'; input.required = true;
      input.rows = isChat ? 2 : 4;
      input.maxLength = isChat ? 500 : 2000;
      input.placeholder = isChat ? 'Напишите сообщение…' : 'Напишите ваш отзыв или пожелание…';
      let kind = null;
      if (!isChat) {
        const label = element('label', 'opbr-community-label', 'Тип сообщения');
        kind = element('select', 'opbr-community-input');
        kind.id = 'opbr-community-feedback-kind'; kind.name = 'kind'; label.htmlFor = kind.id;
        for (const [value, title] of [['review','Отзыв'],['wish','Пожелание']]) {
          const option = element('option', '', title); option.value = value; kind.append(option);
        }
        form.append(label, kind);
      }
      const action = btn(isChat ? 'Отправить' : 'Отправить владельцу', 'opbr-community-primary');
      action.type = 'submit';
      form.append(textLabel, input, action);
      form.hidden = true;
      return { guest, guestText, portal, form, input, kind, action, status, pending: false };
    };
    const chat = makeForm(true), feedback = makeForm(false);
    chatPanel.append(chatSub, chatState, messages, chat.guest, chat.form, chat.status);
    feedbackPanel.append(feedSub, feedback.guest, feedback.form, feedback.status);
    dialog.append(head, tabs, chatPanel, feedbackPanel);
    document.body.append(dock, dialog);
    let current = 'chat', trigger = null, api = null, unsubscribeChat = null, unsubscribePresence = null;
    let listenToken = 0, authToken = 0, chatListening = false, chatPopulated = false;
    const findApi = () => window.OPBRCommunityAPI ?? null;
    const accountUrl = () => {
      const fallback = '#player/login';
      try {
        const raw = typeof api?.portal === 'function' ? api.portal() : api?.portal;
        if (typeof raw !== 'string' || !raw.trim()) return fallback;
        const url = new URL(raw, window.location.href);
        if (url.protocol === 'https:' || (url.protocol === 'http:' && url.origin === window.location.origin)) return url.href;
      } catch {}
      return fallback;
    };
    function setStatus(node, message, kind = '') {
      node.textContent = message;
      node.dataset.status = kind;
    }
    function setPresence(n) {
      const count = Number.isSafeInteger(n) && n >= 0 ? n : null;
      const label = count === null ? '—' : count >= 200 ? '200+' : String(count);
      presence.textContent = 'Онлайн: ' + label;
      presence.classList.toggle('has-count', count !== null);
      presence.title = count === null ? 'Данные об онлайне пока недоступны' : 'Активные браузеры за последние 3 минуты: ' + label;
      presence.setAttribute('aria-label', presence.title);
    }
    function release(fn) { try { if (typeof fn === 'function') fn(); } catch {} }
    function stopChat() {
      ++listenToken;
      release(unsubscribeChat); unsubscribeChat = null;
      chatListening = false;
    }
    function readMessages(list) {
      if (!Array.isArray(list)) return;
      const atEnd = !chatPopulated || messages.scrollHeight - messages.scrollTop - messages.clientHeight <= 40;
      const previousScroll = messages.scrollTop;
      const frag = document.createDocumentFragment();
      const valid = list.filter(row => row && typeof row.nick === 'string' && typeof row.text === 'string' && row.text.trim()).slice(-80);
      for (const row of valid) {
        const item = element('article', 'opbr-community-message');
        const meta = element('div', 'opbr-community-message-meta');
        const nick = element('strong', '', row.nick.slice(0, 60));
        meta.append(nick);
        if (typeof row.time === 'string' || typeof row.time === 'number' || row.time instanceof Date) {
          const t = new Date(row.time);
          if (Number.isFinite(t.getTime())) {
            const when = element('time', '', format.format(t));
            when.dateTime = t.toISOString(); when.title = t.toLocaleString('ru'); meta.append(when);
          }
        }
        item.append(meta, element('p', '', row.text.slice(0, 2000)));
        frag.append(item);
      }
      messages.replaceChildren(frag);
      chatPopulated = true;
      setStatus(chatState, valid.length ? '' : 'Пока нет сообщений.');
      messages.scrollTop = atEnd ? messages.scrollHeight : previousScroll;
    }
    function startChat() {
      if (!dialog.open || current !== 'chat' || chatListening) return;
      if (typeof api?.onChat !== 'function') {
        setStatus(chatState, 'Чат пока недоступен.', 'error'); return;
      }
      chatListening = true;
      const callbackToken = ++listenToken;
      setStatus(chatState, chatPopulated ? '' : 'Подключение к чату…');
      try {
        unsubscribeChat = api.onChat(list => {
          if (listenToken === callbackToken) readMessages(list);
        }, () => {
          if (listenToken === callbackToken) setStatus(chatState, 'Не удалось загрузить чат. Попробуйте открыть панель заново.', 'error');
        });
      } catch {
        chatListening = false;
        setStatus(chatState, 'Не удалось подключиться к чату.', 'error');
      }
    }
    async function refreshAuth() {
      const request = ++authToken;
      const worker = api;
      let allowed = false;
      if (typeof worker?.canPost === 'function') {
        try { allowed = (await worker.canPost()) === true; } catch {}
      }
      if (request !== authToken) return;
      const url = accountUrl();
      for (const state of [chat, feedback]) {
        const ready = typeof worker?.[state === chat ? 'sendChat' : 'sendFeedback'] === 'function';
        state.portal.href = url;
        state.portal.hidden = !ready || allowed;
        const open = allowed && ready;
        state.form.hidden = !open;
        state.guest.hidden = open;
        state.guestText.textContent = ready ?
          (state === chat ? 'Войдите, чтобы написать в чат.' : 'Войдите, чтобы отправить отзыв или пожелание.') :
          (state === chat ? 'Отправка сообщений пока недоступна.' : 'Форма отзывов пока недоступна.');
      }
    }
    function refreshApi() {
      const next = findApi();
      if (next !== api) {
        stopChat(); release(unsubscribePresence); unsubscribePresence = null;
        chatPopulated = false; messages.replaceChildren(); setPresence(null);
        api = next;
        const active = api;
        if (typeof active?.onPresence === 'function') {
          try {
            unsubscribePresence = active.onPresence(count => { if (active === api) setPresence(count); });
          } catch {}
        }
      }
      startChat();
      void refreshAuth();
    }
    function select(key) {
      if (key !== current && current === 'chat') stopChat();
      current = key;
      dialog.dataset.communityView = key;
      for (const [candidate, [tab, panel]] of Object.entries(pairs)) {
        const active = candidate === key;
        tab.setAttribute('aria-selected', String(active));
        tab.tabIndex = active ? 0 : -1;
        panel.hidden = !active;
      }
      if (dialog.open) {
        chatButton.setAttribute('aria-expanded', String(key === 'chat'));
        feedbackButton.setAttribute('aria-expanded', String(key === 'feedback'));
      }
      startChat();
      void refreshAuth();
    }
    for (const state of [chat, feedback]) {
      state.form.addEventListener('submit', async event => {
        event.preventDefault();
        if (state.pending) return;
        const value = state.input.value.trim();
        if (!value || value.length > state.input.maxLength) {
          setStatus(state.status, 'Введите сообщение.', 'error'); state.input.focus(); return;
        }
        const worker = api;
        state.pending = true; state.action.disabled = true;
        setStatus(state.status, 'Отправляем…');
        try {
          if (typeof worker?.canPost !== 'function' || await worker.canPost() !== true) {
            setStatus(state.status, 'Для отправки нужно войти в аккаунт.', 'error');
            return;
          }
          const result = state === chat ? await worker.sendChat(value) :
            await worker.sendFeedback({ kind: state.kind.value === 'wish' ? 'wish' : 'review', text: value });
          if (result === false || result?.ok === false || result?.error) throw new Error('send');
          if (state.input.value.trim() === value) state.input.value = '';
          setStatus(state.status, state === chat ? 'Сообщение отправлено.' : 'Спасибо! Сообщение отправлено владельцу сайта.', 'success');
        } catch {
          setStatus(state.status, 'Не удалось отправить. Попробуйте ещё раз.', 'error');
        } finally {
          state.pending = false; state.action.disabled = false;
          void refreshAuth();
        }
      });
      state.portal.addEventListener('click', () => {
        let portal; try { portal = new URL(state.portal.href); } catch {}
        if (portal?.origin === location.origin || state.portal.getAttribute('href')?.startsWith('#')) closePanel();
      });
    }

    function open(key, button) {
      trigger = button;
      select(key);
      if (!dialog.open) dialog.showModal();
      chatButton.setAttribute('aria-expanded', String(key === 'chat'));
      feedbackButton.setAttribute('aria-expanded', String(key === 'feedback'));
      refreshApi();
      pairs[key][0].focus();
    }
    chatButton.addEventListener('click', () => open('chat', chatButton));
    feedbackButton.addEventListener('click', () => open('feedback', feedbackButton));
    for (const [key, [tab]] of Object.entries(pairs)) {
      tab.addEventListener('click', () => select(key));
      tab.addEventListener('keydown', event => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();
        const next = event.key === 'Home' ? 'chat' : event.key === 'End' ? 'feedback' : key === 'chat' ? 'feedback' : 'chat';
        select(next); pairs[next][0].focus();
      });
    }
    function afterClose() {
      stopChat();
      chatButton.setAttribute('aria-expanded', 'false');
      feedbackButton.setAttribute('aria-expanded', 'false');
      trigger?.focus();
    }
    function closePanel() {
      if (dialog.open) dialog.close();
      afterClose();
    }
    close.addEventListener('click', closePanel);
    dialog.addEventListener('cancel', event => { event.preventDefault(); closePanel(); });
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const box = dialog.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) closePanel();
    });
    dialog.addEventListener('close', () => { if (!dialog.open && [chatButton, feedbackButton].some(button => button.getAttribute('aria-expanded') === 'true')) afterClose(); });
    window.addEventListener('opbr:community-ready', refreshApi);
    window.addEventListener('opbr:community-auth', refreshApi);
    window.addEventListener('focus', refreshApi);
    select('chat');
    refreshApi();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true });
  else mount();
})();
