(() => {
  'use strict';
  const el = (selector, root = document) => root.querySelector(selector);
  const list = selector => [...document.querySelectorAll(selector)];
  const menuButton = el('.menu'), nav = el('#nav');
  function menu(open) {
    menuButton.setAttribute('aria-expanded', open);
    menuButton.setAttribute('aria-label', open ? 'Tutup menu' : 'Buka menu');
    nav.classList.toggle('open', open);
  }
  menuButton.addEventListener('click', () => {
    const opening = !nav.classList.contains('open');
    menu(opening);
    if (opening) el('a', nav).focus({preventScroll:true});
  });
  document.addEventListener('click', event => {
    if (!menuButton.contains(event.target)) menu(false);
  });
  el('.bar').addEventListener('focusout', event => {
    if (event.relatedTarget && !el('.bar').contains(event.relatedTarget)) menu(false);
  });

  let active,tip,house;
  function closeTip(focus=false) {
    if (!active) return;
    active.setAttribute('aria-expanded','false');
    tip.hidden=true;
    if (focus) active.focus({preventScroll:true});
    active=null;
  }
  function placeTip() {
    if (!active) return;
    const x=active.offsetLeft, y=active.offsetTop;
    const limit=(value,max) => Math.max(12, Math.min(value,max-12));
    const above=y-26-tip.offsetHeight;
    const inset=house.matches('[data-design="house"] .split .house') && innerWidth>760 ? house.clientWidth*.20 : 12;
    tip.style.left=Math.max(inset,limit(x-tip.offsetWidth/2,house.clientWidth-tip.offsetWidth))+'px';
    tip.style.top=limit(above>=12?above:y+26,house.clientHeight-tip.offsetHeight)+'px';
  }
  list('button.pin').forEach(pin => pin.addEventListener('click', () => {
    if (active===pin) return closeTip(true);
    closeTip();
    active=pin;
    house=pin.closest('.annotated');
    tip=document.getElementById(pin.getAttribute('aria-controls'));
    pin.setAttribute('aria-expanded','true');
    el('h3',tip).textContent=el('.callout span',pin).textContent;
    el('p',tip).textContent=pin.dataset.info;
    const related=el('.related',tip);
    if (related) related.hidden=!pin.dataset.entry;
    tip.hidden=false;
    placeTip();
    rise(tip,0,200);
    el('.close',tip).focus({preventScroll:true});
  }));
  list('.tip .close').forEach(btn=>btn.addEventListener('click',()=>closeTip(true)));
  document.addEventListener('click', event=>{
    if (!event.target.closest('button.pin,.tip')) closeTip();
  });
  list('.annotated').forEach(panel=>panel.addEventListener('focusout', event=>{
    if (event.relatedTarget && !panel.contains(event.relatedTarget)) closeTip();
  }));
  window.addEventListener('resize',()=>{
    if (innerWidth>945) menu(false);
    placeTip();
  });
  document.addEventListener('keydown',event=>{
    if (event.key!=='Escape') return;
    if (nav.classList.contains('open')) {menu(false);menuButton.focus();}
    closeTip(true);
  });

  const detail=el('#detail'), entries=list('.entry');
  let index=0;
  const prev=el('#prev'),next=el('#nextItem');
  function showEntry(n) {
    index=(n+entries.length)%entries.length;
    const item=entries[index], image=el('img',item), large=el('#full-photo');
    large.src=image.src;
    large.alt=image.alt;
    el('#count').textContent=(index+1)+' / '+entries.length;
    el('.place').textContent=el('.location',item).textContent;
    el('#detail-title').textContent=el('strong',item).textContent;
    el('.observation').textContent=item.dataset.caption;
    el('.recommendation').textContent=el('.repair',item).textContent;
    if (!detail.open) detail.showModal();
    else rise(el(".content", detail),0,220);
    detail.scrollTop=0;
  }
  entries.forEach((row,i)=>row.addEventListener('click',()=>showEntry(i)));
  list('[data-finding]').forEach(btn=>btn.addEventListener('click',()=>showEntry(Number(btn.dataset.finding))));
  prev.addEventListener('click',()=>showEntry(index-1));
  next.addEventListener('click',()=>showEntry(index+1));
  detail.addEventListener('keydown',event=>{
    if (event.key==='ArrowLeft') showEntry(index-1);
    if (event.key==='ArrowRight') showEntry(index+1);
  });
  let start=null;
  el('.photo').addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
  el('.photo').addEventListener('touchend',e=>{
    if (!start) return;
    const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;
    if(Math.abs(dx)>55 && Math.abs(dx)>1.5*Math.abs(dy))showEntry(index+(dx<0?1:-1));
    start=null;
  },{passive:true});

  el('[data-close]',detail).addEventListener('click',()=>detail.close());
  detail.addEventListener('click',e=>{if(e.target===detail) detail.close()});

  // From the annotated window to its corresponding finding, without losing the reader's place.
  el('.related').addEventListener('click',()=>{
    if (!active) return;
    const item=document.getElementById(active.dataset.entry);
    if (!item) return;
    closeTip(true);
    showEntry(entries.indexOf(item));
  });

  // The sample sticker opens the first report finding.
  list('[data-example]').forEach(button=>{
    button.addEventListener('click',()=>showEntry(Number(button.dataset.example)));
  });

  const equipment=el('#equipment');
  list('.tool-photo').forEach(button=>button.addEventListener('click',()=>{
    const source=el('img',button), photo=el('img',equipment);
    photo.src=source.src;
    photo.alt=source.alt;
    el('#equipment-name').textContent=el('h3',button.parentElement).firstChild.textContent.trim();
    equipment.showModal();
  }));
  el('.close',equipment).addEventListener('click',()=>equipment.close());
  equipment.addEventListener('click',e=>{if(e.target===equipment)equipment.close()});

  // All three reviews stay visible when switching languages.
  const language=el('.translate-review');
  language.addEventListener('click',()=>{
    const english=language.getAttribute('aria-pressed')!=='true';
    list('.voices-text blockquote').forEach(quote=>{
      const original=el('[lang="en"]',quote);
      original.hidden=!english;
      original.previousElementSibling.hidden=english;
    });
    language.textContent=english?'Teks asal · Lihat terjemahan':'Terjemahan BM · Lihat asal';
    language.setAttribute('aria-pressed',String(english));
    rise(el('.voices-text'),0,200);
    queueReading();
  });

  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const ease='cubic-bezier(.22,1,.36,1)';
  const playing=new Map();
  function animate(node, frames, duration, delay=0) {
    if (reduce.matches || !node?.animate) return;
    playing.get(node)?.cancel();
    const effect=node.animate(frames,{duration,delay,easing:ease,fill:'backwards'});
    playing.set(node,effect);
    effect.onfinish=effect.oncancel=()=>{
      if (playing.get(node)===effect) playing.delete(node);
    };
  }
  function rise(node, delay=0, duration=390) {
    animate(node,[{opacity:.12,translate:'0 10px'},{opacity:1,translate:'0 0'}],duration,delay);
  }
  function trace(node,delay=0) {
    animate(node,[{scale:'0 1'},{scale:'1 1'}],490,delay);
  }
  function mark(pin,delay) {
    const line=el('.leader',pin);
    const axis=pin.classList.contains('crack')?'scaleY':'scaleX';
    const turn=getComputedStyle(line).transform;
    animate(el('.target',pin),[{opacity:.25,scale:.55},{opacity:1,scale:1}],250,delay);
    animate(line,[{transform:turn+' '+axis+'(0)'},{transform:turn+' '+axis+'(1)'}],285,delay+60);
    animate(el('.callout',pin),[{opacity:0,scale:.94},{opacity:1,scale:1}],310,delay+130);
  }

  // Keep content readable with no JS. Replay only after a target leaves the viewport.
  // The heading keeps its final accessible name while the number animates.
  const total=el('#defect-total');
  const target=Number(total.textContent);
  let countObserver, countFrame, counted=false;
  function finishCount(){
    cancelAnimationFrame(countFrame);
    countObserver?.disconnect();
    total.textContent=String(target);
    counted=true;
  }
  function watchTotal(){
    countObserver?.disconnect();
    if(counted || reduce.matches || !window.IntersectionObserver) return finishCount();
    countObserver=new IntersectionObserver(([record])=>{
      if(!record.isIntersecting || counted)return;
      countObserver.disconnect();
      counted=true;
      const start=performance.now();
      function tick(now){
        const t=Math.max(0,Math.min(1,(now-start)/1050));
        if(t>=1)return finishCount();
        total.textContent=String(Math.floor(target*(1-(1-t)**2)));
        countFrame=requestAnimationFrame(tick);
      }
      tick(start);
    },{threshold:0.35});
    countObserver.observe(total);
  }
  window.addEventListener('beforeprint',finishCount);
  document.addEventListener('herochange',()=>{
    finishCount();
    counted=false;
    watchTotal();
  });

  let observer;
  function watchSections(){
    observer?.disconnect();
    watchTotal();
    for (const effect of playing.values()) effect.cancel();
    playing.clear();
    if(reduce.matches || !window.IntersectionObserver || !Element.prototype.animate) return;
    const subjects=[
      '.brush svg','.pin','.hero-copy','.intro .actions','.proof-photos button','.benefit','.report-top',
      '.ledger-head','.ledger li','.fine','.tile-copy','.tile-stage','.scope .eyebrow','.scope h2','.scope .sub',
      '.folds details','.steps .eyebrow','.steps h2','.step-list li','.booking','.tools article','.instruments h2','.rating','.voices-text figure','.markers button',
      'footer .shell'
    ].join(',');
    observer=new IntersectionObserver(records=>{
      let lastGroup, stagger=0;
      for(const record of records){
        const node=record.target;
        if(!record.isIntersecting || node.matches(':focus-within'))continue;
        stagger=node.parentElement===lastGroup?Math.min(5,stagger+1):0;
        lastGroup=node.parentElement;
        const delay=stagger*50;
        if(node.matches('.pin')) mark(node,delay);
        else if(node.matches('.brush svg')) trace(node);
        else if (node.matches('.ledger li')) {
          const wait=stagger*85;
          rise(node,wait,390);
          animate(el('.thumb',node),[{opacity:.15,scale:.9},{opacity:1,scale:1}],420,wait+90);
        } else {
          rise(node,delay);
          if(node.matches('.step-list li')) trace(el('.step-line',node),delay+65);
        }
      }
    },{rootMargin:'-70px 0px -8px 0px'});
    list(subjects).forEach(node=>observer.observe(node));
  }

  // A single frame update covers both the reading line and the current menu item.
  const pageLine=el('.page-line'),header=el('.bar');
  const anchors=list('#nav a').map(link=>({link,section:el(link.hash)}));
  let queued=false,currentLink=null;
  function updateReading(){
    queued=false;
    const max=Math.max(1,document.documentElement.scrollHeight-innerHeight);
    const progress=Math.min(1,Math.max(0,scrollY/max));
    const barEnd=header.getBoundingClientRect().bottom;
    const here=barEnd+(innerHeight-barEnd)*.32;
    const chosen=progress>=.999?anchors.at(-1):anchors.find(({section})=>{
      const bounds=section.getBoundingClientRect();
      return bounds.top<=here && bounds.bottom>here;
    });
    if(!reduce.matches) pageLine.style.transform='scaleX('+progress+')';
    if(currentLink!==chosen?.link){
      currentLink?.removeAttribute('aria-current');
      currentLink=chosen?.link;
      currentLink?.setAttribute('aria-current','location');
    }
  }
  function queueReading(){
    if (!queued){queued=true; requestAnimationFrame(updateReading);}
  }
  window.addEventListener('scroll',queueReading,{passive:true});
  window.addEventListener('resize',queueReading);
  document.addEventListener('toggle',queueReading,true);
  window.addEventListener('pageshow',queueReading);
  document.fonts.ready.then(queueReading);
  reduce.addEventListener('change',()=>{watchSections();queueReading()});
  document.addEventListener('herochange',event=>{
    closeTip();
    const figure=event.detail;
    animate(el('img',figure),[{opacity:.45},{opacity:1}],300);
    queueReading();
  });
  watchSections();
  queueReading();

  function route() {
    if (location.hash==='#dijumpai') el('#report').scrollIntoView();
  }
  route();
  window.addEventListener('hashchange',route);
})();


// Interactive floor inspection.
(() => {
  const root = document.getElementById('jubin');
  const tiles = [...root.querySelectorAll('.di-tile')];
  const comment = root.querySelector('.di-comment');
  const credit = root.querySelector('.di-credit span');
  const descriptions = ['Solid', 'Hollow'];
  let ctx;
  const samples = new Map();
  const heard = [false, false];
  let lastTime = -1000;
  let lastTile = -1;
  function sound(hollow) {
    const AudioEngine = window.AudioContext || window.webkitAudioContext;
    if (!AudioEngine) throw new Error('audio');
    if (!ctx) ctx = new AudioEngine();
    if (ctx.state === 'suspended' || ctx.state === 'interrupted') ctx.resume().catch(noAudio);
    const sr = ctx.sampleRate;
    const modes = hollow
      ? [[419,.31,.064],[689,.17,.045],[972,.115,.034],[1623,.11,.026],[2420,.086,.012],[3371,.052,.008]]
      : [[735,.10,.009],[1121,.15,.009],[1810,.19,.012],[2559,.16,.009],[3262,.16,.008],[4010,.09,.006]];
    // Cache each double tap. No sound is produced until a visitor taps a tile.
    if (!samples.has(hollow)) {
      const pair = [];
      for (let tap = 0; tap < 2; tap++) {
        const buf = ctx.createBuffer(1, Math.ceil(sr * .43), sr);
        const output = buf.getChannelData(0);
        let prev = 0;
        for (let i = 0; i < output.length; i++) {
          const t = i / sr;
          const noise = Math.random() * 2 - 1;
          let y = (noise - prev * .52) * .27 * Math.exp(-t / .0029);
          prev = noise;
          for (const [f, a, tau] of modes) {
            y += a * Math.sin(2 * Math.PI * f * (1 - tap * .007) * t) * Math.exp(-t / tau);
          }
          output[i] = Math.tanh(y * 1.22) * Math.min(1,t * 2800) * (tap ? .71 : .83);
        }
        pair.push(buf);
      }
      samples.set(hollow,pair);
    }
    const start = ctx.currentTime + .008;
    samples.get(hollow).forEach((buf,tap) => {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start(start + tap * .19);
    });
  }
  function noAudio() {
    credit.textContent = 'Audio tidak tersedia. Lihat tanda pada jubin.';
  }
  const prompt=comment.textContent;
  const result='Bunyi kopong pada jubin B mungkin berpunca daripada ruang di bawahnya. Kami tandakan jubin ini dengan pelekat.';
  comment.parentElement.dataset.result=result;
  document.addEventListener('herochange', () => {
    heard.fill(false);
    draw();
  });
  function draw() {
    tiles.forEach((tile,i) => {
      tile.classList.toggle('di-done', heard[i]);
      const key=i ? 'B' : 'A';
      tile.querySelector('.di-key').lastChild.textContent = heard[i] ? key + ' · ' + descriptions[i] : 'Ketuk ' + key;
      tile.setAttribute('aria-label', 'Ketuk jubin ' + (i ? 'B' : 'A') + (heard[i] ? (i ? '. Bunyi kopong (hollow)' : '. Bunyi padat (solid)') : ''));
    });
    comment.textContent = heard.every(Boolean)
      ? result
      : heard[0] ? 'Bunyi jubin A padat dan pendek. Cuba ketuk jubin B pula.'
      : heard[1] ? 'Jubin B berbunyi kopong. Cuba ketuk jubin A pula.' : prompt;
  }
  tiles.forEach((tile, i) => tile.addEventListener('click', () => {
    const now = performance.now();
    if (heard[i] && lastTile === i && now - lastTime < 305) return;
    lastTime = now;
    lastTile = i;
    try { sound(Boolean(i)); } catch { noAudio(); }
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches && tile.animate) {
      const ring = tile.querySelector('.di-ring');
      ring.getAnimations().forEach(anim => anim.cancel());
      ring.animate([{opacity:1,transform:'scale(.08)'},{opacity:0,transform:'scale(1.42)'}], {duration:190,iterations:2,easing:'ease-out'});
    }
    heard[i] = true;
    draw();
  }));
})();
