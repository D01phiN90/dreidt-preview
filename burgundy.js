/* Show two real frames side by side. The camera moved between takes. */
(()=>{
 const box=document.querySelector('.frame-demo'),video=box?.querySelector('video');
 if(!video)return;
 const compare=document.createElement('button');
 compare.type='button';compare.className='pair-open';
 compare.textContent='Сравнить два кадра рядом';
 compare.dataset.analyticsEvent='before_after_open';
 const output=document.createElement('div');output.className='pair-result';
 output.id='pair-result';output.hidden=true;output.setAttribute('role','status');
 compare.setAttribute('aria-controls',output.id);compare.setAttribute('aria-expanded','false');
 box.append(compare,output);
 let ready=false;
 compare.onclick=async()=>{
   output.hidden=!output.hidden;
   compare.setAttribute('aria-expanded',String(!output.hidden));
   compare.textContent=output.hidden?'Сравнить два кадра рядом':'Скрыть сравнение';
   if(output.hidden||ready)return;
   video.pause();
   compare.disabled=true;output.textContent='Загружаем два кадра…';
   const clip=document.createElement('video');clip.muted=true;clip.playsInline=true;
   const ctrl=new AbortController();let src;
   const wait=event=>new Promise((resolve,reject)=>{
     clip.addEventListener(event,resolve,{once:true,signal:ctrl.signal});
     clip.addEventListener('error',reject,{once:true,signal:ctrl.signal});
     ctrl.signal.addEventListener('abort',reject,{once:true});
   });
   const timer=setTimeout(()=>ctrl.abort(),22000);
   try{
     const sources=[...video.querySelectorAll('source')];
     const compact=sources.find(e=>e.media&&e.media.includes('600px'));
     const url=compact?.src||video.currentSrc||sources.find(e=>!e.media||matchMedia(e.media).matches)?.src;
     if(!url)throw Error();
     const res=await fetch(url,{mode:'same-origin',signal:ctrl.signal});
     if(!res.ok)throw Error();
     src=URL.createObjectURL(await res.blob());
     const load=wait('loadeddata');clip.preload='auto';clip.src=src;await load;
     const row=document.createElement('div');row.className='pair-grid';
     for(const [t,name] of [[2,'До навески'],[15,'С портьерами']]){
       const seek=wait('seeked');clip.currentTime=t;await seek;
       const item=document.createElement('figure'),canvas=document.createElement('canvas'),cap=document.createElement('figcaption');
       canvas.width=Math.min(640,clip.videoWidth);canvas.height=Math.round(canvas.width*clip.videoHeight/clip.videoWidth);
       canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Окно спальни. '+name);
       canvas.getContext('2d').drawImage(clip,0,0,canvas.width,canvas.height);
       cap.textContent=name;item.append(canvas,cap);row.append(item);
     }
     output.replaceChildren(row);ready=true;
   }catch{output.textContent='Не удалось загрузить кадры. Посмотрите видео выше.'}
   finally{clearTimeout(timer);ctrl.abort();clip.removeAttribute('src');clip.load();if(src)URL.revokeObjectURL(src);compare.disabled=false}
 };
})();

(()=>{
 const group=document.querySelector('.view-switch'),grid=document.querySelector('.portfolio-spread');
 if(!group||!grid)return;
 const media=matchMedia('(max-width:760px)');
 const controls=[...group.querySelectorAll('button')];
 const setView=active=>{
   grid.classList.toggle('quick-look',active);
   controls.forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.view==='grid')===active)));
   for(const img of grid.querySelectorAll('.project img')){
     if(!img.dataset.originalSizes)img.dataset.originalSizes=img.sizes;
     img.sizes=active?'calc(50vw - 26px)':img.dataset.originalSizes;
   }
 };
 const update=()=>{group.hidden=!media.matches;if(!media.matches)setView(false)};
 controls.forEach(btn=>btn.onclick=()=>setView(btn.dataset.view==='grid'));
 media.addEventListener('change',update);update();
})();
(()=>{
 const previews=document.querySelectorAll('img[data-studio-srcset]');
 if(!previews.length)return;
 const upgrade=img=>{img.srcset=img.dataset.studioSrcset;delete img.dataset.studioSrcset};
 if(!('IntersectionObserver' in window)){previews.forEach(upgrade);return}
 const near=new IntersectionObserver(entries=>{
   for(const entry of entries)if(entry.isIntersecting){
     upgrade(entry.target);near.unobserve(entry.target);
   }
 },{rootMargin:'320px 260px'});
 previews.forEach(img=>near.observe(img));
})();

document.addEventListener('DOMContentLoaded',()=>{
 const box=document.querySelector('#gallery-dialog'),grid=document.querySelector('.portfolio-spread');
 if(!box||!grid)return;
 const img=box.querySelector('img'),bar=box.querySelector('.media-gallery-controls');
 if(!bar)return;
 const view=document.createElement('div'),toggle=document.createElement('button');
 view.className='zoom-pane';
 img.before(view);view.append(img);
 toggle.className='zoom-control';toggle.type='button';
 bar.after(toggle);bar.append(toggle);
 function zoom(on,x=.5,y=.5){
   view.classList.toggle('enlarged',on);view.tabIndex=on?0:-1;
   toggle.textContent=on?'Уменьшить':'Увеличить';
   toggle.setAttribute('aria-pressed',String(on));
   view.scrollLeft=on?view.scrollWidth*x-view.clientWidth/2:0;
   view.scrollTop=on?view.scrollHeight*y-view.clientHeight/2:0;
 }
 toggle.onclick=()=>zoom(!view.matches('.enlarged'));
 img.addEventListener('click',e=>{
   const r=img.getBoundingClientRect();
   const scale=Math.min(r.width/img.naturalWidth,r.height/img.naturalHeight);
   if(scale>0)zoom(!view.matches('.enlarged'),.5+(e.clientX-r.left-r.width/2)/(img.naturalWidth*scale),.5+(e.clientY-r.top-r.height/2)/(img.naturalHeight*scale));
 });
 view.addEventListener('touchstart',e=>{if(view.matches('.enlarged'))e.stopPropagation()},{capture:true,passive:true});
 view.addEventListener('keydown',e=>{if(view.matches('.enlarged')&&e.key.startsWith('Arrow'))e.stopPropagation()});
 new MutationObserver(()=>zoom(false)).observe(img,{attributeFilter:['src']});
 box.addEventListener('close',()=>zoom(false));
 zoom(false);
});
(()=>{
 const contact=document.querySelector('#contact-dialog');
 if(!contact)return;
 const photo=document.createElement('details');
 photo.className='shoot-help';
 photo.innerHTML='<summary>Как сфотографировать окно</summary><div><svg aria-hidden="true" viewBox="0 0 220 124" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="4" y="6" width="125" height="111" rx="3"/><path d="M4 19h125M4 105h125M31 33h72v48H31zM66 33v48M25 81h84M42 86h50v12H42zM49 89v6m8-6v6m8-6v6m8-6v6m8-6v6M21 25h92"/><circle cx="102" cy="27" r="13"/><path d="M114 22l58 6m-65 11 57 47" stroke-dasharray="3 4"/><circle cx="180" cy="58" r="32"/><path d="M155 39h49M159 51h36v6h-36zM171 40v10m9-10v10M190 57v23m-6-23v24M173 69h-5v12"/></svg><ol><li>Отойдите так, чтобы в кадр вошли потолок, пол и обе стороны окна.</li><li>Снимите карниз или нишу сбоку. Покажите ручку, радиатор и мебель рядом.</li></ol></div><p>Проверьте, что в кадре нет людей и документов. Приложите снимки в чате самостоятельно.</p>';
 contact.querySelector('.dialog-note')?.before(photo);
 contact.addEventListener('close',()=>photo.open=false);
 const hours=document.querySelector('.contact-hours');
 const note=contact.querySelector('.dialog-note');
 const mobile=document.querySelector('.mobile-contact a[href^="tel"]');
 if(!hours&&!mobile)return;
 const initial=hours?.textContent,normal=note?.textContent;
 const dateFormat=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Moscow',weekday:'short',hour:'2-digit',hourCycle:'h23'});
 const write=document.createElement('a');
 write.href='#contact';write.className='after-hours';write.textContent='Написать ↗';write.hidden=true;
 write.dataset.analyticsEvent='after_hours_chat';
 const original=mobile?.nextElementSibling;
 if(mobile&&original?.getAttribute('href')!=='#contact')mobile.after(write);
 function refresh(){
   const data=Object.fromEntries(dateFormat.formatToParts(new Date()).map(x=>[x.type,x.value]));
   const off=data.weekday==='Sun'||Number(data.hour)<10||Number(data.hour)>=19;
   if(hours)hours.textContent=off?'Сейчас вне часов работы. Оставьте сообщение в чате. '+initial:initial+' · по Москве';
   if(note)note.textContent=off?'Мастерская сейчас закрыта. Напишите в чат, чтобы Татьяна ответила в рабочее время. Пн–Сб 10:00–19:00 по Москве.':normal;
   if(write.isConnected){write.hidden=!off;mobile.hidden=off}
 }
 refresh();setInterval(refresh,60000);
 window.addEventListener('pageshow',refresh);
})();
(()=>{
 const filter=document.querySelector('.read-filter');if(!filter)return;
 const cards=[...document.querySelectorAll('.journal-card[data-group]')];
 const buttons=[...filter.querySelectorAll('button')];
 function select(button){
   for(const btn of buttons)btn.setAttribute('aria-pressed',String(btn===button));
   const group=button.dataset.topic;
   for(const card of cards)card.hidden=!!group&&card.dataset.group!==group;
   filter.querySelector('span').textContent='Статей — '+cards.filter(c=>!c.hidden).length;
 }
 filter.hidden=false;buttons.forEach(btn=>btn.onclick=()=>select(btn));select(buttons[0]);
})();
(()=>{
 const box=document.querySelector('#contact-dialog');
 const message=box?.querySelector('[data-contact-message]');
 if(!message||!box.querySelector('.thread-code'))return;
 new MutationObserver(()=>{
   if(!box.open||!message.value.trim()||message.value.includes('АТЕЛЬЕ10'))return;
   message.value=message.value.trimEnd()+'\nЕсли это мой первый заказ, прошу учесть промокод АТЕЛЬЕ10 на скидку 10% на пошив штор.';
 }).observe(box,{attributeFilter:['open']});
})();

(()=>{
 for(const b of document.querySelectorAll('.silk-copy')){
 b.hidden=false;b.onclick=async()=>{try{await navigator.clipboard.writeText('АТЕЛЬЕ10');b.textContent='Код скопирован'}catch{const field=document.createElement('input');field.value='АТЕЛЬЕ10';field.readOnly=true;field.setAttribute('aria-label','Выделенный промокод');b.replaceWith(field);field.select()}}}
 const help=document.querySelector('.silk-help');
 if(help){
 const seen=new Set(),box=document.querySelector('#gallery-dialog');
 box?.addEventListener('close',()=>{if(seen.size>=3){help.hidden=false;document.querySelector('.media-item:not([hidden])')?.closest('.media-section')?.before(help)}});
 document.querySelectorAll('.media-item .project').forEach(btn=>btn.addEventListener('click',()=>seen.add(btn.id)));
 }
 const ask=document.querySelector('#silk-ask');if(!ask)return;
 const tones=['Бежевые','Белые','Серые','Цветные'],styles=['Минимализм','Мягкая классика','Акцент на цвете'];
 const works=[['kitchen-wave','Бархат и тюль','Проверьте ритм складок на крупном образце бархата.'],['peach-curtains','Пудровые портьеры','Сравните этот оттенок с обивкой при вечернем освещении.'],['kids-grey','Спокойный серый','Примерьте серый без рисунка рядом с самым ярким предметом.'],['master-bedroom','Оливковый текстиль','Повторите в текстиле один из оттенков мебели.'],['living-niche','Портьеры в нише','Простая однотонная ткань подчеркнёт вертикаль окна.'],['hand-pleats','Ручная складка','Посмотрите, как меняется глубина цвета в складке.']];
 let tone=0,style=0;
 const options=[
 ['Комната',['Спальня','Гостиная','Детская','Кухня']],
 ['Что важно?',['Затемнить комнату','Скрыть от взглядов','Оставить больше света','Освободить подоконник']],
 ['Карниз',['Уже есть','Нужен новый','Пока не знаю']]
 ];
 const choices=options.map(([caption,values])=>{
   const field=document.createElement('label'),select=document.createElement('select');
   field.className='silk-select';field.textContent=caption;
   select.add(new Option('Можно пропустить',''));
   for(const value of values)select.add(new Option(value,value));
   select.onchange=refresh;field.append(select);
   document.querySelector('#silk-name').parentNode.before(field);return select;
 });
 const note=document.createElement('p');document.querySelector('#silk-tip').after(note);

 function refresh(){
 const [pic,name,tip]=works[[[4,0,3],[2,5,1],[4,1,3],[2,5,0]][tone][style]];
 const root=document.querySelector('#silk-img');
 root.src='maps-'+pic+'-960.webp';root.alt=name;
 document.querySelector('#silk-name').textContent=name;
 document.querySelector('#silk-tip').textContent=['Сравните тёплый и нейтральный подтон со стеной.','Разложите рядом два оттенка белого тюля.','Проверьте, как ткань смотрится на сером фоне в тени.','Возьмите с собой образец краски или обоев.'][tone]+' '+tip;
 const link=document.querySelector('#silk-work');link.hash='photo-maps-'+pic;
 ask.dataset.brief='Здравствуйте, Татьяна! У меня '+tones[tone].toLowerCase()+' стены. Мне нравится вариант «'+styles[style]+'». Можно подобрать ткань по фото моей комнаты? Пример — '+link.href;
 const [room,goal,rail]=choices.map(el=>el.selectedIndex);
 note.textContent=[
 ['','Для спальни проверьте, где утром остаются полоски света.','В гостиной посмотрите, даёт ли окно блики на экране.','В детской оставьте доступ к ручке окна и обсудите безопасное управление без свисающих шнуров.','На кухне проверьте, не задевает ли створка ткань.'][room],
 ['','Проверьте образец на просвет и обсудите перекрытие по бокам окна.','Вечером при включённом свете одного тюля может быть мало. Обсудите второй слой.','Сравните прозрачность тюля у окна, сложив ткань в несколько складок.','Рассмотрите римскую штору и проверьте высоту собранного полотна.'][goal],
 ['','Пришлите крупный план креплений карниза.','Покажите на фото участок от окна до потолка.','Для начала хватит общего вида окна.'][rail]
 ].filter(Boolean).join(' ');
 if(room||goal||rail)ask.dataset.brief=ask.dataset.brief.replace('Пример — ',choices.map((el,i)=>el.value?options[i][0].replace('?','')+': '+el.value.toLowerCase()+'. ':'').join('')+'Можно отдельно оценить ткань, пошив и дополнительные работы? Пример — ');

 }
 for(const [name,labels] of [['tones',tones],['styles',styles]]){
 const group=document.querySelector('.silk-'+name);
 labels.forEach((label,i)=>{const b=document.createElement('button');b.textContent=label;b.type='button';b.setAttribute('aria-pressed',String(!i));
 if(name==='tones')b.style.setProperty('--sw',['#d8c0a3','#fff','#acaba8','#829786'][i]);
 b.onclick=()=>{for(const other of group.children)other.setAttribute('aria-pressed',String(other===b));if(name==='tones')tone=i;else style=i;refresh()};group.append(b)})
 }
 refresh();
})();
(()=>{
 const menu=document.querySelector('.menu-toggle'),nav=document.querySelector('#navigation');
 if(!menu||!nav)return;
 const close=()=>{if(menu.getAttribute('aria-expanded')==='true')menu.click()};
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open'))menu.focus()},true);
 document.addEventListener('click',e=>{if(!nav.contains(e.target)&&!menu.contains(e.target))close()});
 document.addEventListener('focusin',e=>{if(!nav.contains(e.target)&&!menu.contains(e.target))close()});
})();
(()=>{
 const sheet=document.getElementById('measure-sheet');if(!sheet)return;
 const save=document.querySelector('#sheet-save'),printBtn=document.querySelector('#sheet-print');
 save.hidden=printBtn.hidden=false;
 printBtn.onclick=()=>window.print();
 save.onclick=()=>{
 const link=document.createElement('a');
 const body=[...sheet.querySelectorAll('h2,p,li')].map(el=>(el.matches('li')?'☐ ':'')+el.textContent).join('\r\n\r\n');
 link.download='Драйдт — перед замером.txt';link.href=URL.createObjectURL(new Blob(['\ufeffДрайдт. Подготовка к замеру\r\n\r\n',body],{type:'text/plain;charset=utf-8'}));link.click();setTimeout(()=>URL.revokeObjectURL(link.href),3000)
 };
 for(const li of sheet.querySelectorAll('li')){
 const box=document.createElement('input');box.type='checkbox';const label=document.createElement('label');label.append(box,' '+li.textContent);li.replaceChildren(label)
 }
})();