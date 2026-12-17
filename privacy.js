(() => {
  'use strict';
  const banner = document.getElementById('pd-banner');
  const dialog = document.getElementById('pd-dialog');
  if (!banner || !dialog) return;
  const settings = document.querySelector('.pd-settings');
  const dock = document.querySelector('.mobile-contact');
  const root = document.documentElement;
  function layout(){
    root.classList.toggle('pd-visible',!banner.hidden);
    if(banner.hidden)return;
    const height=dock?.offsetHeight||0;
    banner.style.setProperty('--pd-dock',height?height+'px':'env(safe-area-inset-bottom, 0px)');
    const space=Math.ceil(innerHeight-banner.getBoundingClientRect().top);
    root.style.setProperty('--pd-space',space+'px');
  }
  if('ResizeObserver' in window){
    const watcher=new ResizeObserver(layout);
    watcher.observe(banner);
    if(dock)watcher.observe(dock);
  }
  window.addEventListener('resize',layout);
  const map = document.querySelector('.pd-map');
  const panel = map?.closest('.map-panel');
  const widget = document.querySelector('.voices-widget');
  const host = widget?.querySelector('[data-reviews-frame]');
  const key = 'dreidt:maps-consent:v1';
  const duration = 90 * 86400000;
  let memory = null;
  let ephemeral = false;
  let pending = null;
  let timer;
  function read() {
    let choice = memory;
    if (!ephemeral) {
      try { choice = JSON.parse(localStorage.getItem(key)); }
      catch { choice = memory; }
    }
    const now = Date.now();
    return choice && ['yes','no'].includes(choice.value) &&
      Number.isSafeInteger(choice.time) && choice.time<=now && now-choice.time<duration ? choice : null;
  }
  function stop(){
    if (panel) {
      const frame=panel.querySelector('iframe');
      frame.removeAttribute('src');
      frame.hidden=true;
      panel.querySelector('.map-placeholder').hidden=false;
    }
    host?.replaceChildren();
  }
  function refresh(){
    const state=read();
    const allowed=state?.value==='yes';
    if (!allowed) stop();
    banner.hidden=!!state;
    layout();
    dialog.querySelector('[data-pd-current]').textContent=allowed?'Вы разрешили показ карты и отзывов.':
      state?'Вы отказались от подключения Яндекс Карт.':'Вы пока не дали согласие.';
    settings.querySelector('[data-pd-status]').textContent=state?
      (allowed?'Карта и отзывы разрешены.':'Карта и отзывы отключены.')+
      (ephemeral?' Выбор действует только на этой странице.':''):'';
    clearTimeout(timer);
    if(state)timer=setTimeout(refresh,Math.min(86400000,state.time+duration-Date.now()+1));
  }
  function ask(target){
    pending=target;
    if(!dialog.open){dialog.showModal();dialog.scrollTop=0;}
  }
  function load(target){
    if(read()?.value!=='yes'){ask(target);return;}
    if(target==='map' && panel){
      const frame=panel.querySelector('iframe');
      frame.src=frame.dataset.src;
      frame.hidden=false;
      panel.querySelector('.map-placeholder').hidden=true;
    }
    if(target==='reviews' && widget?.open && !host.childElementCount){
      const frame=document.createElement('iframe');
      frame.title='Отзывы о мастерской Драйдт на Яндекс Картах';
      frame.referrerPolicy='no-referrer';
      frame.src='https://yandex.ru/maps-reviews-widget/89110050326?comments';
      host.append(frame);
    }
  }
  function cancel(){
    if(pending==='reviews')widget.open=false;
    pending=null;
  }
  function decide(value){
    const target=pending;
    if(value==='no')cancel();
    pending=null;
    memory={value,time:Date.now()};
    try {
      localStorage.setItem(key,JSON.stringify(memory));
      ephemeral=false;
    } catch {
      ephemeral=true;
      try{localStorage.removeItem(key)}catch{}
    }
    if(dialog.open)dialog.close();
    refresh();
    if(value==='yes' && target)load(target);
  }
  document.querySelectorAll('[data-pd-open]').forEach(b=>b.onclick=()=>ask(null));
  document.querySelectorAll('[data-pd]').forEach(b=>b.onclick=()=>decide(b.dataset.pd));
  dialog.querySelector('[data-pd-close]').onclick=()=>{cancel();dialog.close()};
  dialog.addEventListener('cancel',cancel);
  if(map){map.hidden=false;map.addEventListener('click',()=>load('map'));}
  widget?.addEventListener('toggle',()=>{if(widget.open)load('reviews')});
  window.addEventListener('storage',e=>{
    if(e.key!==null && e.key!==key)return;
    ephemeral=false;memory=null;refresh();
    if(read()?.value!=='yes' && widget)widget.open=false;
  });
  window.addEventListener('pageshow',refresh);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
  settings.hidden=false;
  refresh();
})();
