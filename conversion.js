/* Contact choices with project context. No messages are sent by this script. */
(() => {
  'use strict';
  if (window.DreidtConversion) return;

  function showArchiveEntry() {
    const item = document.getElementById(location.hash.slice(1));
    if (item?.matches('details.journal-old')) {
      item.open = true;
      item.scrollIntoView({block:'start', behavior:'instant'});
    }
  }
  showArchiveEntry();
  window.addEventListener('hashchange', showArchiveEntry);

  const CONTACTS = Object.freeze({
    telegram: 'https://t.me/TatyanaDreidt',
    max: 'https://max.ru/u/f9LHodD0cOIs8iqP11LCURZP0UBBaKsI-pZA3D1ewcjynh1YW67drLh8WVY',
    phone: 'tel:+79129546293'
  });
  const dialog = document.querySelector('#contact-dialog');
  const events = [];
  let returnFocus = null;
  let contextType = 'general';
  let previousOverflow = '';
  let copying = false;
  let contextVersion = 0;

  const clean = (value, limit = 180) => String(value || '').replace(/\s+/g, ' ').trim().slice(0, limit);
  const eventName = value => /^[a-z][a-z0-9_]{0,63}$/.test(value || '') ? value : null;

  const channelSource=(()=>{
    const params=new URL(location.href).searchParams;
    const entry=params.get('utm_source');
    if(entry==='yandex'&&params.get('utm_medium')==='cpc')return 'direct_ads';
    const sources=new Map([['yandex_maps','maps'],['telegram','telegram'],['vk','vk'],['max','max'],['chatgpt.com','chatgpt']]);
    if(sources.has(entry))return sources.get(entry);
    let host='';
    try {host=new URL(document.referrer).hostname}catch{}
    if(host==='chatgpt.com'||host==='perplexity.ai'||host==='www.perplexity.ai')return 'ai_referral';
    if(/(^|\.)(yandex\.(ru|com)|ya\.ru|google\.(ru|com))$/.test(host))return 'search_referral';
    return 'unknown';
  })();
  function track(name, type = contextType, forward = true) {
    if (!eventName(name)) return;
    // Public page path and category only; never a message, phone number, query or referrer.
    const item = { event: name, context_type: type, page: location.pathname, source:channelSource, time: Date.now() };
    events.push(item);
    if (events.length > 100) events.shift();
    if(!forward)return;
    // A counter ID or a global ym function alone must never enable analytics.
    window.DreidtStatistics?.goal(name,type,channelSource);
  }

  window.DreidtConversion = Object.freeze({
    // The bounded queue is volatile. It is not uploaded or persisted by this script.
    getEvents: () => events.map(item => ({ ...item }))
  });

  // Only public catalog keys and fixed options. Ignore restored state and form values.
  const portfolio=document.querySelector('[data-filter-gallery]');
  const estimate=document.querySelector('.estimate-panel');
  if(estimate){
    const plans=['apartment','house','bedroom','living','kitchen','kids','panorama','blackout'];
    const key=new URL(location.href).searchParams.get('plan');
    if(plans.includes(key))track('plan_landing',key);
    estimate.querySelectorAll('[data-job]').forEach(button=>button.addEventListener('click',()=>track('plan_select',({'6':'apartment','7':'house'})[button.dataset.job]||'windows')));
  }
  const allowedRooms=['all','bedroom','living','kitchen','kids','multi','details','other'];
  const roomEvent=key=>{if(allowedRooms.includes(key))track('room_select',key)};
  const catalogKey=button=>{
    const key=button?.id.replace(/^photo-/,'');
    return /^[a-z0-9-]{1,48}$/.test(key||'')?key:'portfolio';
  };
  if(portfolio){
    track('portfolio_view','portfolio');
    portfolio.addEventListener('click',event=>{
      if(!event.isTrusted)return;
      const filter=event.target.closest('[data-filter]');
      if(filter)roomEvent(filter.dataset.filter);
      const work=event.target.closest('.project');
      if(work)track('photo_view',catalogKey(work));
    });
    const first=new URL(location.href).searchParams.get('room');
    if(allowedRooms.includes(first))track('room_landing',first);
    portfolio.addEventListener('worktoggle',event=>{
      const {added,button}=event.detail;
      track(added?'selection_add':'selection_remove',catalogKey(button));
    });
  }
  document.querySelectorAll('.room-links a').forEach(link=>link.addEventListener('click',()=>roomEvent(new URL(link.href).searchParams.get('room'))));
  if(estimate){
    let started=false;
    estimate.addEventListener('input',event=>{
      if(!event.isTrusted)return;
      if(!started){track('estimate_edit','estimate');started=true}
      if(event.target.matches('[data-choice=room]'))roomEvent(['all','bedroom','living','kitchen','kids','multi','multi','multi','other'][event.target.selectedIndex]);
    });
  }
  document.querySelector('.finder')?.addEventListener('toggle',event=>{
    if(event.target.open)track('finder_open','finder');
  });
  document.querySelector('.finder')?.addEventListener('click',event=>{
    if(event.target.closest('.option-grid button') && document.querySelector('.fit-result'))track('finder_result','finder');
  });
  document.querySelectorAll('video').forEach(v=>v.addEventListener('play',()=>track('portfolio_video_play','video')));

  function canonicalUrl(anchor) {
    const canonical = document.querySelector('link[rel="canonical"]')?.href || location.href;
    try {
      const base = new URL(canonical, location.href);
      const photo = anchor?.dataset.photoId;
      const requested = photo ? '' : anchor?.dataset.projectUrl || anchor?.dataset.serviceUrl;
      const selected = requested ? new URL(requested, base) : base;
      const url = /^https?:$/.test(selected.protocol) && selected.origin === base.origin ? selected : base;
      url.search = '';
      url.hash = /^(photo|clip)-[a-z0-9-]+$/.test(photo || '') ? photo : '';
      return url.href;
    } catch (_) {
      return location.origin + location.pathname;
    }
  }

  function setStatus(message) {
    const status = dialog?.querySelector('[data-contact-status]');
    if (status) status.textContent = message;
  }

  // The estimate link uses the public work key only, never typed text or a referral.
  const quotedWork = document.createElement('div');
  quotedWork.className='quoted-work';
  quotedWork.hidden=true;
  dialog?.querySelector('label[for="contact-message"]')?.before(quotedWork);
  function workContext(anchor) {
    quotedWork.hidden=true;
    quotedWork.replaceChildren();
    const id=anchor.dataset.photoId;
    if(!portfolio || !/^photo-[a-z0-9-]+$/.test(id||''))return;
    const card=document.getElementById(id)?.closest('.media-item');
    const original=card?.querySelector('.project img');
    if(!original)return;
    const thumb=new Image(58,62);
    thumb.alt='';
    thumb.src=original.currentSrc||original.src;
    const info=document.createElement('div');
    const title=document.createElement('strong');
    title.textContent=clean(anchor.dataset.project);
    info.append(title);
    // Bedding and accessories need a different set of measurements.
    if(['bedroom','living','kitchen','kids'].includes(card.dataset.category) &&
       !['maps-blue-bedspread','maps-two-sided','maps-kids-throw','pleated-blinds'].includes(id.slice(6))){
      const next=new URL(portfolio.dataset.estimateUrl,location.href);
      next.searchParams.set('room',card.dataset.category);
      next.hash='prices~'+id.slice(6);
      const link=document.createElement('a');
      link.href=next.href;
      link.textContent='Добавить размеры окна →';
      link.dataset.analyticsEvent='work_measure';
      info.append(link);
    }
    quotedWork.append(thumb,info);quotedWork.hidden=false;
  }
  function prepare(anchor) {
    workContext(anchor);
    contextVersion++;
    const project = clean(anchor.dataset.project);
    const service = clean(anchor.dataset.service);
    // A generic CTA on a case/service page still belongs to that page's subject.
    const pageName = new URL(canonicalUrl()).pathname.replace(/\/$/,'.html').split('/').pop().replace(/^concept-\d{2}-/, '');
    const pageType = /^(proekt|statya)-/.test(pageName) ? 'project' : /^(poshiv-shtor|rimskie-shtory|tekstilnoe-dekorirovanie|karniznye-sistemy)\.html$/.test(pageName) ? 'service' : 'general';
    const pageLabel = pageType === 'general' ? '' : clean(document.querySelector('main h1')?.textContent);
    contextType = anchor.hasAttribute('data-project') ? 'project' : anchor.hasAttribute('data-service') ? 'service' : pageType;
    const nearbyTitle = anchor.closest('article')?.querySelector('h2, h3')?.textContent;
    const label = project || service || pageLabel || (contextType !== 'general' ? clean(nearbyTitle) : '') || 'Подбор штор и текстиля';
    const partnership = anchor.hasAttribute('data-partnership');
    const title = dialog.querySelector('#contact-dialog-title');
    if (title) title.textContent = anchor.classList.contains('photo-start') ? 'Расчёт по фото окна' : anchor.dataset.photoId ? 'Расчёт по образцу' : partnership ? 'Обсудим сотрудничество' : anchor.hasAttribute('data-visit') ? 'Выезд с образцами' : anchor.hasAttribute('data-selection-contact') ? 'Обсудить подборку' : anchor.dataset.brief ? 'Запрос на расчёт' : 'Обсудим ваш интерьер';
    const message = dialog.querySelector('[data-contact-message]');
    if (message) {
      const byService = {
        'poshiv-shtor.html': 'Хочу заказать шторы. Какие размеры нужны для предварительного расчёта по фото окна?',
        'rimskie-shtory.html': 'Хочу заказать римскую штору. Поможете выбрать крепление и рассчитать стоимость вместе с механизмом?',
        'karniznye-sistemy.html': 'Помогите подобрать карниз. Какие размеры и фото нужны, чтобы узнать стоимость карниза и установки?',
        'tekstilnoe-dekorirovanie.html': 'Хочу заказать текстиль для дома. Подскажите, как снять размеры и подобрать ткань для расчёта стоимости?',
        'kontakty.html': 'Хочу посмотреть образцы тканей в мастерской. Когда можно приехать?'
      };
      let request = byService[pageName] || 'Хочу подобрать шторы. Можно прислать фото окна и узнать примерную стоимость?';
      if (anchor.hasAttribute('data-visit')) {
        request = 'Хочу посмотреть образцы тканей у себя дома и обсудить замер. Сколько стоит выезд и когда можно договориться о встрече?';
      } else if (partnership) {
        request = 'Хочу обсудить пошив текстиля по дизайн-проекту. Какие материалы прислать для оценки стоимости и сроков?';
      } else if (!anchor.dataset.photoId && pageName.startsWith('statya-')) {
        request = `Хочу обсудить похожий заказ по вашей статье «${label}». Какие фото и размеры прислать?\n${canonicalUrl(anchor)}`;
      } else if (anchor.dataset.photoId?.startsWith('photo-')) {
        const card=document.getElementById(anchor.dataset.photoId)?.closest('.media-item');
        const question=({
          'photo-maps-kitchen-wave':'У меня рядом со столом мало места. Подойдёт ли такая складка?',
          'photo-maps-living-niche':'Хватит ли места в моей нише для такой складки?',
          'photo-maps-tall-window':'Какой карниз выдержит такие портьеры?',
          'photo-maps-hand-pleats':'Как избежать света по краям штор?',
          'photo-maps-roman':'Сможет ли створка открываться с такой шторой?'
        })[anchor.dataset.photoId] || ({kitchen:'Как учесть открывание окна?',kids:'Как подобрать ткань для детской?',living:'Можно ли оставить мой карниз?'})[card?.dataset.category] || '';
        request = `Понравилась работа «${label}». Сколько стоит похожая?${question?' '+question:''}\n${canonicalUrl(anchor)}`;
      } else if (anchor.dataset.photoId || project || pageType === 'project') {
        request = `Мне понравилась работа «${label}». Сколько примерно стоит похожий заказ и что входит в цену?\n${canonicalUrl(anchor)}`;
      }
      message.value = anchor.dataset.brief || `Здравствуйте, Татьяна!\n${request}`;
      message.readOnly = false;
      dialog.querySelector('[data-contact-copy]').disabled = false;
      message.wrap = 'soft';
      message.style.overflowY = 'auto';
      message.style.overflowWrap = 'anywhere';
    }
    for (const [channel, href] of Object.entries(CONTACTS)) {
      dialog.querySelectorAll(`[data-contact-${channel}]`).forEach(link => {
        // Keep the real recipient. Copying is a reliable reserve across messenger clients.
        link.href = href;
        if (channel==='telegram'||channel==='max') link.textContent='Скопировать и открыть '+(channel==='max'?'MAX':'Telegram');
        link.setAttribute('data-direct-contact', '');
      });
    }
    setStatus(anchor.classList.contains('photo-start') ? 'Выберите чат, вставьте текст и приложите фото окна целиком, от потолка до пола.' :
       anchor.dataset.photoId ? 'Ссылка уже в тексте. Вставьте его в чат и добавьте своё фото по желанию.' :
       partnership ? 'Выберите чат и вставьте сообщение. Проект можно приложить в переписке.' :
       'Выберите чат и вставьте сообщение. При желании приложите фото окна.');
  }

  function openContact(anchor) {
    if (!dialog || typeof dialog.showModal !== 'function') return false;
    prepare(anchor);
    if (!dialog.open) {
      returnFocus = anchor;
      try { dialog.showModal(); }
      catch (_) { return false; }
      previousOverflow = document.documentElement.style.overflow;
      document.documentElement.style.overflow = 'hidden';
    }
    const preview = dialog.querySelector('[data-contact-message]');
    if (preview) {
      preview.style.height = 'auto';
      preview.style.height = Math.min(preview.scrollHeight+3, Math.max(160,window.innerHeight * .34))+'px';
      preview.scrollTop = 0;
    }
    dialog.scrollTop = 0;
    const first = dialog.querySelector('[autofocus]') || dialog.querySelector('[data-contact-max]') || dialog.querySelector('[data-contact-copy]') || dialog.querySelector('.contact-dialog-close');
    first?.focus({ preventScroll: true });
    return true;
  }

  async function copyRequest(button, openingChat=false) {
    const message = dialog?.querySelector('[data-contact-message]');
    if (!message?.value || copying) return;
    const request = { text: message.value, type: contextType, version: contextVersion };
    copying = true;
    button.disabled = true;
    let copied = false;
    try {
      if (navigator.clipboard?.writeText && window.isSecureContext) {
        await navigator.clipboard.writeText(request.text);
        copied = true;
      }
    } catch (_) { /* User action still offers a selectable manual copy below. */ }
    const currentRequest = dialog.open && contextVersion === request.version && message.value === request.text;
    if (!copied && currentRequest) {
      message.focus({ preventScroll: true });
      message.select();
      message.setSelectionRange(0, message.value.length);
      try { copied = document.execCommand('copy'); }
      catch (_) { copied = false; }
    }
    if (copied) {
      if (currentRequest) setStatus('Запрос скопирован. Вставьте его в MAX или Telegram. Фото можно прикрепить там же.');
      if(!openingChat)track(eventName(button.dataset.analyticsEvent) || 'contact_message_copy', request.type);
    } else if (currentRequest) {
      setStatus('Автоматическое копирование недоступно. Текст выделен: скопируйте его через меню устройства или Ctrl+C.');
      track('contact_copy_manual', request.type);
    }
    copying = false;
    button.disabled = !message.value.trim();
  }

  if (dialog) {
    const field = dialog.querySelector('[data-contact-message]');
    const clipboardButton=dialog.querySelector('[data-contact-copy]');
    for (const link of dialog.querySelectorAll('[data-contact-max],[data-contact-telegram]')) {
      const channel=link.hasAttribute('data-contact-max')?'MAX':'Telegram';
      const label=()=>{link.textContent=field?.value.trim()?'Скопировать и открыть '+channel:channel+' ↗';};
      field?.addEventListener('input',label);
      link.addEventListener('click',event=>{
        if(!field?.value.trim() || event.defaultPrevented || event.ctrlKey || event.metaKey)return;
        // Keep the normal link navigation inside the original tap.
        void copyRequest(clipboardButton,true);
      });
    }
    field?.addEventListener('input', () => {
      const empty = !field.value.trim();
      dialog.querySelector('[data-contact-copy]').disabled = empty || copying;
      if(quotedWork.querySelector('a'))quotedWork.querySelector('a').hidden=true;
      setStatus(empty ? 'Откройте чат, чтобы написать Татьяне напрямую.' : 'Выберите чат и вставьте изменённый текст.');
    });
    dialog.style.maxHeight = 'calc(100dvh - 32px)';
    dialog.style.overflowY = 'auto';
    dialog.querySelectorAll('.contact-dialog-close').forEach(button => button.addEventListener('click', () => dialog.close()));
    // Keep Tab inside the modal, including browsers that otherwise visit chrome
    // between the last and first controls. Native dialog still handles Escape.
    dialog.addEventListener('keydown', event => {
      if (event.key !== 'Tab' || event.ctrlKey || event.metaKey || event.altKey) return;
      const controls = Array.from(dialog.querySelectorAll('a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'))
        .filter(control => control.getClientRects().length && getComputedStyle(control).visibility !== 'hidden');
      const first = controls[0], last = controls[controls.length - 1];
      if (!first) { event.preventDefault(); return; }
      if ((!event.shiftKey && document.activeElement === last) || (event.shiftKey && document.activeElement === first)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus({ preventScroll: true });
      }
    });
    dialog.addEventListener('close', () => {
      if (field) field.value = '';
      document.documentElement.style.overflow = previousOverflow;
      const target = returnFocus;
      returnFocus = null;
      if (target?.isConnected) target.focus({ preventScroll: true });
    });
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const bounds = dialog.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
    });
  }

  document.addEventListener('click', event => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target || event.defaultPrevented) return;
    const copy = target.closest('[data-contact-copy]');
    if (copy && dialog?.contains(copy)) {
      event.preventDefault();
      void copyRequest(copy);
      return;
    }
    const anchor = target.closest('a');
    if (anchor) {
      const href = anchor.getAttribute('href') || '';
      const plainClick = event.button === 0 && !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey;
      // Service cards with a real page URL remain ordinary navigation links.
      const trigger = href === '#contact' || anchor.hasAttribute('data-project');
      if (plainClick && trigger && !anchor.hasAttribute('data-direct-contact') && openContact(anchor)) {
        event.preventDefault();
        track(eventName(anchor.dataset.analyticsEvent) || 'contact_dialog_open');
        return;
      }
      let channel = null;
      if (href.startsWith(CONTACTS.phone) || href.startsWith('tel:')) channel = 'contact_phone';
      else if (href.startsWith(CONTACTS.telegram)) channel = 'contact_telegram';
      else if (href.startsWith(CONTACTS.max)) channel = 'contact_max';
      if (channel) {
        track(eventName(anchor.dataset.analyticsEvent) || channel, dialog?.contains(anchor) ? contextType : 'general');
        return;
      }
    }
    const marked = target.closest('[data-analytics-event]');
    if (!marked || (marked.matches('summary') && marked.parentElement.open)) return;
    track(marked.dataset.analyticsEvent, 'general');
  });
})();
