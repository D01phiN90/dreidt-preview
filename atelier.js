(() => {
  const carousel = document.querySelector('.loom-works');
  if (carousel) {
    const slides = [...carousel.querySelectorAll('.loom-slide')];
    const controls = carousel.querySelector('.loom-controls');
    let index = 0;
    const number = n => String(n).padStart(2,'0');
    function move(step) {
      slides[index].hidden = true;
      index = (index + step + slides.length) % slides.length;
      slides[index].hidden = false;
      controls.querySelector('span').textContent = number(index+1)+' / '+number(slides.length);
    }
    controls.hidden = false;
    controls.querySelectorAll('button').forEach((btn, i) => btn.onclick = () => move(i ? 1 : -1));
    let swipe;
    carousel.addEventListener('touchstart', e => { swipe = e.touches[0]; }, {passive:true});
    carousel.addEventListener('touchend', e => {
      if (!swipe || e.target.closest('button')) return;
      const x = e.changedTouches[0].clientX - swipe.clientX;
      if (Math.abs(x)>55 && Math.abs(x)>2*Math.abs(e.changedTouches[0].clientY-swipe.clientY)) move(x<0 ? 1 : -1);
      swipe = null;
    }, {passive:true});
  }
  const estimate = document.querySelector('.estimate-panel');
  if (estimate) {
    const [room,light,rail] = ['room','light','rail'].map(key=>estimate.querySelector('[data-choice="'+key+'"]'));
    const model=estimate.querySelector('[data-model]');
    const hints = ['Можно начать с общего фото окна, даже если точных размеров пока нет.',
      'Для спальни важно, откуда утром попадает свет. Покажите на фото и верх окна, и края по бокам.',
      'Чтобы подобрать цвет штор, важно видеть и окно, и мебель рядом. Постарайтесь уместить их в один кадр.',
      'Покажите, как открывается створка и занят ли подоконник. Это поможет подобрать модель для кухни.',
      'Покажите расположение кровати и рабочего стола относительно окна.',
      'Можно начать с одной комнаты. Для остальных попросите отдельный расчёт.',
      'Чтобы сравнить комнаты, пришлите по одному фото каждого окна и укажите, где они сделаны.',
      'Если в доме несколько этажей, подпишите этаж и комнату для каждого фото.',
      'Снимите окно целиком, от потолка до пола.'];
    const action = estimate.querySelector('[data-estimate]');
    const sizes = [...estimate.querySelectorAll('[data-dimension]')];
    const windows = estimate.querySelector('[data-window-count]');
    const fabric = estimate.querySelector('[data-material]');
    const finish = estimate.querySelector('[data-finish]');
    const origin = estimate.querySelector('[data-height-origin]');
    const warning = estimate.querySelector('[data-measure-warning]');
    const rows=estimate.querySelector('[data-rows]'),add=estimate.querySelector('[data-add-row]');
    const firstRoom=estimate.querySelector('[data-first-room]');
    const jobs=estimate.querySelectorAll('[data-job]');
    const plan=new URL(location.href).searchParams.get('plan');
    const plans=new Map([['bedroom',1],['living',2],['kitchen',3],['kids',4],['apartment',6],['house',7]]);
    if(plans.has(plan)&&room.selectedIndex===0)room.selectedIndex=plans.get(plan);
    if(plan==='blackout'&&!light.selectedIndex)light.selectedIndex=1;
    if(plan==='panorama')estimate.querySelector('.window-size').open=true;
    const get=sel=>estimate.querySelector(sel)?.value.trim().replace(/\s+/g,' ');
    function syncRows(){
      const count=windows.selectedIndex;
      const many=count>1||(!count&&[5,6,7].includes(room.selectedIndex));
      firstRoom.hidden=!many;
      add.parentElement.hidden=!many;
      let n=1;
      for(const row of rows.children){
        row.hidden=!!count&&count<5&&n>=count;
        row.querySelector('legend').textContent='Окно '+(++n);
      }
      add.hidden=count>0&&count<5&&n>=count;
      for(const job of jobs)job.setAttribute('aria-pressed',String(+job.dataset.job===([6,7].includes(room.selectedIndex)?room.selectedIndex:0)));
      return many;
    }
    for(const job of jobs)job.addEventListener('click',()=>{
      room.selectedIndex=+job.dataset.job;
      if(+job.dataset.job&&windows.selectedIndex===1)windows.selectedIndex=0;
      room.dispatchEvent(new Event('change',{bubbles:true}));
    });
    add.addEventListener('click',()=>{
      const row=document.createElement('fieldset');
      row.innerHTML='<legend></legend><label>Комната<input autocomplete="off" maxlength="44" placeholder="Например, кухня"></label><label>Какие размеры известны?<select><option>Карниз и высота стены</option><option>Карниз и высота от него до пола</option><option>Проём для римской шторы</option></select></label><div class="measure-pair"><label>Длина карниза, см<input type="text" inputmode="decimal" maxlength="6" autocomplete="off" aria-describedby="measure-warning"></label><label>Высота стены, см<input type="text" inputmode="decimal" maxlength="6" autocomplete="off" aria-describedby="measure-warning"></label></div><button type="button">Убрать окно из списка</button>';
      const kind=row.querySelector('select'),[label,w,h]=row.querySelectorAll('input');
      let old=0;const cache=['','','',''];
      kind.addEventListener('change',()=>{
        cache[old===2?3:0]=w.value;cache[old===2?4:old+1]=h.value;
        old=kind.selectedIndex;
        w.value=cache[old===2?3:0]||'';h.value=cache[old===2?4:old+1]||'';
        w.parentElement.firstChild.nodeValue=old===2?'Ширина проёма, см':'Длина карниза, см';
        h.parentElement.firstChild.nodeValue=['Высота стены, см','От карниза до пола, см','Высота проёма, см'][old];
      });
      row.querySelector('button').onclick=()=>{row.remove();update();add.focus()};
      rows.append(row); update();label.focus();
    });
    function update(mode) {
      const roman=model?.value==='roman';
      const many=syncRows();
      const multiple=estimate.querySelector('.several-windows');
      if(multiple) multiple.hidden=!(windows?.selectedIndex>1 || (windows?.selectedIndex===0 && ['Вся квартира','Несколько комнат','Загородный дом'].includes(room.value)));
      estimate.querySelector('.estimate-tip').textContent = roman?'Для римской шторы пригодятся два снимка окна — с закрытой и приоткрытой створкой.':hints[room.selectedIndex];
      const measurements = [];
      let invalid = false;
      sizes.forEach((field, i) => {
        const val = field.value.trim().replace(',', '.');
        const valid = !val || (/^\d{1,4}(\.\d)?$/.test(val) && Number(val) > 0);
        field.setAttribute('aria-invalid', String(!valid));
        if (!valid) invalid = true;
        const measure=roman?['ширина проёма ','высота проёма ']:['длина карниза ',origin?.value==='wall'?'высота стены ':'от карниза до пола '];
        if (val && valid) measurements.push(measure[i] + String(Number(val)).replace('.', ',') + ' см');
      });
      const extra=[];
      if(many)for(const row of rows.children){
        if(row.hidden)continue;
        const [label,w,h]=row.querySelectorAll('input'),bits=[];
        for(const field of [w,h]){
          const v=field.value.trim().replace(',','.');
          const valid=!v||(/^\d{1,4}(\.\d)?$/.test(v)&&Number(v)>0);
          field.setAttribute('aria-invalid',String(!valid));
          if(!valid)invalid=true;
          if(v&&valid)bits.push(field.parentElement.firstChild.nodeValue.split(',')[0].toLowerCase()+' '+v.replace('.',',')+' см');
        }
        if(label.value.trim()||bits.length)extra.push([row.querySelector('legend').textContent,label.value.trim(),row.querySelector('select').selectedIndex===2?'римская штора':'',...bits].filter(Boolean).join(', ')+'.');
      }
      if (warning) warning.textContent = invalid ? 'Проверьте размеры. Введите число в сантиметрах, например 250,5, или очистите поле.' : '';
      action.setAttribute('aria-disabled', String(invalid));
      const context=[
        windows?.value ? (windows.selectedIndex===5?'Нужно оформить пять или больше окон.':'Нужно оформить '+windows.value.toLowerCase()+'.') : '',
        room.selectedIndex ? 'Помещение — '+room.value.toLowerCase()+'.' : '',
        plan==='panorama'?'У меня панорамные окна.':'',
        get('[data-city]')?'Город или район — '+get('[data-city]')+'.':'',
        get('[data-ready]')?'Желаемый срок — '+get('[data-ready]')+'.':'',
        many?'Можно рассчитать стоимость отдельно по комнатам?':'',
        fabric?.value ? (fabric.selectedIndex===5?'Есть пример ткани на фото.':'Интересует ткань — '+fabric.value.toLowerCase()+'.') : '',
        mode==='compare'?'Сравните, пожалуйста, стоимость пошива «Стандарт» и «Премиум» для одной ткани. Чем отличается обработка и что входит в каждый вариант?':
        finish?.value ? (finish.selectedIndex===3?'Сравните, пожалуйста, пошив «Стандарт» и «Премиум» для одной ткани.':'Пошив — «'+finish.value+'».') : '',
        light.selectedIndex ? 'Хочу '+light.value.toLowerCase()+'.' : '',
        roman?'':['', 'Хочу оставить свой карниз.', 'Включите, пожалуйста, новый карниз в расчёт.'][rail.selectedIndex],
      ].filter(Boolean).join('\n');
      action.dataset.options=context;
      action.dataset.brief = [
        roman?'Здравствуйте, Татьяна! Сколько примерно стоит римская штора с механизмом?':'Здравствуйте, Татьяна! Подскажите, пожалуйста, примерную стоимость пошива штор.',
        context,
        many && (get('[data-first-room] input')||measurements.length) ? ['Окно 1',get('[data-first-room] input'),roman?'римская штора':'',...measurements].filter(Boolean).join(', ')+'.' : measurements.length ? 'Примерные размеры окна — ' + measurements.join(', ') + '.' : '',
        ...extra,
        model?.value==='advice'?'Помогите выбрать модель штор.':!light.selectedIndex&&!fabric?.value&&!action.dataset.suggestion?'Нужен совет по выбору ткани.':'',
        ...[...estimate.querySelectorAll('.scope input:checked:not(:disabled)')].map(field=>'Укажите отдельно — '+field.value.toLowerCase()+'.'),
        action.dataset.suggestion || '',
        action.dataset.shortlist ? 'Мне понравились эти работы — '+action.dataset.shortlist : ''
      ].filter(Boolean).join('\n');
    }
    estimate.querySelectorAll('[hidden]').forEach(el => el.hidden = false);
    estimate.addEventListener('change', update);
    estimate.addEventListener('input', update);
    const compare=estimate.closest('#prices')?.querySelector('.sew-request');
    if(compare&&matchMedia('(max-width:850px)').matches)compare.closest('details').open=false;
    compare?.addEventListener('click',event=>{
      update();
      if(action.getAttribute('aria-disabled')==='true'){
        event.preventDefault();
        const bad=[...estimate.querySelectorAll('input[aria-invalid="true"]')].find(x=>!x.closest('[hidden]'));
        if(bad){bad.closest('details').open=true;bad.focus()}
        return;
      }
      // Compare both finishes for this request only; keep the visitor's original choice.
      update('compare');
      compare.dataset.brief=action.dataset.brief;
      update();
    });
    action.addEventListener('click', event => {
      update();
      const problem = [...estimate.querySelectorAll('input[aria-invalid="true"]')].find(input=>!input.closest('[hidden]'));
      if(problem){
        event.preventDefault();
        problem.closest('details').open = true;
        problem.focus();
      }
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        document.body.classList.toggle('estimate-active',entry.isIntersecting);
      }, {rootMargin:'0px 0px -80px 0px'}).observe(estimate);
    }
    window.addEventListener('pageshow',update);
    action.textContent = 'Подготовить сообщение ↗';
    update();
  }
  const menuButton=document.querySelector('.menu-toggle');
  const menuPanel=document.querySelector('#navigation');
  if(menuButton && menuPanel) {
    document.addEventListener('click', e => {
      if(menuButton.getAttribute('aria-expanded')==='true' && !menuPanel.contains(e.target) && !menuButton.contains(e.target)) menuButton.click();
    });
    menuPanel.addEventListener('keydown', e => {
      if(e.key==='Escape') menuButton.focus();
    });
  }
  const galleryModal=document.getElementById('gallery-dialog');
  if(!galleryModal) return;
  const photos=[...document.querySelectorAll('button.project[id^="photo-"]')];
  if(!photos.length) return;
  const discuss=document.createElement('a');
  discuss.className='button photo-ask';
  discuss.href='#contact';
  discuss.textContent='Узнать стоимость ↗';
  galleryModal.append(discuss);
  function context(button,link) {
    if(!button || !link) return;
    link.dataset.photoId=button.id;
    link.dataset.analyticsEvent='work_request';
    link.dataset.project=button.dataset.title.split(' · ')[0];
  }
  photos.forEach(button => {
    context(button,button.closest('.media-item')?.querySelector('a[data-project]'));
    button.addEventListener('click', () => context(button,discuss));
  });
  const image=galleryModal.querySelector('img');
  function sync() {
    const src=image?.getAttribute('src');
    if(src) context(photos.find(p=>p.dataset.image===src && !p.closest('[hidden]')),discuss);
  }
  if(image) new MutationObserver(sync).observe(image,{attributes:true,attributeFilter:['src']});
  function openLinkedPhoto() {
    const selected=photos.find(button=>button.id===location.hash.slice(1));
    if(!selected) return;
    if(selected.closest('[hidden]')) selected.closest('[data-filter-gallery]')?.querySelector('[data-filter="all"]')?.click();
    selected.focus({preventScroll:true});
    selected.click();
  }
  openLinkedPhoto();
  window.addEventListener('hashchange',openLinkedPhoto);
})();
