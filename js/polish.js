/* Camera effects. 1) photos "develop" as they appear  2) autofocus brackets lock onto the photo you point at or press */
(function(){
  if(!window.IntersectionObserver||!window.MutationObserver)return;
  const calm=matchMedia('(prefers-reduced-motion: reduce)');
  const PHOTOS='#albums-grid .album img, #thumbs .th img, #members img, #vote img, #results img';

  /* develop */
  let batch=0,timer;
  const io=new IntersectionObserver(list=>list.forEach(e=>{
    if(!e.isIntersecting)return;
    const im=e.target;io.unobserve(im);
    const go=()=>{
      im.classList.add('loaded');
      if(calm.matches)return;
      im.style.setProperty('--d',Math.min(batch++,6)*60+'ms');   /* stagger, capped so long grids never feel slow */
      clearTimeout(timer);timer=setTimeout(()=>batch=0,120);
      im.classList.add('develop');
      im.addEventListener('animationend',()=>im.classList.remove('develop'),{once:true});
    };
    if(im.complete&&im.naturalWidth)go();else im.addEventListener('load',go,{once:true});
  }),{threshold:.15});
  const seen=new WeakSet();
  const scan=()=>document.querySelectorAll(PHOTOS).forEach(im=>{if(!seen.has(im)){seen.add(im);io.observe(im)}});
  let queued=false;
  new MutationObserver(()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;scan()})}).observe(document.body,{childList:true,subtree:true});
  scan();

  /* autofocus */
  const af=document.createElement('div');af.className='af';af.setAttribute('aria-hidden','true');af.innerHTML='<i></i><i></i><i></i><i></i>';
  document.body.appendChild(af);
  let target=null,lock;
  const pick=t=>{if(!t||!t.closest)return null;const box=t.closest('#albums-grid .album, #thumbs .th, #members img, #vote img, #results img');return box||null};
  const place=pad=>{
    const r=target.getBoundingClientRect();
    af.style.width=r.width+pad*2+'px';af.style.height=r.height+pad*2+'px';
    af.style.transform='translate('+(r.left-pad)+'px,'+(r.top-pad)+'px)';
  };
  const off=()=>{target=null;clearTimeout(lock);af.classList.remove('on','lock')};
  const focusOn=el=>{
    if(el===target)return;
    if(!el)return off();
    target=el;clearTimeout(lock);af.classList.remove('lock');af.classList.add('on');
    place(14);                                        /* hunting: wide */
    lock=setTimeout(()=>{if(target){place(-8);af.classList.add('lock')}},calm.matches?0:140);
  };
  addEventListener('pointerover',e=>focusOn(pick(e.target)),{passive:true});
  addEventListener('pointerdown',e=>focusOn(pick(e.target)),{passive:true});
  addEventListener('focusin',e=>focusOn(pick(e.target)));
  /* never leave brackets floating over something that moved or a dialog that opened */
  ['scroll','resize','hashchange','click'].forEach(ev=>addEventListener(ev,off,{passive:true,capture:true}));
})();

/* Album colour mood: a soft glow taken from the album's first photo, mixed 70% with the site blue. Black base stays. */
(function(){
  const title=document.getElementById('v-title'),sec=document.getElementById('gallery'),grid=document.getElementById('thumbs');
  if(!title||!sec||!grid||!window.MutationObserver)return;
  function paint(){
    const im=grid.querySelector('img');
    if(!im){sec.style.removeProperty('--mood');return}
    if(!im.complete||!im.naturalWidth){im.addEventListener('load',paint,{once:true});return}
    try{
      const c=document.createElement('canvas');c.width=c.height=1;
      const x=c.getContext('2d');x.drawImage(im,0,0,1,1);
      const p=x.getImageData(0,0,1,1).data,blue=[30,110,200];
      sec.style.setProperty('--mood',blue.map((v,i)=>Math.round(v*.7+p[i]*.3)).join(','));
    }catch(e){sec.style.removeProperty('--mood')}
  }
  let t;const later=()=>{clearTimeout(t);t=setTimeout(paint,80)};
  new MutationObserver(later).observe(grid,{childList:true,subtree:true});
})();

/* Expanding reveal: after the loader, the home page opens from a small frame where the 3 dots were and grows to full screen. */
(function(){
  const l=document.getElementById('loader');
  if(!l||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  new MutationObserver((m,ob)=>{
    if(!l.classList.contains('done'))return;ob.disconnect();
    const f=document.createElement('div');f.className='reveal-frame';f.setAttribute('aria-hidden','true');f.innerHTML='<i></i><i></i><i></i><i></i>';document.body.appendChild(f);
    requestAnimationFrame(()=>requestAnimationFrame(()=>f.classList.add('grow')));
    setTimeout(()=>f.remove(),2500);
  }).observe(l,{attributes:true,attributeFilter:['class']});
})();

/* Shrinking hero: when the intro story ends and you keep scrolling, the whole screen shrinks into a rounded card. */
(function(){
  const sec=document.getElementById('intro'),pin=sec&&sec.querySelector('.intro__pin');
  if(!pin||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  let q=false;
  function draw(){
    q=false;
    const p=Math.min(1,Math.max(0,(innerHeight-sec.getBoundingClientRect().bottom)/(innerHeight*.6)));
    pin.style.clipPath=p?'inset(0 '+p*4+'% 0 '+p*4+'% round '+p*48+'px)':'';
    pin.style.scale=p?String(1-p*.16):'';
  }
  addEventListener('scroll',()=>{if(!q){q=true;requestAnimationFrame(draw)}},{passive:true});
  addEventListener('resize',draw);
})();
