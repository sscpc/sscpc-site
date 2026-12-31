/* Confirm box whose button names the action. hold:true = press and hold for 1 second. */
function ask(title,detail,verb,hold){
  return new Promise(done=>{
    const d=document.createElement('dialog');d.className='ask';
    d.innerHTML='<style>.ask{margin:auto;max-width:22rem;padding:24px;border:1px solid #2a4a6b;border-radius:16px;background:#08182b;color:#f4f1e4;font:14px/1.6 system-ui}.ask::backdrop{background:rgba(0,0,0,.6)}.ask h3{margin:0 0 8px}.ask div{display:flex;gap:8px;justify-content:flex-end;margin-top:16px}.ask button{min-height:44px;padding:12px 24px;border-radius:8px;border:1px solid #2a4a6b;background:none;color:inherit;cursor:pointer;touch-action:none}.ask .go{background:linear-gradient(#e5484d,#e5484d) 0 0/100% 100% no-repeat #7a2326;border:0;color:#fff}.ask .hold{background-size:0 100%}.ask .hold.on{background-size:100% 100%;transition:background-size 1s linear}</style><h3></h3><p></p><div><button class="no">Cancel</button><button class="go"></button></div>';
    d.querySelector('h3').textContent=title;d.querySelector('p').textContent=detail;
    const go=d.querySelector('.go'),no=d.querySelector('.no');go.textContent=hold?'Hold to '+verb.toLowerCase():verb;
    let t;const end=ok=>{clearTimeout(t);d.close();d.remove();done(ok)};
    no.onclick=()=>end(false);d.oncancel=e=>{e.preventDefault();end(false)};
    if(hold){
      go.classList.add('hold');
      const start=()=>{clearTimeout(t);go.classList.add('on');t=setTimeout(()=>end(true),1000)},stop=()=>{clearTimeout(t);go.classList.remove('on')};
      go.onpointerdown=start;go.onpointerup=go.onpointerleave=go.onpointercancel=stop;
      go.onkeydown=e=>{if((e.key===' '||e.key==='Enter')){e.preventDefault();if(!e.repeat)start()}};go.onkeyup=go.onblur=stop;
    }else go.onclick=()=>end(true);
    document.body.appendChild(d);d.showModal();no.focus();
  });
}
