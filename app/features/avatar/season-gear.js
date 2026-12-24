(() => {
  const host=window.parent;
  if(host===window)return;
  let owner;
  try{owner=host.KidscadeAccount?.account;}catch{return;}
  if(owner?.role!=='student')return;
  const login=owner.loginId;
  const headers={'x-kidscade-login':login,'content-type':'application/json'};
  let timer,version=0,dialog;
  function valid(){
    return host.KidscadeAccount?.account?.loginId===login && host.KidscadeAccount.account.role==='student';
  }
  function apply(value){
    clearTimeout(timer);
    window.KidscadeSeasonGear=value;
    document.dispatchEvent(new CustomEvent('kidscade:season-gear'));
  }
  let sceneTimer,sceneVersion=0;
  function showScene(scene){
    const stamp=++sceneVersion;
    clearTimeout(sceneTimer);
    const doll=document.querySelector?.('.doll');
    if(!doll)return;
    if(!scene){doll.style.background='';delete doll.dataset.landscape;return}
    import('../../platform/season-shop.js').then(mod=>{
      if(stamp!==sceneVersion||!valid())return;
      mod.paintScene(doll,scene);
      host.document.dispatchEvent(new host.CustomEvent('kidscade:scene-change',{detail:scene}));
    }).catch(()=>{});
  }
  function update(data){
    if(!valid())return reset();
    const item=data.items.find(i=>i.worn&&i.tile==null);
    const scene=data.items.find(i=>i.worn&&i.tile!=null);
    showScene(scene);
    if(scene?.expires){
      const end=Date.now()+scene.expires-data.now;
      const checkScene=()=>{
        const left=end-Date.now();
        if(left>0)sceneTimer=setTimeout(checkScene,Math.min(left,2147483647));
        else{showScene(null);dialog?.close();refresh()}
      };
      checkScene();
    }
    const button=document.getElementById('seasonGear');
    if(button){
      button.hidden=false;
      button.textContent=scene?'배경 · 시즌 상점':'시즌 상점';
      button.title=item?item.name+' · '+(item.expires?Math.max(1,Math.ceil((item.expires-data.now)/86400000))+'일 남음':'영구'):'시즌 장식 구매 및 착용';
    }
    const balance=document.getElementById('spBalance');
    if(balance){balance.hidden=!Number.isFinite(data.balance);balance.textContent=Number.isFinite(data.balance)?data.balance.toLocaleString('ko-KR')+' SP':'';}
    apply(item?{id:item.id,theme:item.theme}:null);
    if(item?.expires){
      const end=Date.now()+item.expires-data.now;
      const check=()=>{
        const left=end-Date.now();
        if(left>0)timer=setTimeout(check,Math.min(left,2147483647));
        else{
          apply(null);
          if(button)button.title='시즌 장식 구매 및 착용';
          dialog?.close();
        }
      };
      check();
    }
  }
  function reset(){
    ++version;
    showScene(null);
    apply(null);
    dialog?.close();
    const button=document.getElementById('seasonGear');
    if(button)button.hidden=true;
    const balance=document.getElementById('spBalance');
    if(balance){balance.hidden=true;balance.textContent='';}
  }
  async function refresh(){
    const v=++version;
    try{
      const res=await fetch('/api/account/game-records/shop',{headers:{...headers,'x-kidscade-outfit':'1'},cache:'no-store'});
      const data=await res.json();
      if(v===version&&res.ok&&data.ok)update(data);
    }catch{/* Optional decorations never block the base avatar. */}
  }
  const button=document.getElementById('seasonGear');
  if(button)button.onclick=async()=>{
    if(!valid()||dialog?.open)return;
    dialog=document.createElement('dialog');
    dialog.style.cssText='box-sizing:border-box;width:min(1160px,96vw);max-height:94dvh;overflow:auto;border:1px solid #b8a9d8;border-radius:14px;background:#fff9ec;color:#202e50;padding:0;box-shadow:0 16px 55px #102d2840';
    dialog.innerHTML='<header style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:4px 16px;background:#202e50;color:white;border-bottom:1px solid #ffffff30"><h2 style="font-size:19px;margin:0;color:white">시즌 상점</h2><button type="button" aria-label="시즌 상점 닫기" style="min-width:44px;min-height:44px;font-size:22px;background:#36476c;color:white;border:0;border-radius:10px">×</button></header><section></section>';
    const panel=dialog;
    panel.querySelector('button').onclick=()=>panel.close();
    panel.onclose=()=>{panel.remove();if(valid())refresh();};
    document.body.append(panel);
    panel.showModal();
    try{
      const mod=await import('../../platform/season-shop.js');
      if(panel.open&&valid())await mod.openShop(panel.querySelector('section'),headers,{},update);
    }catch{panel.querySelector('section').textContent='장식을 불러오지 못했어요.';}
  };
  function changed(){if(!valid())reset();}
  host.document.addEventListener('kidscade:account-changed',changed);
  window.addEventListener('pagehide',()=>{
    host.document.removeEventListener('kidscade:account-changed',changed);
    reset();
  },{once:true});
  refresh();
})();
