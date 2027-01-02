/* Left drawer with grouped sections. It only reorders with CSS "order", so the existing tab buttons keep working. */
(function(){
  const app=document.getElementById('app'),side=document.getElementById('side');
  if(!app||!side)return;
  const GROUPS=[['Overview',['home','insights','inbox','aichat']],['Content',['albums','slides','articles','members']],['Spectrum',['selection','photos']],['Settings',['site','users','passkey']]];
  const make=(tag,id,html)=>{const e=document.createElement(tag);e.id=id;e.innerHTML=html||'';app.appendChild(e);return e};
  const burger=make('button','dburger','☰'),scrim=make('div','dscrim');
  burger.type='button';burger.setAttribute('aria-label','Open sections');burger.setAttribute('aria-expanded','false');
  const heads=GROUPS.map(([name],g)=>{const h=document.createElement('div');h.className='dh';h.textContent=name;h.style.order=(g+1)*10;side.appendChild(h);return h});
  function arrange(){
    const tabs=[...side.querySelectorAll('.tab[data-t]')];
    tabs.forEach(b=>{
      const k=b.dataset.t;let g=GROUPS.findIndex(x=>x[1].includes(k));
      if(k==='publish'){b.style.order=90;return}
      if(g<0)g=GROUPS.length-1;
      b.style.order=(g+1)*10+1+Math.max(0,GROUPS[g][1].indexOf(k));
    });
    GROUPS.forEach(([,keys],g)=>heads[g].hidden=!tabs.some(b=>keys.includes(b.dataset.t)));
  }
  /* current value beside a row, like "Albums 12" */
  function values(){
    const n={albums:'ALBUMS',slides:'SLIDES'};
    for(const k in n){const b=side.querySelector('.tab[data-t="'+k+'"]');
      try{if(b&&Array.isArray(D[n[k]]))b.dataset.v=D[n[k]].length}catch(e){}}
  }
  const set=open=>{if(open)values();app.classList.toggle('drawer',open);burger.setAttribute('aria-expanded',open)};
  burger.onclick=()=>set(true);scrim.onclick=()=>set(false);
  side.addEventListener('click',e=>{if(e.target.closest('.tab[data-t]'))set(false)});
  addEventListener('keydown',e=>{if(e.key==='Escape')set(false)});
  let x0=null;
  addEventListener('touchstart',e=>{const x=e.touches[0].clientX;x0=(x<28||app.classList.contains('drawer'))?x:null},{passive:true});
  addEventListener('touchend',e=>{if(x0===null)return;const d=e.changedTouches[0].clientX-x0;if(d>60)set(true);if(d<-60)set(false);x0=null},{passive:true});
  new MutationObserver(arrange).observe(side,{childList:true});
  const main=document.getElementById('main');if(main)new MutationObserver(values).observe(main,{childList:true});
  arrange();
})();
