/* "AI Questions" section: what visitors asked the assistant in the last 30 days. */
(function(){
  if(typeof TABS==='undefined')return;
  NEED.aichat='inbox:read';IC.aichat='✦';
  const node=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};   /* textContent only: visitor text is never run as HTML */
  function view(){
    const box=node('div');box.style.color='#e8eefc';const bar=node('div'),search=node('input','in'),list=node('div'),info=node('p','', 'Loading…');
    let rows=[];
    box.className='aiq';
    search.placeholder='Search questions';
    const draw=()=>{
      const f=search.value.toLowerCase(),show=rows.filter(r=>r.q.toLowerCase().includes(f));
      list.textContent='';info.textContent=show.length+' question'+(show.length===1?'':'s')+' · last 30 days · no names are stored';
      show.forEach(r=>{const c=node('div');c.style.cssText='background:#fff;color:#0d1330;border-radius:12px;padding:12px 16px;margin:8px 0';
        const d=node('div','',new Date(r.at).toLocaleString('en-GB',{timeZone:'Asia/Colombo'}));d.style.cssText='font-size:.72rem;opacity:.6';
        const q=node('div','',r.q);q.style.overflowWrap='anywhere';c.append(d,q);list.appendChild(c)});
    };
    const load=async()=>{const r=await SSCPC_AUTH.admin('chats.list').catch(()=>null);
      if(!r||!r.ok){info.textContent=(r&&r.message)||'Could not load the questions.';return}
      rows=r.questions;draw()};
    const button=(t,fn)=>{const b=node('button','chip',t);b.type='button';b.style.cssText='color:#e8eefc;margin-right:8px';b.onclick=fn;return b};
    bar.append(button('Refresh',load));
    if(SSCPC_AUTH.can('inbox:write'))bar.append(button('Delete all',async()=>{if(await ask('Delete all questions?','This cannot be undone.','Delete questions',true)){await SSCPC_AUTH.admin('chats.clear');load()}}));
    search.oninput=draw;search.style.cssText='width:100%;margin:8px 0';
    box.append(bar,search,info,list);load();return box;
  }
  const at=TABS.findIndex(t=>t[0]==='inbox');TABS.splice(at+1,0,['aichat','AI Questions',view]);
})();
