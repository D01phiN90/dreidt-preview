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