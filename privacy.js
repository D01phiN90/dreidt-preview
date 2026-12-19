(() => {
  'use strict';
  const dialog = document.getElementById('pd-dialog');
  if (!dialog) return;
  const settings = document.querySelector('.pd-settings');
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
    if(widget)widget.open=false;
  }
  function refresh(){
    const state=read();
    const allowed=state?.value==='yes';
    if (!allowed) stop();
    if(map)map.setAttribute('aria-haspopup',allowed?'false':'dialog');
    dialog.querySelector('[data-pd-current]').textContent=allowed?'Вы разрешили показ карты и отзывов.':
      state?'Вы отказались от подключения Яндекс Карт.':'Вы пока не дали согласие.';
    settings.querySelector('[data-pd-status]').textContent=state?
      (allowed?'Карта и отзывы разрешены.':'Карта и отзывы отключены.')+
      (ephemeral?' Выбор действует только на этой странице.':''):'';
    const inline=document.querySelector('[data-choice-info]');
    if(inline)inline.textContent=settings.querySelector('[data-pd-status]').textContent || 'Выбор пока не сделан.';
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
    if(target==='reviews' && widget && !host.childElementCount){
      widget.open=true;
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
  document.querySelectorAll('[data-pd-open]').forEach(b=>{b.hidden=false;b.onclick=()=>ask(null)});
  document.querySelectorAll('[data-pd]').forEach(b=>b.onclick=()=>decide(b.dataset.pd));
  dialog.querySelector('[data-pd-close]').onclick=()=>{cancel();dialog.close()};
  dialog.addEventListener('cancel',cancel);
  if(map){map.hidden=false;map.addEventListener('click',()=>load('map'));}
  // A browser can expand details on its own (history, find in page).
  // Only an explicit activation may request consent or start a new embed.
  widget?.querySelector('summary')?.addEventListener('click',event=>{
    if(event.defaultPrevented || widget.open || host.childElementCount)return;
    event.preventDefault();
    load('reviews');
  });
  window.addEventListener('storage',e=>{
    if(e.key!==null && e.key!==key)return;
    ephemeral=false;memory=null;refresh();
  });
  window.addEventListener('pageshow',refresh);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
  settings.hidden=false;
  refresh();
})();


/* Optional first-party consent gate. No production adapter, tracker or network calls here.
   The deployment must supply an approved, synchronous start/stop/goal adapter.
   Only the QA harness installs an adapter. No replay of earlier events. */
(()=>{
 'use strict';
 const service=window.DreidtMeasurementAdapter;
 const edit=document.querySelector('[data-stats-open]');
 if(!edit || !service || !['start','stop','goal'].every(k=>typeof service[k]==='function'))return;
 const policy=document.querySelector('.data-notice');
 const key='dreidt:analytics:v1',version='2026-12-19',ttl=90*86400000;
 let active=false,timeout,localOnly=false,session=null,reading=false;
 const notice=document.createElement('section');
 notice.className='stats-note';
 notice.hidden=true;
 notice.setAttribute('aria-labelledby','stats-title');
 notice.innerHTML='<strong id="stats-title">Разрешить аналитику?</strong><p>Я разрешаю ИП Драйдт Татьяне Петровне использовать Яндекс Метрику для анализа посещений и действий на сайте. Яндекс получит сведения о браузере, устройстве и посещениях и может использовать cookie. Выбор можно изменить внизу страницы в течение 90 дней. <a target="_blank" rel="noopener">Подробнее</a></p><div class="pd-actions"><button type="button" data-stats="no">Отказаться</button><button type="button" data-stats="yes">Разрешить</button></div>';
 notice.querySelector('a').href=policy.href+'#device';
 document.body.append(notice);
 const status=document.createElement('span');
 status.setAttribute('role','status');
 edit.after(status);edit.hidden=false;
 function read(){
   let state=session;
   if(!localOnly){try{state=JSON.parse(localStorage.getItem(key))}catch{return null}}
   const now=Date.now();
   return state && state.version===version && ['yes','no'].includes(state.value) &&
    Number.isSafeInteger(state.time) && now>=state.time && now-state.time<ttl?state:null;
 }
 function sync(){
   const state=read(),allow=state?.value==='yes';
   if(!allow && active){active=false;try{service.stop()}catch{}}
   if(allow && !active){
     try{active=service.start()===true}catch{active=false}
   }
   status.textContent=state?(active?'Аналитика разрешена.':'Аналитика отключена.')+(localOnly?' Выбор только на этой странице.':''):'';
   notice.hidden=!!state&&!reading;
   clearTimeout(timeout);
   if(state)timeout=setTimeout(sync,Math.min(86400000,ttl+state.time-Date.now()+1));
 }
 edit.onclick=()=>{reading=true;notice.hidden=false;notice.querySelector('button').focus()};
 notice.onclick=e=>{
   const value=e.target.dataset.stats;
   if(!['yes','no'].includes(value))return;
   const manual=reading;reading=false;
   session={value,version,time:Date.now()};
   try{localStorage.setItem(key,JSON.stringify(session));localOnly=false}
   catch{localOnly=true;try{localStorage.removeItem(key)}catch{}}
   sync();
   if(manual)edit.focus();
 };
 window.addEventListener('storage',e=>{if(e.key===null||e.key===key){localOnly=false;session=null;reading=false;sync()}});
 window.addEventListener('pageshow',sync);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});
 window.DreidtStatistics=Object.freeze({
  goal(name,category,channel){
    if(!active)return;
    if(read()?.value!=='yes'){sync();return}
    if(![name,category,channel].every(s=>typeof s==='string'&&/^[a-z][a-z0-9_-]{0,63}$/.test(s)))return;
    try{service.goal(name,{context_type:category,entry_source:channel})}catch{}
  }
 });
 sync();
})();

