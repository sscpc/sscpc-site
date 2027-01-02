(function(){
  const ids=['home','about','gallery','spectrum','members','contact','register','join','what-is-spectrum','vote'];
  const root=document.documentElement;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const idOf=()=>{const h=location.hash.slice(1);return ids.includes(h)?h:'home'};
  let shown=null,busy=false,queued=null,expect=false;

  /* highlight the menu link for a tab */
  function mark(id){
    document.querySelectorAll('.menu a').forEach(a=>{
      const on=a.getAttribute('href')==='#'+(id==='what-is-spectrum'||id==='vote'?'spectrum':id);a.classList.toggle('on',on);
      if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
    });
  }

  /* switch the visible tab (instant -- the light sweep below hides this moment) */
  function go(){
    const id=idOf();
    ids.forEach(v=>document.getElementById(v).classList.toggle('active',v===id));
    mark(id);
    /* the pinned scroll intro (#intro) only plays on the Home tab -- every
       other tab hides it outright so clicking straight to About, Gallery,
       etc. lands right on that section with nothing to scroll through */
    root.classList.toggle('on-home',id==='home');
    scrollTo({top:0,behavior:'instant'});
    /* a link with data-scroll="some-id" lands on that part of the new tab instead of its top */
    const to=window.__scrollTo;window.__scrollTo=null;
    if(to){const t=document.getElementById(to);if(t)t.scrollIntoView({block:'start',behavior:'instant'})}
    shown=id;
  }

  /* ---------- light sweep: a slanted dark curtain with a bright leading edge ----------
     Pass 1: the edge races left -> right and covers the page.
     While fully covered the tab is swapped.  Pass 2: the curtain leaves, the new tab is revealed. */
  const ov=document.createElement('div');
  ov.id='tsweep';ov.setAttribute('aria-hidden','true');
  ov.innerHTML='<div class="ts-slide"></div>';
  document.body.appendChild(ov);
  const panel=ov.firstChild,layers=[];
  let MID=1,END=2;                       /* 0 = waiting on the right, 1 = covering, 2 = gone to the left */
  function measure(){}
  function clip(){}
  const pos=v=>'translate3d('+[125,0,-125][v]+'%,0,0) skewX(-10deg)';
  function paint(v){panel.style.transform=pos(v)}
  const eIn='cubic-bezier(.55,0,.75,.4)',eOut='cubic-bezier(.22,.7,.25,1)';
  function run(a,b,ms,ease){
    return new Promise(res=>{
      let fin=false,an;
      const end=()=>{if(fin)return;fin=true;paint(b);if(an)an.cancel();res()};
      if(!panel.animate){end();return}
      an=panel.animate([{transform:pos(a)},{transform:pos(b)}],{duration:ms,easing:ease,fill:'forwards'});
      an.onfinish=end;setTimeout(end,ms+150);
    });
  }
  const MS=620;            /* each half of the slide */

  /* change the hash while the screen is covered and wait until the router has swapped the tab */
  function swapTo(id){
    return new Promise(res=>{
      let d=false;
      const fin=()=>{if(d)return;d=true;removeEventListener('hashchange',h);res()};
      const h=()=>setTimeout(fin,0);
      expect=true;addEventListener('hashchange',h);
      location.hash='#'+id;
      setTimeout(()=>{if(d)return;expect=false;if(shown!==idOf())go();fin()},400);
    });
  }
  async function uncover(){
    await run(MID,END,MS,eOut);
    ov.classList.remove('on');layers.forEach(l=>clip(l,''));
    busy=false;
    const q=queued;queued=null;
    if(q&&q!==shown)start(q);else if(idOf()!==shown)go();
  }
  async function start(id){
    busy=true;measure();ov.classList.add('on');paint(0);
    await run(0,MID,MS,eIn);
    await swapTo(id);
    await new Promise(r=>setTimeout(r,150)); /* let the new tab draw before showing it */
    uncover();
  }

  document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[data-scroll]');if(a)window.__scrollTo=a.getAttribute('data-scroll')},true);

  /* any in-page link to a tab (menu, logo, buttons, footer...) plays the sweep */
  document.addEventListener('click',e=>{
    if(e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||reduce.matches)return;
    const a=e.target.closest&&e.target.closest('a[href^="#"]');
    if(!a||(a.target&&a.target!=='_self'))return;
    const id=a.getAttribute('href').slice(1);
    if(!ids.includes(id)||id===shown&&!busy)return;
    e.preventDefault();
    mark(id==='what-is-spectrum'||id==='vote'?'spectrum':id);
    if(busy){queued=id;return}
    start(id);
  });

  addEventListener('hashchange',()=>{
    if(expect){expect=false;go();return}
    if(busy){go();return}
    /* back/forward button or a script changed the hash: swap now, hidden by an instant cover, then sweep away */
    if(reduce.matches||idOf()===shown){go();return}
    busy=true;measure();ov.classList.add('on');paint(MID);
    go();uncover();
  });
  go();
})();
