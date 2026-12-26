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

  /* profile popup: one dialog, shared by every member card. Shows only what is in MEMBERS. */
  const SOCIAL={facebook:'Facebook',instagram:'Instagram',linkedin:'LinkedIn',youtube:'YouTube',tiktok:'TikTok',website:'Website'};
  const telHref=p=>'tel:'+String(p).replace(/[^\d+]/g,'').replace(/^0/,'+94');
  const photoBox=(cls,m)=>{
    const ph=el('div',cls+(m.photo?'':' none'));
    if(m.photo){const im=el('img');im.alt=m.name;im.onerror=()=>{im.remove();ph.classList.add('none')};im.src=m.photo;ph.append(im)}
    return ph;
  };
  let dlg=null,lastBtn=null;
  let frozen=[];
  function closeProfile(now){
    if(!dlg)return;
    frozen.forEach(n=>n.inert=false);frozen=[];
    const d=dlg;dlg=null;
    document.documentElement.classList.remove('mp-lock');document.body.style.paddingRight='';
    document.removeEventListener('keydown',onKey);
    d.classList.remove('open');
    if(now===true)d.remove();else setTimeout(()=>d.remove(),280);
    if(lastBtn&&lastBtn.isConnected)lastBtn.focus({preventScroll:true});
  }
  function onKey(e){
    if(e.key==='Escape'){e.preventDefault();closeProfile();return}
    if(e.key==='Tab'){ /* keep focus inside the popup */
      const f=[...dlg.querySelectorAll('button,a[href],[tabindex="0"]')],first=f[0],last=f[f.length-1],at=document.activeElement;
      if(!dlg.contains(at)||(e.shiftKey?at===first:at===last)){e.preventDefault();(e.shiftKey?last:first).focus()}
    }
  }
  function openProfile(m,btn){
    closeProfile(true);lastBtn=btn;
    dlg=el('div','mp');dlg.setAttribute('role','dialog');dlg.setAttribute('aria-modal','true');dlg.setAttribute('aria-labelledby','mp-name');
    const box=el('div','mp-box'),scroll=el('div','mp-scroll'),x=el('button','mp-x','\u00d7'),tx=el('div','mp-text');
    x.type='button';x.setAttribute('aria-label','Close profile');
    const name=el('h3','mp-name',m.name);name.id='mp-name';
    tx.append(name,el('p','mp-role',m.role));
    [m.bio,m.note].forEach(t=>{if(t)tx.append(el('p','mp-bio',t))});
    const dl=el('dl','mp-info'),info=(k,v,href)=>{
      if(!v)return;
      const dd=el('dd'),r=el('div');
      if(href){const a=el('a',null,v);a.href=href;dd.append(a)}else dd.textContent=v;
      r.append(el('dt',null,k),dd);dl.append(r);
    };
    info(T().grade,m.grade&&String(m.grade).replace(/^grade\s*/i,''));
    info(T().phone,m.phone,m.phone&&telHref(m.phone));
    info(T().interests,(m.interests||[]).join(', '));
    info(T().specialties,(m.specialties||[]).join(', '));
    if(dl.children.length)tx.append(dl);
    const links=el('div','mp-social');
    Object.keys(SOCIAL).forEach(k=>{
      const u=String((m.social&&m.social[k])||m[k]||'').trim();
      if(!/^https?:\/\//i.test(u))return;
      const a=el('a',null,SOCIAL[k]);a.setAttribute('aria-label',m.name+' on '+SOCIAL[k]+' (opens in a new tab)');a.href=u;a.target='_blank';a.rel='noopener noreferrer';links.append(a);
    });
    if(links.children.length)tx.append(links);
    scroll.append(photoBox('mp-photo',m),tx);box.append(scroll,x);dlg.append(box);document.body.append(dlg);
    const bar=innerWidth-document.documentElement.clientWidth;
    document.documentElement.classList.add('mp-lock');if(bar>0)document.body.style.paddingRight=bar+'px';
    x.addEventListener('click',closeProfile);
    dlg.addEventListener('click',e=>{if(e.target===dlg)closeProfile()});
    document.addEventListener('keydown',onKey);
    frozen=[...document.body.children].filter(n=>n!==dlg&&!n.inert);frozen.forEach(n=>n.inert=true);
    [scroll,tx].forEach(n=>{if(n.scrollHeight>n.clientHeight+1&&getComputedStyle(n).overflowY==='auto')n.tabIndex=0});
    void dlg.offsetWidth;dlg.classList.add('open');x.focus({preventScroll:true});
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
      const card=el('article','mc'),inner=el('div','mc-in'),ph=el('div','mc-photo');
      if(m.photo){const im=el('img');im.src=m.photo;im.alt=m.name;im.loading='lazy';ph.append(im)}
      else ph.classList.add('none');
      inner.append(ph,el('div','mc-role',m.role),el('div','mc-name',m.name));
      if(m.grade)inner.append(el('div','mc-grade',m.grade));
      if(g.exec){card.id='mem-'+norm(m.name);EXEC[norm(m.name)]=card.id}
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
