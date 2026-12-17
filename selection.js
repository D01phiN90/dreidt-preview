/* Save public photo IDs in this browser only when the visitor asks. */
(() => {
  'use strict';
  const widget = document.querySelector('.voices-widget');
  widget?.addEventListener('toggle', () => {
    const host = widget.querySelector('[data-reviews-frame]');
    if (!widget.open || host.childElementCount) return;
    const frame = document.createElement('iframe');
    frame.title = 'Отзывы о мастерской Драйдт на Яндекс Картах';
    frame.referrerPolicy = 'no-referrer';
    frame.src = 'https://yandex.ru/maps-reviews-widget/89110050326?comments';
    host.append(frame);
  });
  const oldAnchors = new Map([
    ['our-portfolio','projects'],['our-contacts','contact'],['order-call','contact'],
    ['leave-request','prices'],['leave-request-rate','prices'],['order-visualization','contact']
  ]);
  function oldSection() {
    if(location.hash==='#order-collaboration' || location.hash==='#collaboration'){
      const partner=document.querySelector('[data-partnership],a.journal-partners');
      if(partner)partner.scrollIntoView({block:'center'});
      return;
    }
    const id = oldAnchors.get(location.hash.slice(1));
    if (id) (document.getElementById(id) || document.getElementById('contact'))?.scrollIntoView({block:'start'});
  }
  window.addEventListener('hashchange',oldSection);
  oldSection();

  const gallery = document.querySelector('[data-filter-gallery]');
  if (!gallery) return;
  const heart = '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M12 21 3.3 12.5C-2 6.7 5.2-.8 10.8 4.7L12 6l1.2-1.3C18.8-.8 26 6.7 20.7 12.5Z"/></svg>';
  const works = new Map();
  const selected = new Set();
  const lightbox = document.getElementById('gallery-dialog');
  const tray = document.createElement('button');
  tray.type = 'button';
  tray.className = 'shortlist-open';
  tray.hidden = true;
  tray.innerHTML = heart+'<span></span>';
  tray.setAttribute('aria-haspopup','dialog');
  tray.dataset.analyticsEvent = 'selection_open';
  const modal = document.createElement('dialog');
  modal.id = 'shortlist';
  modal.setAttribute('aria-labelledby','shortlist-title');
  modal.innerHTML = '<button type="button" class="shortlist-close" aria-label="Закрыть подборку">×</button>'+
    '<h2 id="shortlist-title">Моя подборка</h2><p>Покажите подборку близким или обсудите её с Татьяной.</p>'+
    '<ul></ul><div class="shortlist-actions"><a class="button" href="#contact" data-selection-contact data-analytics-event="selection_request">Обсудить с Татьяной ↗</a>'+
    '<button type="button" data-share-list data-analytics-event="selection_copy">Скопировать ссылку</button></div>'+
    '<a class="estimate-selection" data-brief-link>Добавить размеры к подборке →</a>'+
    '<input aria-label="Ссылка на подборку" type="text" readonly hidden><p role="status"></p>';
  const list=modal.querySelector('ul');
  const ask=modal.querySelector('[data-selection-contact]');
  const status=modal.querySelector('[role=status]');
  const fallback=modal.querySelector('input');
  const storageKey='dreidt:portfolio:photos:v1';
  const remember=document.createElement('label');
  remember.className='keep-list';
  remember.innerHTML='<input type="checkbox" autocomplete="off" data-remember><span></span>';
  const check=remember.firstChild;
  const note=remember.lastChild;
  const shareList=document.createElement('button');
  shareList.type='button';
  shareList.textContent='Поделиться подборкой ↗';
  shareList.dataset.shareSelection='';
  if(navigator.share)modal.querySelector('.shortlist-actions').append(shareList);
  shareList.onclick=async()=>{
    try{await navigator.share({title:'Шторы — подборка работ Драйдт',url:link()});}
    catch(e){if(e.name!=='AbortError')modal.querySelector('[data-share-list]').click();}
  };
  list.after(remember);
  function readSaved(){
    try{
      const ids=JSON.parse(localStorage.getItem(storageKey));
      return Array.isArray(ids)?ids.filter(id=>works.has(id)):[];
    }catch{return [];}
  }
  function updateNote(){
    note.textContent=check.checked?'Сохранено в этом браузере. Снимите отметку, чтобы удалить.':
      readSaved().length?'Заменить сохранённую подборку этой':'Запомнить подборку в этом браузере';
  }
  function save(){
    try{
      if(check.checked&&selected.size)localStorage.setItem(storageKey,JSON.stringify([...selected]));
      else {localStorage.removeItem(storageKey);check.checked=false;}
      status.textContent='';
    }catch{
      check.checked=readSaved().length>0 && !check.checked;
      status.textContent='Браузер не разрешил изменить сохранённые данные. Скопируйте ссылку на подборку.';
    }
    updateNote();
  }
  check.onchange=save;
  document.body.append(tray,modal);
  gallery.querySelector('.selection-hint').hidden = false;

  function makeButton() {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'save-work';
    b.innerHTML = heart+'<span>В подборку</span>';
    return b;
  }
  const inModal=makeButton();
  inModal.classList.add('save-current');
  lightbox.querySelector('.photo-ask').before(inModal);
  const currentKey=()=>lightbox.querySelector('.photo-ask').dataset.photoId?.slice(6);
  function paint(button,key) {
    if (!works.has(key)) return;
    const on=selected.has(key);
    button.setAttribute('aria-pressed',String(on));
    button.setAttribute('aria-label',(on?'Убрать из подборки — ':'В подборку — ')+works.get(key).title);
    button.querySelector('span').textContent=on?'В подборке':'В подборку';
  }
  function toggle(key) {
    if (!works.has(key)) return;
    if (selected.has(key)) selected.delete(key);
    else selected.add(key);
    gallery.dispatchEvent(new CustomEvent('worktoggle',{detail:{added:selected.has(key),button:works.get(key).button}}));
    render();
    if(check.checked)save();
  }
  gallery.querySelectorAll('.media-item .project[id^="photo-"]').forEach(button=>{
    const key=button.id.slice(6);
    const card=button.closest('.media-item');
    const save=makeButton();
    const title=button.dataset.title.split(' · ')[0];
    const image=button.querySelector('img');
    works.set(key,{button,title,image,save,category:card.dataset.category});
    const label=card.querySelector('.media-label');
    const row=document.createElement('div');
    row.className='save-row';
    const copy=card.querySelector('.media-copy');
    copy.prepend(row);
    if(label) row.append(label);
    row.append(save);
    save.addEventListener('click',()=>toggle(key));
  });
  inModal.addEventListener('click',()=>toggle(currentKey()));
  new MutationObserver(()=>paint(inModal,currentKey())).observe(lightbox.querySelector('.photo-ask'),{attributes:true,attributeFilter:['data-photo-id']});
  function link() {
    const url=new URL(document.querySelector('link[rel=canonical]').href);
    url.hash='pick-'+[...selected].join('~');
    return url.href;
  }
  function render() {
    works.forEach(({save},key)=>paint(save,key));
    paint(inModal,currentKey());
    tray.hidden=!selected.size;
    tray.querySelector('span').textContent='Подборка · '+selected.size;
    document.body.classList.toggle('has-selection',selected.size>0);
    fallback.hidden=true;
    status.textContent='';
    list.replaceChildren();
    const categories=new Set([...selected].map(key=>works.get(key).category));
    categories.delete('details');
    const room=categories.size>1?'multi':[...categories][0];
    const estimate=new URL(gallery.dataset.estimateUrl,location.href);
    if(room) estimate.searchParams.set('room',room);
    estimate.hash=['prices',...selected].join('~');
    modal.querySelector('[data-brief-link]').href=estimate.href;
    gallery.dataset.chosen=[...selected].join('~');
    gallery.dispatchEvent(new Event('selectionchange'));
    for(const key of selected){
      const {title,image,button}=works.get(key);
      const li=document.createElement('li');
      const view=document.createElement('button');
      view.type='button';
      const thumb=image.cloneNode();
      thumb.alt='';
      thumb.sizes='100px';
      thumb.loading='lazy';
      const name=document.createElement('span');
      name.textContent=title;
      view.append(thumb,name);
      view.onclick=()=>{
        modal.close();
        if(button.closest('[hidden]')) gallery.querySelector('[data-filter=all]').click();
        button.focus({preventScroll:true});
        button.scrollIntoView({block:'center',behavior:'instant'});
        button.click();
      };
      const remove=document.createElement('button');
      remove.type='button';
      remove.textContent='×';
      remove.setAttribute('aria-label','Убрать из подборки — '+title);
      remove.onclick=()=>{
        const position=[...list.children].indexOf(li);
        toggle(key);
        if (!selected.size) {
          modal.close();
          const button=works.get(key).save;
          if(button.closest('[hidden]'))gallery.querySelector('[data-filter=all]').click();
          button.focus();
        } else {
          list.children[Math.min(position,list.children.length-1)].lastChild.focus();
        }
      };
      li.append(view,remove);
      list.append(li);
    }
    ask.dataset.brief = 'Здравствуйте, Татьяна! Мне понравились работы из этой подборки. Поможете выбрать вариант для моего интерьера и оценить стоимость?\n'+link();
  }
  function show() {
    if(!selected.size || modal.open) return;
    updateNote();
    modal.showModal();
    list.scrollTop=0;
    modal.scrollTop=0;
  }
  tray.onclick=show;
  modal.querySelector('.shortlist-close').onclick=()=>modal.close();
  modal.addEventListener('click',e=>{
    if(e.target!==modal) return;
    const r=modal.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close();
  });
  modal.querySelector('[data-share-list]').onclick=async()=>{
    const url=link();
    try{
      await navigator.clipboard.writeText(url);
      if(link()===url)status.textContent='Ссылка на подборку скопирована.';
    }catch{
      if(!modal.open||link()!==url)return;
      fallback.value=url;
      fallback.hidden=false;
      fallback.select();
      status.textContent='Выделили ссылку. Скопируйте её через меню устройства.';
    }
  };
  function openSelection(){
    if(!location.hash.startsWith('#pick-'))return;
    const keys=location.hash.slice(6).split('~').filter(key=>works.has(key));
    if(!keys.length)return;
    const saved=readSaved();
    check.checked=!!saved.length && saved.join('~')===keys.join('~');
    selected.clear();
    keys.forEach(key=>selected.add(key));
    render();
    show();
  }
  readSaved().forEach(key=>selected.add(key));
  check.checked=selected.size>0;
  render();
  openSelection();
  window.addEventListener('hashchange',openSelection);
})();
