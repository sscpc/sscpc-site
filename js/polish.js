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

/* Expanding reveal: circles open where the three loading dots were, merge, and uncover the home page. */
(function(){
  const l=document.getElementById('loader');
  if(!l||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  new MutationObserver((m,ob)=>{
    if(!l.classList.contains('done'))return;ob.disconnect();
    const c=document.createElement('canvas'),x=c.getContext('2d'),W=innerWidth,H=innerHeight;
    if(!x)return;
    c.className='reveal-canvas';c.setAttribute('aria-hidden','true');c.width=W;c.height=H;document.body.appendChild(c);
    const gap=parseFloat(getComputedStyle(l).getPropertyValue('--ld-gap'))||50,max=Math.hypot(W,H)/2+40,DUR=1800;
    const dots=[[-gap,'#8b0f14'],[0,'#f4f1e4'],[gap,'#1b2fb0']];
    let start=null;
    const draw=now=>{
      if(start===null)start=now;
      const t=Math.max(0,Math.min((now-start)/DUR,1)),pop=Math.min(t/.18,1),g=Math.max(0,(t-.18)/.82);
      const grow=g<.5?4*g*g*g:1-Math.pow(-2*g+2,3)/2,r=14*(1-Math.pow(1-pop,3))+grow*max;
      x.globalCompositeOperation='source-over';x.fillStyle='#02060d';x.fillRect(0,0,W,H);
      x.globalCompositeOperation='destination-out';x.beginPath();
      dots.forEach(d=>{x.moveTo(W/2+d[0]+r,H/2);x.arc(W/2+d[0],H/2,r,0,7)});x.fill();
      x.globalCompositeOperation='source-over';x.lineWidth=2;x.globalAlpha=Math.max(0,1-g*3);
      dots.forEach(d=>{x.strokeStyle=d[1];x.beginPath();x.arc(W/2+d[0],H/2,r,0,7);x.stroke()});x.globalAlpha=1;
      if(t<1)requestAnimationFrame(draw);else c.remove();
    };
    draw(performance.now());
    setTimeout(()=>c.remove(),DUR+800);
  }).observe(l,{attributes:true,attributeFilter:['class']});
})();

