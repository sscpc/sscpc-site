(function(){
  const root=document.getElementById('members-list');
  const T=()=>Object.assign({position:'Position',phone:'Phone',grade:'Grade',interests:'Photography interests',specialties:'Specialties'},window.COMMITTEE_TEXT||(typeof COMMITTEE_TEXT!=='undefined'?COMMITTEE_TEXT:{}));
  const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
  const norm=n=>String(n).toLowerCase().replace(/[^a-z]/g,'');
  const EXEC={};
  window.execMemberId=n=>EXEC[norm(n)]||null;
  window.goToMember=name=>{
    const id=EXEC[norm(name)];if(!id)return;
    const show=()=>{
      const c=document.getElementById(id);if(!c)return;
      c.scrollIntoView({behavior:'smooth',block:'center'});
      c.classList.remove('hit');void c.offsetWidth;c.classList.add('hit');
      setTimeout(()=>c.classList.remove('hit'),3600);
    };
    if(location.hash==='#members'){show();return}
    addEventListener('hashchange',()=>setTimeout(show,60),{once:true});location.hash='#members';
  };

  const initials=n=>{const w=String(n).replace(/^(ven|mr|ms|mrs|dr)\.?\s+/i,'').trim().split(/\s+/);return((w[0]||'')[0]+(w.length>1?w[w.length-1][0]:'')).toUpperCase()};

  /* profile popup: the same full-screen editorial spread as the judges (styles: css/judges-v6.css).
     Shows only what is in MEMBERS. */
  const SOCIAL={facebook:'Facebook',instagram:'Instagram',linkedin:'LinkedIn',youtube:'YouTube',tiktok:'TikTok',website:'Website'};
  const telHref=p=>'tel:'+String(p).replace(/[^\d+]/g,'').replace(/^0/,'+94');
  const pad=n=>(n<10?'0':'')+n;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const LIST=[]; /* every published member, in page order, for "Next member" */
  let ov=null,scroller=null,current=null,lastBtn=null,closing=false,frozen=[],timer=0;

  const grade=g=>String(g||'').replace(/^grade\s*/i,'');
  function build(m){
    const at=LIST.findIndex(x=>x.m===m),n=at<0?'':pad(at+1),group=at<0?'Committee':LIST[at].group;
    const words=String(m.name||'').trim().split(/\s+/),last=words.pop()||'',first=words.join(' ');
    const texts=[m.bio,m.note].filter(Boolean);
    const lead=texts[0]?(String(texts[0]).match(/^.+?[.!?](?=\s|$)/)||[''])[0]:'';
    const sheet=el('div','jd-sheet');

    const hero=el('header','jd-hero');
    if(n){const big=el('div','jd-bignum',n);big.setAttribute('aria-hidden','true');hero.append(big)}
    const kick=el('p','jd-kick');kick.dataset.r='';
    if(n)kick.append(el('b',null,n),el('i'));
    kick.append(el('span',null,'Committee'),el('em',null,'St. Sylvester\u2019s College'));
    const fig=el('figure','jd-portrait'),pimg=el('div','jd-pimg'+(m.photo?'':' is-missing'));pimg.dataset.r='img';
    if(m.photo){const im=el('img','jd-hero-img');im.alt='Portrait of '+m.name;im.onerror=()=>{im.remove();pimg.classList.add('is-missing')};im.src=m.photo;pimg.append(im)}
    const cap=el('figcaption','jd-pcap');cap.append(el('span',null,n?'Fig. '+n:'Portrait'),el('b',null,m.name),el('em',null,m.role));
    fig.append(pimg,cap);
    const h=el('h2','jd-name');h.id='cmjd-name';
    h.style.setProperty('--nl',Math.max(first.length,last.length,6));
    [first,last].filter(Boolean).forEach(w=>{const ln=el('span','jd-ln');ln.append(el('span',null,w));h.append(ln,' ')});
    const role=el('p','jd-role',m.role);role.dataset.r='';
    hero.append(kick,fig,h,role);
    if(lead){const p=el('p','jd-lead',lead);p.dataset.r='';hero.append(p)}
    const tags=[m.grade&&'Grade '+grade(m.grade),...(m.specialties||[])].filter(Boolean);
    if(tags.length){const ul=el('ul','jd-tags');ul.dataset.r='';tags.forEach((t,i)=>{const li=el('li');li.append(el('i',null,pad(i+1)),t);ul.append(li)});hero.append(ul)}
    const cue=el('p','jd-cue','Scroll');cue.prepend(el('span'));cue.setAttribute('aria-hidden','true');hero.append(cue);
    sheet.append(hero);

    /* introduction + details */
    const rows=[[T().position,m.role],[T().grade,grade(m.grade)],[T().phone,m.phone,m.phone&&telHref(m.phone)],[T().interests,(m.interests||[]).join(', ')]].filter(r=>r[1]);
    const sec=el('section','jd-bio'),inn=el('div','jd-bio-in'),lab=el('p','jd-lab',texts.length?'Introduction':'Details'),main=el('div','jd-bio-main');
    lab.prepend(el('i'));lab.dataset.r='';
    if(texts.length){const t=el('div','jd-bio-t');t.dataset.r='';texts.forEach(x=>t.append(el('p',null,x)));main.append(t)}
    const dl=el('dl','jd-prac');dl.dataset.r='';dl.append(el('dt','jd-prac-h','Committee details'));
    rows.forEach(([k,v,href])=>{const r=el('div'),dd=el('dd');if(href){const a=el('a',null,v);a.href=href;dd.append(a)}else dd.textContent=v;r.append(el('dt',null,k),dd);dl.append(r)});
    main.append(dl);
    const links=el('ul');
    Object.keys(SOCIAL).forEach(k=>{
      const u=String((m.social&&m.social[k])||m[k]||'').trim();
      if(!/^https?:\/\//i.test(u))return;
      const li=el('li'),a=el('a',null,SOCIAL[k]);a.setAttribute('aria-label',m.name+' on '+SOCIAL[k]+' (opens in a new tab)');a.href=u;a.target='_blank';a.rel='noopener noreferrer';li.append(a);links.append(li);
    });
    if(links.children.length){const w=el('div','jd-links');w.dataset.r='';w.append(links);main.append(w)}
    const side=el('aside','jd-bio-side');side.dataset.r='';
    if(n){const s=el('span','jd-side-n',n);s.setAttribute('aria-hidden','true');side.append(s)}
    side.append(el('p',null,group));
    inn.append(lab,main,side);sec.append(inn);sheet.append(sec);

    /* next member */
    const foot=el('footer','jd-end'),fin=el('div','jd-end-in'),next=el('div','jd-next');next.dataset.r='';
    if(at>-1&&LIST.length>1){
      const to=(at+1)%LIST.length,nm=LIST[to].m,b=el('button','jd-next-b');b.type='button';b.dataset.go=to;
      const l=el('p','jd-lab','Next member');l.prepend(el('i'));
      b.append(el('span','jd-next-n',pad(to+1)),el('span','jd-next-name',nm.name),el('span','jd-next-role',nm.role));
      next.append(l,b);
    }
    const back=el('button','jd-back','Back to the Committee');back.type='button';back.dataset.close='';
    next.append(back);fin.append(next);foot.append(fin);sheet.append(foot);
    return sheet;
  }

  function reveal(){
    if(!ov)return;
    const max=scroller.scrollHeight-scroller.clientHeight,st=scroller.scrollTop;
    ov.classList.toggle('is-scrolled',st>40);
    ov.querySelector('.jd-prog span').style.transform='scaleX('+(max>0?st/max:0)+')';
    ov.querySelectorAll('[data-r]:not(.in),.jd-ln:not(.in),.jd-pcap:not(.in),.jd-cue:not(.in)').forEach(e=>{
      const r=e.getBoundingClientRect();
      if(r.top<scroller.clientHeight*.96&&r.bottom>0)e.classList.add('in');
    });
    const img=ov.querySelector('.jd-hero-img');
    if(img&&!reduce)img.style.setProperty('--hy',(Math.min(st,innerHeight)*.16).toFixed(1)+'px');
  }
  function render(m){
    current=m;
    ov.querySelector('.jd-sheet').replaceWith(build(m));
    const at=LIST.findIndex(x=>x.m===m),c=ov.querySelector('.jd-bar-c');
    c.hidden=false;c.style.visibility=at<0?'hidden':'';
    c.querySelector('b').textContent=pad(at+1);c.querySelector('span').textContent=pad(LIST.length);
    scroller.scrollTop=0;
    requestAnimationFrame(()=>requestAnimationFrame(reveal));setTimeout(reveal,400);setTimeout(reveal,1200);
  }
  /* the overlay opens out of the card's photo and closes back into it */
  const insetOf=btn=>{
    const c=btn&&btn.closest&&btn.closest('.cm,.mc'),p=c&&(c.querySelector('.cm-photo,.mc-photo')||c);
    const W=document.documentElement.clientWidth,H=innerHeight;
    const r=p?p.getBoundingClientRect():{top:H/2-40,bottom:H/2+40,left:W/2-40,right:W/2+40};
    return 'inset('+[r.top,W-r.right,H-r.bottom,r.left].map(v=>Math.max(0,v)+'px').join(' ')+')';
  };
  const ALL='inset(0px 0px 0px 0px)';
  function finish(){
    clearTimeout(timer);
    if(!ov)return;
    frozen.forEach(x=>x.inert=false);frozen=[];
    ov.remove();ov=null;closing=false;current=null;
    document.documentElement.classList.remove('jd-lock');
    document.removeEventListener('keydown',onKey);
    if(lastBtn&&lastBtn.isConnected)lastBtn.focus({preventScroll:true});
  }
  function closeProfile(now){
    if(!ov)return;
    if(now===true){finish();return}
    if(closing)return;
    closing=true;clearTimeout(timer);
    ov.classList.add('is-closing');
    if(reduce){timer=setTimeout(finish,0);return}
    ov.style.clipPath=ALL;ov.classList.add('is-anim');void ov.offsetWidth;
    ov.style.clipPath=insetOf(lastBtn);
    timer=setTimeout(finish,900);
  }
  function onKey(e){
    if(e.key==='Escape'){e.preventDefault();closeProfile();return}
    if(e.key==='Tab'){ /* keep focus inside the popup */
      const f=[...ov.querySelectorAll('button,a[href]')].filter(x=>x.offsetParent!==null),first=f[0],last=f[f.length-1],at=document.activeElement;
      if(!ov.contains(at)||(e.shiftKey?at===first||at===scroller:at===last)){e.preventDefault();(e.shiftKey?last:first).focus()}
    }
  }
  function openProfile(m,btn){
    finish();lastBtn=btn;
    ov=el('div','jd jd-cm');ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-labelledby','cmjd-name');
    ov.innerHTML='<div class="jd-grain" aria-hidden="true"></div><div class="jd-prog" aria-hidden="true"><span></span></div>'+
      '<div class="jd-scroll" tabindex="-1"><div class="jd-bar"><p class="jd-bar-l"><span>SSCPC</span><i></i><span>The Committee</span></p>'+
      '<p class="jd-bar-c" aria-live="polite"><b></b> / <span></span></p>'+
      '<button type="button" class="jd-close" data-close aria-label="Close profile"><span>Close</span><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M2 2l12 12M14 2L2 14" stroke="currentColor" stroke-width="1.4" fill="none"/></svg></button></div>'+
      '<div class="jd-sheet"></div></div>';
    document.body.append(ov);
    scroller=ov.querySelector('.jd-scroll');
    scroller.addEventListener('scroll',reveal,{passive:true});
    ov.addEventListener('click',e=>{
      if(e.target.closest('[data-close]')){closeProfile();return}
      const g=e.target.closest('[data-go]');
      if(!g)return;
      render(LIST[+g.dataset.go].m);
      /* closing now returns to the card of the member being read */
      const c=document.getElementById('mem-'+norm(current.name)),b=c&&c.querySelector('.mp-open');
      if(b)lastBtn=b;
      ov.querySelector('.jd-close').focus({preventScroll:true});
    });
    render(m);
    document.documentElement.classList.add('jd-lock');
    frozen=[...document.body.children].filter(x=>x!==ov&&!x.inert);frozen.forEach(x=>x.inert=true);
    document.addEventListener('keydown',onKey);
    if(reduce)ov.classList.add('is-open');
    else{
      ov.style.clipPath=insetOf(btn);ov.classList.add('is-anim');void ov.offsetWidth;
      ov.classList.add('is-open');ov.style.clipPath=ALL;
      timer=setTimeout(()=>{ov.classList.remove('is-anim');ov.style.clipPath=''},1000);
    }
    ov.querySelector('.jd-close').focus({preventScroll:true});
  }
  addEventListener('hashchange',()=>closeProfile(true));
  /* a full-card button, so the whole card is clickable and keyboard reachable */
  const clickable=(card,m)=>{
    const b=el('button','mp-open');b.type='button';
    b.setAttribute('aria-label','View profile of '+m.name);b.setAttribute('aria-haspopup','dialog');
    b.addEventListener('click',()=>openProfile(m,b));
    card.append(b);
  };

  window.previewMember=(m,opener)=>openProfile(m,opener); /* used by the admin preview */
  if(!root||typeof MEMBERS==='undefined')return;
  const t=T(),head=document.querySelector('#members h2'),lead=document.querySelector('#members .lead');
  if(t.heading&&head)head.textContent=t.heading;
  if(t.lead!=null&&lead)lead.textContent=t.lead;
  MEMBERS.map(g=>Object.assign({},g,{members:g.members.filter(m=>!m.hidden)})).filter(g=>g.members.length).forEach(g=>{
    root.append(el('h3','mem-group',g.title));
    g.members.forEach(m=>LIST.push({m,group:g.title}));
    if(g.exec){ /* executive committee: photo-on-top cards, no grade, phone for President & Secretary */
      const cg=el('div','cm-grid');
      const NOTE='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3.4"/><path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2l1.2-2h6.6l1.2 2h2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5Z"/></svg>';
      const row=(k,v,href)=>{
        const r=el('div','cm-row');r.append(el('span','cm-k',k));
        if(href){const a=el('a','cm-v',v);a.href=href;r.append(a)}else r.append(el('span','cm-v',v));
        return r;
      };
      g.members.forEach((m,i)=>{
        const id='mem-'+norm(m.name),card=el('article','cm');
        card.id=id;EXEC[norm(m.name)]=id;
        const ph=el('div','cm-photo'+(m.photo?'':' none'));
        if(m.photo){const im=el('img');im.src=m.photo;im.alt=m.name;im.loading='lazy';ph.append(im)}
        const body=el('div','cm-body'),top=el('div','cm-top'),ic=el('span','cm-ic');
        ic.innerHTML=NOTE;
        top.append(ic,el('span','cm-no',String(i+1).padStart(2,'0')));
        const rows=el('div','cm-rows');
        rows.append(row(T().position,m.role));
        if(m.phone)rows.append(row(T().phone,m.phone,'tel:'+m.phone.replace(/[^\d+]/g,'').replace(/^0/,'+94')));
        body.append(top,el('h4','cm-name',m.name),rows);
        card.append(ph,body);clickable(card,m);cg.append(card);
      });
      root.append(cg);return;
    }
    const grid=el('div','mem-grid');
    g.members.forEach(m=>{
      const card=el('article','mc');card.id='mem-'+norm(m.name);
      const inner=el('div','mc-in'),ph=el('div','mc-photo');
      if(m.photo){const im=el('img');im.src=m.photo;im.alt=m.name;im.loading='lazy';ph.append(im)}
      else ph.classList.add('none');
      inner.append(ph,el('div','mc-role',m.role),el('div','mc-name',m.name));
      if(m.grade)inner.append(el('div','mc-grade',m.grade));
      card.append(inner);clickable(card,m);grid.append(card);
    });
    root.append(grid);
  });
  /* any element with data-member="Full Name" opens that committee member's card */
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-member]');
    if(b&&window.goToMember)window.goToMember(b.dataset.member);
  });
})();
