(() => {
  'use strict';
  const rooms = new Map([
    ['bedroom',[1,'Для спальни','Если утром мешает свет, посмотрите, как шторы закрывают окно сверху и по бокам.']],
    ['living',[2,'Для гостиной','Сравните, сколько места занимают портьеры по бокам окна. От этого зависит, сколько света останется днём.']],
    ['kitchen',[3,'Для кухни','Если подоконник занят, присмотритесь к римской шторе. Проверьте, где проходит край створки при открывании.']],
    ['kids',[4,'Для детской','Если у окна стоит стол, посмотрите на короткие модели. Для дневного сна обратите внимание на плотность ткани.']],
    ['multi',[5]]
  ]);
  const roomQuery=()=>new URL(location.href).searchParams.get('room');
  const gallery=document.querySelector('[data-filter-gallery]');
  if(gallery){
    const filters=gallery.querySelector('.media-filters');
    const note=document.createElement('div');
    note.className='room-note';
    note.innerHTML='<p></p><a class="text-link">Запросить расчёт ↗</a>';
    filters.after(note);
    function refresh(){
      const key=filters.querySelector('[aria-pressed=true]')?.dataset.filter;
      const room=rooms.get(key);
      note.hidden=!room;
      if(!room) return;
      note.firstChild.textContent=room[2];
      const url=new URL(gallery.dataset.estimateUrl,location.href);
      url.searchParams.set('room',key);
      url.hash='prices'+(gallery.dataset.chosen?'~'+gallery.dataset.chosen:'');
      note.lastChild.href=url.href;
      note.lastChild.setAttribute('aria-label','Запросить расчёт '+room[1].toLowerCase());
    }
    const buttons=[...filters.querySelectorAll('button[data-filter]')];
    let restoring=false;
    buttons.forEach(button=>button.addEventListener('click',()=>{
      refresh();
      if(restoring)return;
      const u=new URL(location.href);
      if(button.dataset.filter==='all')u.searchParams.delete('room');
      else u.searchParams.set('room',button.dataset.filter);
      u.hash='projects';
      history.replaceState(history.state,'',u);
    }));
    function restore(){
      const photo=document.getElementById(location.hash.slice(1))?.closest('.media-item');
      const room=photo?.dataset.category || roomQuery();
      restoring=true;
      (buttons.find(b=>b.dataset.filter===room)||buttons[0]).click();
      restoring=false;
    }
    gallery.addEventListener('selectionchange',refresh);
    window.addEventListener('popstate',restore);
    restore();
  }
  const catalog=document.getElementById('room-catalog');
  if(catalog){
    const {items,portfolio}=JSON.parse(catalog.textContent);
    const canonical=document.querySelector('link[rel=canonical]').href;
    const panel=document.querySelector('.estimate-panel');
    const action=panel.querySelector('[data-estimate]');
    const room=panel.querySelector('[data-choice=room]');
    const picked=document.createElement('div');
    picked.className='estimate-picked';
    panel.prepend(picked);
    function attach(){
      picked.hidden=true;
      delete action.dataset.shortlist;
      const ids=[...new Set(location.hash.slice(1).split('~').slice(1).filter(id=>Object.hasOwn(items,id)))];
      if(ids.length){
        const share=new URL(portfolio,canonical);
        share.hash='pick-'+ids.join('~');
        action.dataset.shortlist=share.href;
        picked.hidden=false;
        const open=document.createElement('a');
        open.href=portfolio+share.hash;
        open.textContent='Моя подборка · '+ids.length+' ↗';
        const clear=document.createElement('button');
        clear.type='button';
        clear.textContent='Убрать из расчёта';
        clear.onclick=()=>{
          history.replaceState(history.state,'',location.pathname+location.search+'#prices');
          attach();
          room.focus({preventScroll:true});
        };
        const row=document.createElement('div');
        ids.forEach(id=>{
          const img=new Image(58,70);
          [img.src,img.alt]=items[id];
          row.append(img);
        });
        picked.replaceChildren(open,clear,row);
      }
      room.dispatchEvent(new Event('change',{bubbles:true}));
    }
    const requested=rooms.get(roomQuery());
    if(requested && !room.selectedIndex)room.selectedIndex=requested[0];
    if(location.hash.startsWith('#prices~')){
      attach();
      const section=document.getElementById('prices');
      section?.scrollIntoView({behavior:'instant'});
      window.addEventListener('load',()=>{
        if(location.hash.startsWith('#prices~') && scrollY<20)section?.scrollIntoView({behavior:'instant'});
      },{once:true});
    } else attach();
  }
  const dialog=document.querySelector('#gallery-dialog');
  const photo=dialog?.querySelector('img');
  const arrows=dialog?.querySelectorAll('.media-gallery-controls button');
  if(photo && arrows.length===2){
    let start;
    photo.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null;},{passive:true});
    photo.addEventListener('touchcancel',()=>{start=null;},{passive:true});
    photo.addEventListener('touchend',e=>{
      const from=start;
      start=null;
      if(!from || e.touches.length || window.visualViewport?.scale>1.01)return;
      const dx=e.changedTouches[0].clientX-from.clientX;
      const dy=e.changedTouches[0].clientY-from.clientY;
      const threshold=Math.max(34,Math.min(55,photo.clientWidth*.13));
      if(Math.abs(dx)>threshold && Math.abs(dx)>1.65*Math.abs(dy))arrows[dx<0?1:0].click();
    },{passive:true});
  }
})();


(()=>{
 const zone=document.querySelector('[data-filter-gallery]'),fold=zone?.querySelector('.task-filter');
 if(fold){
  fold.hidden=false;
  const tasks=[...fold.querySelectorAll('button')],all=zone.querySelector('[data-filter=all]'),items=[...zone.querySelectorAll('.media-item')];
  const reset=()=>{for(const t of tasks)t.setAttribute('aria-pressed','false');fold.querySelector('summary').textContent='Выбрать по задаче'};
  zone.querySelectorAll('[data-filter]').forEach(b=>b.addEventListener('click',reset));
  tasks.forEach(t=>t.addEventListener('click',()=>{
   const active=t.getAttribute('aria-pressed')==='true';
   all.click();if(active)return;
   all.setAttribute('aria-pressed','false');
   const keys=t.dataset.list.split(' ');
   for(const item of items)item.hidden=!keys.includes(item.querySelector('button.project').id.slice(6));
   t.setAttribute('aria-pressed','true');
   fold.querySelector('summary').textContent=t.textContent;
   zone.querySelector('.media-count').textContent='Показано фотографий: '+items.filter(i=>!i.hidden).length;
   fold.open=false;fold.querySelector('summary').focus({preventScroll:true});
  }));
 }
 const bar=document.querySelector('.media-gallery-position');
 if(bar){bar.setAttribute('aria-live','polite');bar.setAttribute('aria-atomic','true')}
})();

