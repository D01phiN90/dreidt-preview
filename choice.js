(()=>{
 'use strict';
 const one=(sel,at=document)=>at.querySelector(sel);
 const finder=one('.finder'), panel=one('.estimate-panel');
 if(panel){
   const scope=one('.scope',panel);
   const rail=one('[data-choice=rail]',panel);
   const model=one('[data-model]',panel);
   const origin=one('[data-height-origin]',panel);
   const heights=new Map();
   let lastOrigin=origin?.value;
   const sketch=one('.rail-sketch',panel),help=one('.measure-help',panel);
   const inputs=[...panel.querySelectorAll('[data-dimension]')];
   const original=[sketch.innerHTML,help.textContent];
   const originals=inputs.map(i=>[i.parentElement.firstChild.nodeValue,i.placeholder]);
   const romanSketch='<svg viewBox="0 0 170 128" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M25 25h100v86H25zM19 113h112M75 62v49M25 37h100M25 49h100M25 61h100M25 10v9M125 10v9M25 14h100m-95-3-5 3 5 3m90-6 5 3-5 3M134 25h10M134 111h10M139 25v86m-3-81 3-5 3 5m-6 76 3 5 3-5"/></svg><p>Измерьте ширину между откосами и высоту от верха проёма до подоконника. Припуски добавлять не нужно.</p>';
   const values=new Map();
   let last='drape';
   if(model){
     const keys=location.hash.split('~').slice(1);
     if(new URL(location.href).searchParams.get('model')==='roman'||keys.some(key=>['maps-roman','atelier-roman'].includes(key)))model.value='roman';
   }
   scope.hidden=false;
   const mount=scope.querySelectorAll('input')[2];
   function sync(){
     const roman=model?.value==='roman',next=roman?'roman':'drape';
     rail.parentElement.hidden=roman;
     if(origin)origin.parentElement.hidden=roman;
     mount.disabled=!roman && rail.selectedIndex===1;
     if(mount.disabled)mount.checked=false;
     mount.parentElement.hidden=mount.disabled;
     if(next!==last){
       values.set(last,inputs.map(i=>i.value));
       last=next;
       sketch.innerHTML=roman?romanSketch:original[0];
       help.textContent=roman?'Достаточно примерных размеров одного проёма. Можно оставить оба поля пустыми.':original[1];
       inputs.forEach((input,i)=>{
         const [label,example]=roman?[['Ширина проёма, см','Например, 140'],['Высота проёма, см','Например, 155']][i]:originals[i];
         input.parentElement.firstChild.nodeValue=label;
         input.placeholder=example;
         input.value=values.get(next)?.[i]||'';
       });
       mount.value=roman?'Установка механизма':'Монтаж карниза';
       mount.nextSibling.nodeValue=mount.value;
     }
     if(origin&&!roman){
       if(lastOrigin!==origin.value){
         heights.set(lastOrigin,inputs[1].value);
         lastOrigin=origin.value;
         inputs[1].value=heights.get(lastOrigin)||'';
       }
       const wall=origin.value==='wall';
       inputs[1].parentElement.firstChild.nodeValue=wall?'Высота стены, см':'От карниза до пола, см';
       const arrow=one('path:last-child',sketch);
       if(arrow)arrow.setAttribute('d','M20 22v-9m110 9v-9M20 17h110m-105-3-5 3 5 3m100-6 5 3-5 3'+(wall?'M8 5h143M140 116h11M145 5v111m-3-106 3-5 3 5m-6 101 3 5 3-5':'M140 30h11m-5 0v86m-3-81 3-5 3 5m-6 76 3 5 3-5'));
     }
   }
   origin?.addEventListener('change',sync);
   rail.addEventListener('change',sync);
   model?.addEventListener('change',sync);
   window.addEventListener('pageshow',()=>{sync();panel.dispatchEvent(new Event('change'))});
   sync();panel.dispatchEvent(new Event('change'));
   const budget=one('[data-budget]');
   if(budget){
     const originalBrief=budget.dataset.brief;
     budget.addEventListener('click',()=>{
       const request=one('[data-estimate]',panel);
       budget.dataset.brief=originalBrief+(model?.value==='roman'?' Интересует римская штора с механизмом.':'')+
         (request.dataset.options?'\n'+request.dataset.options:'')+
         (request.dataset.suggestion?'\n'+request.dataset.suggestion:'')+(request.dataset.shortlist?'\n'+request.dataset.shortlist:'');
     });
   }
 }
 if(finder && panel){
   finder.hidden=false;
   const {items,portfolio}=JSON.parse(one('#room-catalog').textContent);
   const host=one('.advice',finder);
   const estimate=one('[data-estimate]',panel);
   const fields=[...panel.querySelectorAll('select[data-choice]')];
   const model=one('[data-model]',panel);
   const options=[
    [['Спальня','maps-master-bedroom'],['Гостиная',document.querySelector('script[src*="burgundy.js"]')?'maps-living-niche':'maps-peach-curtains'],['Кухня','maps-kitchen-wave'],['Детская','maps-kids-grey']],
    [['Затемнить комнату','maps-hand-pleats'],['Сохранить свет','maps-dining-tulle'],['Скрыть окно от взглядов','work-grey'],['Связать шторы с интерьером','maps-blue-bedspread']],
    [['Освободить подоконник','maps-roman'],['Оформить окно до пола','yandex-red-sofa'],['Оформить высокие окна','maps-tall-window'],['Пока не знаю','folds']]
   ];
   const titles=['Где нужны шторы?','Что для вас важнее?','Какая задача у окна?'];
   const answers=[];
   const textures=[['Ровные волны','maps-kitchen-wave'],['Ручная складка','maps-hand-pleats'],['Тюль с рисунком','maps-dining-tulle']];
   let style=-1;
   function keep(){
     const tools=el('div','');tools.className='fit-keep';
     const save=el('button','Скопировать ссылку на подбор');
     save.type='button';save.dataset.analyticsEvent='finder_save';
     const live=el('small','Чтобы продолжить позже, сохраните ссылку. В ней только выбранные ответы.');
     live.setAttribute('role','status');
     save.onclick=async()=>{
       const url=new URL(location.href);url.search='';url.hash='choose-'+answers.join('')+(style>=0?'-'+style:'');
       tools.querySelector('input')?.remove();
       try{await navigator.clipboard.writeText(url.href);live.textContent='Ссылка скопирована. Откройте её, чтобы продолжить.'}
       catch{const field=el('input','');field.readOnly=true;field.value=url.href;field.setAttribute('aria-label','Ссылка на подбор');tools.append(field);field.select();live.textContent='Скопируйте выделенную ссылку.'}
     };
     tools.append(save,live);host.append(tools);
   }
   const el=(tag,text)=>{const a=document.createElement(tag);a.textContent=text;return a};
   function picture(key){
     const img=new Image();img.src=items[key][0];img.alt='';return img;
   }
   function render(focus=true){
     const step=answers.length;
     host.replaceChildren();
     const top=el('div','');top.className='step-name';
     const title=el('h3',titles[step]||'Что можно примерить');
     title.tabIndex=-1;
     top.append(title,el('small',step===3?'Ваш выбор':(step+1)+' / 3'));
     host.append(top);
     if(step){
       const recap=answers.map((answer,i)=>options[i][answer][0]).join(' · ');
       const summary=el('p',recap);summary.className='fit-review';host.append(summary);
     }
     if(step<3){
       const grid=el('div','');grid.className='option-grid';
       options[step].forEach(([name,key],i)=>{
         const btn=el('button','');btn.type='button';
         btn.append(picture(key),el('span',name));
         btn.onclick=()=>{
           answers.push(i);
           if(step<2){
             fields[step].selectedIndex=i+1;
             fields[step].dispatchEvent(new Event('change',{bubbles:true}));
           }
           render();
         };
         grid.append(btn);
       });
       host.append(grid);
     }else{
       const [r,g,w]=answers;
       const narrow=w===0 || (w===3 && (r===2||r===3));
       const name=w===2?'Высокие портьеры и тюль':narrow?'Римская штора':g===0?'Портьеры блэкаут':g===1?'Лёгкий тюль и боковые портьеры':g===2?'Два слоя ткани':'Шторы в палитре комнаты';
       const key=w===2?'maps-tall-window':narrow?(r===3?'atelier-roman':r===0?'atelier-bedroom':'maps-roman'):g===0?'maps-hand-pleats':g===1?'work-warm':g===2?'work-grey':['maps-master-bedroom','maps-peach-curtains','maps-kitchen-wave','maps-kids-turquoise'][r];
       const tip=['Проверьте засветку у краёв и над карнизом. Для сна днём обсудите плотное полотно и перекрытие проёма.','Приложите светлый образец к стеклу днём и посмотрите, хватает ли света у стола.','Вечером при включённом свете одного тюля может быть мало. Для приватности предусмотрите плотный слой.','Сравните образцы с крупным предметом рядом с окном при дневном и вечернем освещении.'][g];
       const extra=w===2?'Покажите на фото потолок и место крепления, чтобы оценить вес полотен и доступ для навески.':narrow?'Проверьте, сможет ли створка открыться под собранной шторой.':'Оставьте место для собранных портьер по бокам окна.';
       const result=el('div','');result.className='fit-result';
       const copy=el('div','');
       const link=el('a','Рассмотреть пример ↗');link.href=portfolio+'#photo-'+key;link.className='text-link';
       const apply=el('button','Перейти к расчёту ↓');apply.type='button';apply.className='button';apply.dataset.analyticsEvent='finder_apply';
       function choose(){
         if(model){
           model.value=narrow?'roman':'drape';
           model.dispatchEvent(new Event('change',{bubbles:true}));
         }
         fields[0].selectedIndex=r+1;fields[1].selectedIndex=g+1;
         fields[0].dispatchEvent(new Event('change',{bubbles:true}));
         estimate.dataset.suggestion='Хочу обсудить вариант «'+name+'». Пример из портфолио — '+new URL(link.getAttribute('href'),one('link[rel=canonical]').href).href;
         const hint=el('div','Выбрано — '+name);hint.className='fit-picked';
         const clear=el('button','Убрать');clear.type='button';
         clear.onclick=()=>{delete estimate.dataset.suggestion;hint.remove();panel.dispatchEvent(new Event('change'));fields[0].focus()};
         one('.fit-picked',panel)?.remove();
         hint.append(clear);panel.prepend(hint);
         panel.dispatchEvent(new Event('change'));
       }
       const ask=el('a','Обсудить без размеров ↗');ask.className='fit-ask';ask.href='#contact';ask.dataset.analyticsEvent='finder_ask';
       const swatches=el('div','');swatches.className='fit-swatch';
       const updateStyle=()=>{
         const extra=style<0?'':' Мне нравится вариант «'+textures[style][0]+'». '+new URL(portfolio+'#photo-'+textures[style][1],one('link[rel=canonical]').href).href;
         choose();
         estimate.dataset.suggestion+=extra;
         panel.dispatchEvent(new Event('change'));
         ask.dataset.brief='Здравствуйте, Татьяна! '+options[0][r][0]+'. Моя задача — '+options[1][g][0].toLowerCase()+'. '+estimate.dataset.suggestion+' Можно уточнить стоимость по фотографии окна?';
         Array.from(swatches.children).forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===style)));
       };
       textures.forEach(([label,id],i)=>{
         const btn=el('button','');btn.type='button';btn.append(picture(id),el('span',label));
         btn.onclick=()=>{style=i===style?-1:i;updateStyle()};swatches.append(btn);
       });
       updateStyle();
       apply.onclick=()=>{
         updateStyle();
         panel.scrollIntoView({block:'start'});fields[0].focus({preventScroll:true});
       };
       copy.append(el('strong',name),el('p',tip+' '+extra),link,apply,ask);
       result.append(picture(key),copy);host.append(result,el('p','Какая деталь вам нравится? Можно пропустить.'),swatches);
     }
     if(step){
       const back=el('button','← Назад');back.type='button';back.className='fit-back';
       back.onclick=()=>{answers.pop();style=-1;delete estimate.dataset.suggestion;one('.fit-picked',panel)?.remove();panel.dispatchEvent(new Event('change'));render()};host.append(back);keep();
     }
     if(focus)title.focus();
   }
   [...fields.slice(0,2),model].filter(Boolean).forEach(field=>field.addEventListener('change',()=>{
     delete estimate.dataset.suggestion;one('.fit-picked',panel)?.remove();
   }));
   finder.addEventListener('toggle',()=>{if(finder.open && !host.childElementCount)render(false)});
   function hash(){
     if(location.hash==='#choose')finder.open=true;
     const m=/^#choose-([0-3]{1,3})(?:-([0-2]))?$/.exec(location.hash);
     if(!m)return;
     answers.splice(0,answers.length,...Array.from(m[1],Number));
     style=answers.length===3&&m[2]?Number(m[2]):-1;
     fields.slice(0,2).forEach((f,i)=>{f.selectedIndex=i<answers.length?answers[i]+1:0;f.dispatchEvent(new Event('change',{bubbles:true}))});
     finder.open=true;render(false);requestAnimationFrame(()=>finder.scrollIntoView({block:'start',behavior:'instant'}));
   }
   hash();window.addEventListener('hashchange',hash);
 }
 const list=one('#shortlist ul');
 if(list){
   const compare=document.createElement('button');compare.type='button';compare.className='compare';
   compare.textContent='Сравнить рядом';compare.dataset.analyticsEvent='compare_works';
   const reset=()=>{
     compare.hidden=list.childElementCount<2;
     if(compare.hidden)list.classList.remove('pairs');
     compare.setAttribute('aria-pressed',String(list.classList.contains('pairs')));
     compare.textContent=list.classList.contains('pairs')?'Вернуть список':'Сравнить рядом';
   };
   compare.onclick=()=>{list.classList.toggle('pairs');reset()};
   list.before(compare);reset();
   new MutationObserver(reset).observe(list,{childList:true});
 }
 const copy=one('[data-contact-copy]'),message=one('[data-contact-message]');
 if(copy && navigator.share){
   const share=document.createElement('button');
   share.className='share-text';share.type='button';share.textContent='Поделиться ↗';
   share.onclick=async()=>{
     if(!message.value.trim())return;
     try{await navigator.share({text:message.value})}
     catch(err){if(err.name!=='AbortError')one('[data-contact-status]').textContent='Скопируйте текст и выберите чат.'}
   };
   share.dataset.analyticsEvent='share_open';
   copy.after(share);
 }
})();


(()=>{
 const box=document.querySelector('#gallery-dialog'),photo=box?.querySelector('img');
 if(!photo)return;
 const full=document.createElement('a');
 full.className='full-photo';full.target='_blank';full.rel='noopener';full.textContent='Фото целиком ↗';
 full.setAttribute('aria-label','Открыть фотографию в полном размере в новой вкладке');
 box.append(full);
 function change(){if(photo.getAttribute('src'))full.href=photo.src;else full.removeAttribute('href')}
 new MutationObserver(change).observe(photo,{attributeFilter:['src']});
 change();
})();



(()=>{
  const media=document.querySelectorAll('video[data-large-poster]');
  // Some mobile engines evaluate <source media> against the initial layout viewport.
  function selectMobileMedia(){
    if(!matchMedia('(max-width: 600px)').matches && !navigator.connection?.saveData)return;
    for(const video of media){
      const source=video.querySelector('source[media*="600px"]');
      if(!source || video.readyState || !video.paused || video.src || source.src===video.currentSrc)continue;
      video.src=source.src;
    }
  }
  selectMobileMedia();
  window.addEventListener('pageshow', selectMobileMedia);
  // Use the sharper poster only when its player approaches the screen.
  if ('IntersectionObserver' in window && media.length) {
    const near=new IntersectionObserver(entries=>{
      for(const row of entries){
        if(!row.isIntersecting)continue;
        const video=row.target;
        if(video.paused && !navigator.connection?.saveData)video.poster=video.dataset.largePoster;
        near.unobserve(video);
      }
    },{rootMargin:'350px'});
    media.forEach(v=>near.observe(v));
  }
  const nav=document.querySelector('#navigation'), menu=document.querySelector('.menu-toggle');
  if(nav && menu){
    nav.addEventListener('focusout',e=>{
      if(!e.relatedTarget || nav.contains(e.relatedTarget)||menu.contains(e.relatedTarget))return;
      if(menu.getAttribute('aria-expanded')==='true')menu.click();
    });
    menu.addEventListener('keydown',e=>{
      if(e.key==='ArrowDown'){
        e.preventDefault();
        if(menu.getAttribute('aria-expanded')!=='true')menu.click();
        nav.querySelector('a')?.focus();
      }
    });
  }
  const pos=document.querySelector('.media-gallery-position');
  if(pos)pos.setAttribute('aria-live','polite');
  const dialog=document.querySelector('#gallery-dialog');
  if(dialog){
    dialog.querySelector('p')?.setAttribute('aria-live','polite');
    document.querySelectorAll('.project').forEach(x=>x.setAttribute('aria-haspopup','dialog'));
  }
  document.querySelectorAll('.loom-slide[hidden] img').forEach(img=>img.fetchPriority='low');
})();


(()=>{
  function openSection(){
    const target=document.getElementById(location.hash.slice(1));
    const group=target?.closest('details.reading');
    if(group&&!group.open){group.open=true;target.scrollIntoView();}
  }
  openSection();window.addEventListener('hashchange',openSection);
  for(const row of document.querySelectorAll('#projects .featured-grid,#projects .v-projects,#reviews .voices-list')){
    const items=[...row.children];
    if(items.length<2)continue;
    row.classList.add('work-shelf');
    const bar=document.createElement('div');
    bar.className='shelf-controls';
    const isReview=row.classList.contains('voices-list');
    const label=isReview?'отзыв':'проект';
    bar.innerHTML='<button type="button" aria-label="Предыдущий '+label+'">←</button><span aria-live="polite"></span><button type="button" aria-label="Следующий '+label+'">→</button>';
    row.before(bar);
    let at=0;
    function update(){
      const left=row.getBoundingClientRect().left;
      at=items.reduce((best,e,i)=>Math.abs(e.getBoundingClientRect().left-left)<Math.abs(items[best].getBoundingClientRect().left-left)?i:best,0);
      if(row.scrollLeft>0&&row.scrollWidth-row.scrollLeft-row.clientWidth<3)at=items.length-1;
      const title=(at+1)+' / '+items.length;
      if(bar.children[1].textContent!==title)bar.children[1].textContent=title;
    }
    function step(n){
      const next=items[(at+n+items.length)%items.length];
      row.scrollBy({left:next.getBoundingClientRect().left-row.getBoundingClientRect().left,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    }
    bar.firstChild.onclick=()=>step(-1);bar.lastChild.onclick=()=>step(1);
    row.addEventListener('scroll',update,{passive:true});update();
  }
})();

(()=>{
  const canonical=document.querySelector('link[rel=canonical]')?.href;
  if(!canonical)return;
  function offerShare(host,photo){
    if(!host)return;
    const container=document.createElement('div');
    container.className='send-work';
    const b=document.createElement('button');
    b.type='button';
    b.textContent=navigator.share?(photo?'Поделиться фото ↗':'Поделиться проектом ↗'):(photo?'Скопировать ссылку на фото':'Скопировать ссылку на проект');
    const status=document.createElement('span');
    status.setAttribute('role','status');
    const fallback=document.createElement('input');
    fallback.hidden=true;fallback.readOnly=true;
    fallback.setAttribute('aria-label','Ссылка для копирования');
    container.append(b,status,fallback);
    host.append(container);
    function reset(){status.textContent='';fallback.hidden=true;}
    if(photo)new MutationObserver(reset).observe(photo,{attributeFilter:['src']});
    b.onclick=async()=>{
      reset();
      const url=new URL(canonical);
      if(photo){
        const work=[...document.querySelectorAll('button.project[id]')].find(x=>x.dataset.image===photo.getAttribute('src'));
        if(work)url.hash=work.id;
      }
      if(navigator.share){
        try{await navigator.share({title:document.title,url:url.href});return}
        catch(e){if(e.name==='AbortError')return}
      }
      try{await navigator.clipboard.writeText(url.href);status.textContent='Ссылка скопирована.'}
      catch{fallback.hidden=false;fallback.value=url.href;fallback.select();status.textContent='Скопируйте выделенную ссылку.'}
    };
  }
  offerShare(document.querySelector('.case-hero>div'));
  const box=document.querySelector('#gallery-dialog');
  if(box)offerShare(box,box.querySelector('img'));
})();

(()=>{
  for(const a of document.querySelectorAll('[data-fabric]')){
    const photo=a.closest('article').querySelector('.fabric-view');
    a.dataset.brief+='\n'+new URL(photo.getAttribute('href'),document.querySelector('link[rel=canonical]').href).href;
  }
  for(const video of document.querySelectorAll('#compare video,#clip-tg-58-video-01 video')){
    const controls=document.createElement('div');
    controls.className='frame-switch';
    controls.setAttribute('role','group');controls.setAttribute('aria-label','Сравнить кадры одного окна');
    const status=document.createElement('span');status.setAttribute('role','status');
    let desired=null;
    let localVideo=false;
    const marks=[['До навески',2],['С тюлем',6],['Портьеры закрыты',15]];
    async function seek(){
      if(desired===null||video.readyState<1)return;
      video.pause();
      if(!localVideo && video.seekable.length && !video.seekable.end(0) && video.currentSrc){
        // A server without byte ranges may report a seekable end of zero.
        localVideo=true;
        try{
          const res=await fetch(video.currentSrc,{mode:'same-origin'});
          if(!res.ok)throw Error();
          const bytes=await res.blob();
          if(desired===null){localVideo=false;return;}
          video.src=URL.createObjectURL(bytes);
        }catch{
          localVideo=false;desired=null;
          status.textContent='Не удалось перейти к кадру. Включите видео целиком.';
        }
        return;
      }
      video.currentTime=desired;
    }
    function sync(){
      marks.forEach(([,time],i)=>controls.children[i].setAttribute('aria-pressed',String(video.paused&&Math.abs(video.currentTime-time)<0.16)));
    }
    for(const [name,time] of marks){
      const b=document.createElement('button');b.type='button';b.textContent=name;
      b.onclick=()=>{
        video.pause();desired=time;
        if(video.readyState<1){
          status.textContent='Загружаем видео…';video.preload='auto';
          if(video.networkState!==video.NETWORK_LOADING)video.load();
        }else seek();
      };
      controls.append(b);
    }
    controls.append(status);
    video.addEventListener('loadedmetadata',seek);
    video.addEventListener('seeked',()=>{desired=null;status.textContent='';sync()});
    video.addEventListener('play',()=>{desired=null;status.textContent='';sync()});
    video.addEventListener('error',()=>{status.textContent='Видео недоступно. Откройте исходную публикацию.'});
    sync();
    const group=document.createElement('div');group.className='frame-demo';
    video.before(group);group.append(video,controls);
  }
})();
