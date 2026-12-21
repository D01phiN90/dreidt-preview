;(function(){
const one=s=>document.querySelector(s),header=one('header.header')
if(!header)return
const name=location.pathname.split('/').pop()||'index.html',gallery=name==='portfolio.html',home=name==='index.html'
const bar=document.createElement('nav')
bar.className='visit-nav';bar.setAttribute('aria-label','Быстрые переходы и палитра')
const ref=document.referrer?new URL(document.referrer):null
const prev=ref?.origin===location.origin && ref.pathname!==location.pathname && !ref.pathname.includes('concept') && ref.pathname.startsWith(location.pathname.slice(0,location.pathname.lastIndexOf('/')+1))
const fromGallery=prev&&ref.pathname.endsWith('/portfolio.html')
bar.innerHTML='<div class="wrap"><a class="visit-prev" href="index.html">↑ Наверх</a><a href="portfolio.html">Работы</a><a href="index.html#prices">Расчёт</a><a href="#contact">Связаться</a><button type="button" class="tone66" aria-label="Молочная палитра" title="Переключить палитру"><i></i><span></span></button></div>'
header.after(bar)
const back=bar.querySelector('a'),tone=bar.querySelector('button')
if(home){back.href='#';back.onclick=e=>{e.preventDefault();scrollTo({top:0,behavior:'instant'})};bar.querySelector('[href="index.html#prices"]').href='#prices'}
else if(prev){back.textContent='← Назад';back.href=ref.href;back.onclick=e=>{if(history.length>1&&!e.ctrlKey&&!e.metaKey&&document.referrer===ref.href&&!location.hash){e.preventDefault();history.back()}}}
else back.textContent='← Главная'
if(gallery){bar.querySelector('[href="portfolio.html"]').href='#projects'}
if(!one('#contact'))bar.querySelector('[href="#contact"]').href='kontakty.html'
function palette(milk){
 document.documentElement.classList.toggle('milk66',milk)
 tone.setAttribute('aria-pressed',String(milk))
 tone.querySelector('span').textContent=milk?'Молочная':'Бордовая'
 tone.title='Палитра: '+tone.textContent+'. Нажмите для смены'
}
const key='dreidt-palette-66'
function restore(){let m=false;try{m=localStorage.getItem(key)==='milk'}catch{}palette(m)}
restore()
tone.onclick=()=>{const m=tone.getAttribute('aria-pressed')!=='true';palette(m);try{localStorage.setItem(key,m?'milk':'wine')}catch{}}
addEventListener('pageshow',restore)
addEventListener('storage',restore)
if(name.startsWith('statya-')){
 const end=one('#contact')
 if(end){const row=document.createElement('nav');row.className='wrap guide-next66';row.setAttribute('aria-label','После статьи');row.innerHTML='<a href="novosti-i-stati.html">← Все статьи</a><a href="portfolio.html">Посмотреть работы ↗</a><a href="#contact">Задать вопрос Татьяне ↗</a>';end.before(row)}
}
if(!gallery)return
const store='dreidt-portfolio-66'
function save(){try{const card=Array.from(document.querySelectorAll('.media-item:not([hidden]) .project[id]')).find(el=>el.getBoundingClientRect().bottom>70);sessionStorage.setItem(store,JSON.stringify([one('[data-filter][aria-pressed="true"]')?.dataset.filter,scrollY,card?.id,card?.getBoundingClientRect().top]))}catch{}}
document.addEventListener('click',e=>{if(e.target.closest('a[href]'))save()},true)
addEventListener('pagehide',save)
if(!location.hash&&(prev||performance.getEntriesByType('navigation')[0]?.type==='back_forward')){
 try{const [filter,y,id,top]=JSON.parse(sessionStorage.getItem(store));if(filter&&filter!=='all')Array.from(document.querySelectorAll('[data-filter]')).find(b=>b.dataset.filter===filter)?.click()
 if(y>0)addEventListener('pageshow',e=>{if(!e.persisted)document.fonts.ready.then(()=>requestAnimationFrame(()=>{const card=document.getElementById(id);scrollTo({top:card?scrollY+card.getBoundingClientRect().top-top:y,behavior:'instant'})}))},{once:true})}catch{}
}
})()
