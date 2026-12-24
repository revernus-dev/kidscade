(() => {
  'use strict';
  const root=window;
  if(root.parent===root)return;
  let active=null;
  function owner(){
    try {
      const a=root.parent.KidscadeAccount?.account;
      return JSON.stringify([a?.role||'guest',a?.loginId||'']);
    } catch (_) { return null; }
  }
  function clear(){active?.panel.remove();active=null;}
  function begin(node){
    clear();
    const account=owner();
    if(!node||account===null)return undefined;
    const token=root.crypto?.randomUUID?.() || Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
    const panel=document.createElement('section');
    panel.className='kr-awards';panel.hidden=true;
    panel.setAttribute('aria-label','이번 도전의 성취');panel.setAttribute('aria-live','polite');
    node.appendChild(panel);
    active={token,panel,account,seen:new Set()};
    return token;
  }
  function row(key,kicker,title,icon,item){
    const a=active;
    if(a.seen.has(key))return;
    a.seen.add(key);
    const card=document.createElement('div');card.className='kr-award'+(item?' kr-award-item':'');
    const art=document.createElement('span');art.className='kr-award-icon';art.textContent=icon;
    const text=document.createElement('div'),label=document.createElement('small'),name=document.createElement('strong');
    label.textContent=kicker;name.textContent=title;text.append(label,name);
    card.append(art,text);a.panel.appendChild(card);a.panel.hidden=false;
    // Preview only when the existing renderer is ready; never write an outfit.
    if(item){
      try{
        const api=root.KidscadeAvatarV4 || root.parent.KidscadeAvatarV4;
        if(!api?.ready)return;
        const code=root.parent.KidscadeStorage?.getRaw?.('avatarV4',null);
        const parts=Array.from(api.decode(code)||api.blank());
        if(!Number.isInteger(item.slot)||!Number.isInteger(item.option)||item.slot<0||item.slot>=parts.length)return;
        parts[item.slot]=item.option;
        const encoded=api.encode(parts),src=encoded&&api.frame(encoded,'stand',0);
        if(!src)return;
        const img=document.createElement('img');img.alt='해금 아이템 착용 예시';img.src=src;art.replaceChildren(img);
      }catch(_){}
    }
  }
  root.addEventListener('message',e=>{
    if(e.source!==root.parent||e.origin!==root.location.origin)return;
    const d=e.data;
    if(d?.type==='kidscade:result-awards-clear'){clear();return;}
    if(d?.type!=='kidscade:result-awards'||!active||d.token!==active.token)return;
    if(owner()!==active.account){clear();return;}
    if(!active.panel.isConnected||active.panel.closest('.hidden'))return;
    for(const a of Array.isArray(d.unlocked)?d.unlocked:[]){
      if(typeof a?.id==='string'&&typeof a.title==='string')row(a.id,'새 업적 달성',a.title,a.icon||'🏆');
    }
    if(typeof d.item?.label==='string')row('item:'+d.item.slot+':'+d.item.option,'캐릭터 아이템 해금 조건 달성',d.item.label,'✦',d.item);
  });
  root.KidscadeResultAwards=Object.freeze({begin,clear});
})();
