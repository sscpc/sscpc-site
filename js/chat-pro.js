/* SSCK Photography AI: message actions, welcome screen, saved chats. Works through window.SSCPC_CHAT from chatbot.js. */
(function(){
  const $=(s,r)=>(r||document).querySelector(s);
  const load=k=>{try{return JSON.parse(localStorage.getItem(k))||[]}catch(e){return[]}};
  const keep=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
  const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
  const btn=(icon,label,fn)=>{const b=el('button','cp-b',icon);b.type='button';b.title=label;b.setAttribute('aria-label',label);b.onclick=()=>fn(b);return b};
  const flash=(b,t)=>{const o=b.textContent;b.textContent=t;setTimeout(()=>b.textContent=o,1200)};
  const copy=(t,b)=>{(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>flash(b,'Copied!'),()=>flash(b,'Copy failed'))};
  const text=m=>$('.sb-bub',m).innerText.trim();
  const prevUser=m=>{for(let p=m.previousElementSibling;p;p=p.previousElementSibling)if(p.classList.contains('user'))return p};
  const api=()=>window.SSCPC_CHAT;
  let chatId=Date.now();

  function decorate(m){
    if(m.cp||$('.sb-streaming',m))return;
    const user=m.classList.contains('user'),q=user?m:prevUser(m);
    if(!q)return;                                   /* the greeting needs no toolbar */
    m.cp=true;const bar=el('div','cp-bar');
    const again=(t,send)=>{if(api().busy())return;api().rewind(q);if(send)api().ask(t);else{const i=$('#sb-in');i.value=t;i.focus()}};
    if(user)bar.append(
      btn('✎','Edit question',()=>again(text(m),false)),btn('⧉','Copy question',b=>copy(text(m),b)),
      btn('↻','Resend question',()=>again(text(m),true)),btn('🗑','Delete this and later messages',()=>{if(!api().busy()){api().rewind(m);save()}}));
    else{
      const send=(v,b)=>{fetch('/api/chat',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({feedback:v,q:text(q),a:text(m).slice(0,800)})}).then(r=>flash(b,r.ok?'Thanks!':'Not sent'),()=>flash(b,'Not sent'))};
      bar.append(btn('⧉','Copy answer',b=>copy(text(m),b)),btn('↻','Regenerate answer',()=>again(text(q),true)),
        btn('👍','Good answer',b=>send('up',b)),btn('👎','Bad answer',b=>send('down',b)),
        btn('↗','Share answer',b=>{const t=text(m);navigator.share?navigator.share({text:t}).catch(()=>{}):copy(t,b)}));
      if(window.speechSynthesis)bar.append(btn('🔊','Read aloud',b=>{
        if(b.on){speechSynthesis.cancel();b.on=false;b.textContent='🔊';return}
        speechSynthesis.cancel();const parts=text(m).match(/[^.!?\n]+[.!?]?/g)||[];
        parts.forEach((p,n)=>{const u=new SpeechSynthesisUtterance(p);u.lang=/[\u0D80-\u0DFF]/.test(p)?'si-LK':'en-GB';if(n===parts.length-1)u.onend=()=>{b.on=false;b.textContent='🔊'};speechSynthesis.speak(u)});
        b.on=true;b.textContent='⏹'}));
      bar.append(btn('☆','Save answer',b=>{keep('cp-saved',[{q:text(q),a:text(m)}].concat(load('cp-saved')).slice(0,50));flash(b,'Saved')}),
        btn('⚑','Report a problem (opens email)',()=>{location.href='mailto:sylvestrian.photography@gmail.com?subject=Chatbot%20report&body='+encodeURIComponent('Question: '+text(q)+'\n\nAnswer: '+text(m).slice(0,900)+'\n\nWhat is wrong: ')}));
    }
    m.appendChild(bar);const l=m.parentElement;if(!$('.cp-welcome',l)&&l.scrollHeight-l.scrollTop-l.clientHeight<120)l.scrollTop=l.scrollHeight;
  }

  function save(){
    const msgs=[...document.querySelectorAll('#sb-log .sb-msg')].filter(m=>!$('.sb-streaming',m)&&(m.classList.contains('user')||prevUser(m))).map(m=>[m.classList.contains('user')?'user':'bot',text(m)]);
    const all=load('cp-chats'),old=all.find(c=>c.id===chatId),rest=all.filter(c=>c.id!==chatId);
    if(msgs.length)rest.unshift({id:chatId,name:old?old.name:msgs[0][1].slice(0,48),msgs});
    keep('cp-chats',rest.slice(0,20));
  }

  function welcome(log){
    const w=el('div','cp-welcome');
    w.append(el('h4','','Welcome to SSCK Photography AI'),el('p','','Your photography companion. Explore techniques, discover technology, understand equipment and stay connected with the world of photography.'));
    ['What are the latest camera releases?','Teach me the exposure triangle','Best settings for wildlife photography?','Compare Canon and Sony cameras','How do I improve my photography?','Latest photography news','Explain aperture in Sinhala'].forEach(q=>{const b=el('button','',q);b.type='button';b.onclick=()=>api().ask(q);w.appendChild(b)});
    log.prepend(w);[60,400,1000].forEach(d=>setTimeout(()=>log.scrollTop=0,d));document.addEventListener('click',e=>{if(e.target.closest('.sb-ai'))setTimeout(()=>{if(w.isConnected)log.scrollTop=0},500)});
  }

  function panel(box){
    let p=$('.cp-panel',box);if(p)return p.remove();
    p=el('div','cp-panel');box.appendChild(p);
    const search=el('input');search.placeholder='Search chats and saved answers';search.setAttribute('aria-label',search.placeholder);
    const list=el('div');
    p.append(btn('＋ New chat','New chat',()=>{if(api().busy())return;api().reset();chatId=Date.now();p.remove()}),search,list);
    const draw=()=>{
      const f=search.value.toLowerCase();list.textContent='';list.append(el('h5','','Chats'));
      load('cp-chats').filter(c=>JSON.stringify(c).toLowerCase().includes(f)).forEach(c=>{
        const r=el('div','cp-row'),o=el('button','',c.name);o.onclick=()=>{if(api().busy())return;api().reset();chatId=c.id;api().restore(c.msgs);p.remove()};
        r.append(o,btn('✎','Rename',()=>{const n=prompt('Rename chat',c.name);if(n){keep('cp-chats',load('cp-chats').map(x=>x.id===c.id?{...x,name:n}:x));draw()}}),
          btn('🗑','Delete',()=>{if(confirm('Delete this chat?')){keep('cp-chats',load('cp-chats').filter(x=>x.id!==c.id));draw()}}));
        list.appendChild(r)});
      list.append(el('h5','','Saved answers'));
      load('cp-saved').forEach((s,n)=>{if(!(s.q+s.a).toLowerCase().includes(f))return;const d=el('details');d.append(el('summary','',s.q),el('p','',s.a),btn('Remove','Remove saved answer',()=>{const a=load('cp-saved');a.splice(n,1);keep('cp-saved',a);draw()}));list.appendChild(d)});
    };
    search.oninput=draw;draw();
  }

  function setup(){
    const log=$('#sb-log');if(!log||!api())return false;
    const box=log.parentElement;
    const t=$('.sb-title',box);if(t){t.querySelector('strong').textContent='SSCK Photography AI';t.querySelector('span').textContent='Beyond the Frame'}
    const tools=$('.sb-tools',box);if(tools){const h=btn('☰','Chats and saved answers',()=>panel(box));h.classList.add('sb-ico');tools.prepend(h)}
    let timer;
    const run=()=>{
      const asked=!!$('.sb-msg.user',log),w=$('.cp-welcome',log);
      if(asked&&w)w.remove();else if(!asked&&!w)welcome(log);
      log.querySelectorAll('.sb-msg').forEach(decorate);
      clearTimeout(timer);if(asked&&!$('.sb-streaming',log))timer=setTimeout(save,500);
    };
    /* the quick chips under the log shrink it; keep the newest toolbar in view */
    if(window.ResizeObserver)new ResizeObserver(()=>{if($('.sb-msg.user',log)&&log.scrollHeight-log.scrollTop-log.clientHeight<140)log.scrollTop=log.scrollHeight}).observe(log);
    new MutationObserver(run).observe(log,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});run();
    return true;
  }
  if(!setup()){const o=new MutationObserver(()=>{if(setup())o.disconnect()});o.observe(document.body,{childList:true,subtree:true})}
})();
