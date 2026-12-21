(() => {
  const box = document.querySelector('#gallery-dialog');
  const img = box?.querySelector('img');
  if (!img) return;
  const cards = () => [...document.querySelectorAll('button.project[data-image]')].filter(c => !c.closest('[hidden]'));
  const mobile = matchMedia('(max-width: 760px)');
  const preview = card => {
    const thumb = card.querySelector('img');
    const medium = thumb.srcset.split(',').map(x => x.trim().split(/\s+/)).find(x => x[1] === '720w');
    return mobile.matches && medium ? medium[0] : thumb.getAttribute('src');
  };
  const retry = document.createElement('button');
  retry.type = 'button';
  retry.hidden = true;
  retry.textContent = 'Загрузить фото ещё раз';
  img.after(retry);
  let sources = [], current, ahead;
  function show() {
    retry.hidden = true;
    const list = cards();
    const src = img.getAttribute('src');
    current = list.find(c => c.dataset.image === src);
    if (!current) {
      sources = [];
      img.removeAttribute('srcset');
      ahead = null;
      return;
    }
    const thumb = current.querySelector('img');
    const small = thumb.srcset.split(',')[0].trim().split(/\s+/)[0];
    const full = !mobile.matches || box.querySelector('.zoom-pane.enlarged');
    sources = [...new Set([full ? src : preview(current), thumb.getAttribute('src'), src, small].filter(Boolean))];
    // Keep src as the original for sharing, favourites and project enquiries.
    img.srcset = sources[0];
    const next = list[(list.indexOf(current) + 1) % list.length];
    ahead = new Image();
    ahead.fetchPriority = 'low';
    ahead.src = mobile.matches ? preview(next) : next.dataset.image;
  }
  img.addEventListener('error', () => {
    if (!box.open || !current || !img.complete || img.naturalWidth) return;
    sources.shift();
    if (sources.length) img.srcset = sources[0];
    else retry.hidden = false;
  });
  retry.onclick = show;
  new MutationObserver(show).observe(img, {attributeFilter:['src']});
  document.addEventListener('DOMContentLoaded', () => {
    const pane = box.querySelector('.zoom-pane');
    if (pane) new MutationObserver(show).observe(pane, {attributeFilter:['class']});
  });
  mobile.addEventListener('change', show);
})();