let loading;
function runtime(){
  if(window.KidscadeAvatarV4)return Promise.resolve(window.KidscadeAvatarV4);
  return loading ||= new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src='/app/features/avatar/avatar-v4-runtime.js';
    const fail=()=>{clearTimeout(timer);script.onload=script.onerror=null;script.remove();loading=null;reject(Error('V4 runtime unavailable'));};
    const timer=setTimeout(fail,10000);
    script.onload=()=>{if(!window.KidscadeAvatarV4)return fail();clearTimeout(timer);resolve(window.KidscadeAvatarV4);};
    script.onerror=fail;
    document.head.append(script);
  });
}

// Inset each atlas cell slightly so adjacent scenes never bleed into the frame.
export async function paintScene(box,scene){
  if(!box)return;
  const n=scene?.tile;
  if(box.dataset&&document.getElementById&&box.tagName!=='SPAN'){
    box.dataset.landscape=String(n);
    if(!document.getElementById('kc-scene-motion')){
      const style=document.createElement('style');
      style.id='kc-scene-motion';
      style.textContent=`
      @media(prefers-reduced-motion:no-preference){
        [data-landscape]:is([data-landscape="3"],[data-landscape="5"],[data-landscape="6"],[data-landscape="7"],[data-landscape="8"],[data-landscape="10"],[data-landscape="11"],[data-landscape="13"])::after{
          content:"";position:absolute;inset:0;pointer-events:none;border-radius:inherit;
          background-image:radial-gradient(circle at 18% 23%,var(--flake,#fff) 1px,transparent 2px),radial-gradient(circle at 76% 68%,var(--flake,#fff) 1px,transparent 1.8px);
          background-size:73px 83px;opacity:.7;animation:kc-drift 6s linear infinite;
        }
        [data-landscape="3"]{--flake:#ffc3dd}
        [data-landscape="5"]::after{animation-duration:1s!important}
        [data-landscape="6"]{--flake:#ffe181}
        [data-landscape="6"]::after,[data-landscape="7"]::after,[data-landscape="13"]::after{animation-direction:reverse!important}
        @keyframes kc-drift{to{background-position:0 83px}}
      }`;
      document.head.append(style);
    }
  }
  // Original CSS landscapes outside the 4 × 4 image atlas.
  if(n===16 || n===17){
    const dawn=n===16;
    box.style.background=[
      'radial-gradient(ellipse 85% 39% at 82% 104%, '+(dawn?'#588c79':'#242859')+' 99%, transparent 100%)',
      'radial-gradient(ellipse 85% 42% at 12% 95%, '+(dawn?'#91b58e':'#485995')+' 99%, transparent 100%)',
      'radial-gradient(circle at 74% 24%, #fff5ca 0 9%, transparent 9.6%)',
      dawn?'linear-gradient(#f79c96,#ffdfb1 58%,#f7b899)':'linear-gradient(#172556,#654d9b 55%,#ffb4bd)'
    ].join(',');
    return;
  }
  if(!Number.isInteger(n)||n<0||n>15){box.style.background='';return}
  const pos=i=>100*(i*104+2)/316+'%';
  box.style.background="url('/app/features/avatar/scenes.png') "+pos(n%4)+' '+pos(Math.floor(n/4))+' / 416% 416% no-repeat';
}

export async function portrait(host,item,theme,scene){
  const box=document.createElement('div');
  box.style.cssText='position:relative;width:164px;height:164px;margin:8px auto;border-radius:50%;background:radial-gradient(#f6f9ed,#b7d4bd)';
  if(scene){paintScene(box,scene);box.style.borderRadius='10px'}
  host.replaceChildren(box);
  try{
    const api=await runtime();
    await api.init();
    if(!box.isConnected)return;
    const canvas=document.createElement('canvas');
    canvas.width=688;canvas.height=1080;
    canvas.setAttribute('aria-label','내 V4 프로필');
    canvas.style.cssText='width:104px;height:164px;margin:auto;display:block';
    const code=window.KidscadeStorage?.getRaw?.('avatarV4',null)||window.parent?.KidscadeStorage?.getRaw?.('avatarV4',null);
    const pose=api.motionPose('stand',0);
    if(item)pose.seasonGear={id:item,theme};
    api.render(canvas.getContext('2d'),api.decode(code)||api.blank(),pose,false);
    box.append(canvas);
  }catch{
    if(!box.isConnected)return;
    const retry=document.createElement('button');
    retry.type='button';retry.textContent='미리보기 다시 불러오기';
    retry.onclick=()=>portrait(host,item,theme,scene);
    box.replaceChildren(retry);
  }
}

const shopCss=`
.kc-season-shop{container-type:inline-size;background:#fff9ec;color:#202d4e;font:600 14px/1.45 "Malgun Gothic",system-ui,sans-serif;text-align:left;word-break:keep-all;overflow-wrap:anywhere;--navy:#202e50;--line:#ded4c3;--accent:#5740b3}
.kc-season-shop *{box-sizing:border-box}
.kc-season-shop button{font:inherit;cursor:pointer;border:0;background:none;color:inherit;min-width:0;min-height:44px;border-radius:9px;padding:6px 10px;box-shadow:none;letter-spacing:normal;transform:none}
.kc-season-shop button:focus-visible{outline:3px solid #1688d2;outline-offset:2px}
.kc-season-shop .ss-bar{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px 12px;background:var(--navy);color:#fff;padding:13px 20px}
.kc-season-shop .ss-season{font-size:18px;font-weight:900}
.kc-season-shop .ss-date{color:#cddaff;font-size:12px;margin-left:10px;display:inline-block}
.kc-season-shop .ss-wallet{display:flex;align-items:center;gap:8px;color:#ffe089;font-size:17px;font-weight:900;font-variant-numeric:tabular-nums;background:#101d39;padding:6px 14px;border-radius:18px}
.kc-season-shop .ss-wallet:before{content:"✦";display:grid;place-items:center;background:#ffd257;color:#a45400;width:21px;height:21px;box-shadow:inset 0 0 0 2px #ffed9b,0 2px #cc761b;border-radius:50%;font-size:14px}
.kc-season-shop .ss-layout{display:grid;grid-template-columns:minmax(0,34%) minmax(0,1fr);gap:22px;padding:20px}
.kc-season-shop .ss-preview{align-self:start;min-width:0;background:#fff;border:1px solid var(--line);box-shadow:0 3px #e4daca;border-radius:15px;padding:12px}
.kc-season-shop .ss-stage>div{width:min(100%,40dvh,372px)!important;height:auto!important;aspect-ratio:1;margin:0 auto!important;border-radius:10px!important;overflow:hidden}
.kc-season-shop .ss-stage canvas{width:auto!important;height:97%!important;position:relative;top:1%;filter:drop-shadow(0 3px 1px #1b193948)}
.kc-season-shop .ss-detail{padding:12px 3px 0}
.kc-season-shop .ss-name{display:block;font-size:21px;font-weight:900;line-height:1.3;margin:4px 0}
.kc-season-shop .ss-info{color:#53617a;font-size:13px;margin-bottom:9px}
.kc-season-shop .ss-buy{width:100%;font-weight:900;font-size:16px;color:white;background:var(--accent);box-shadow:0 3px #352681}
.kc-season-shop .ss-buy:hover:not(:disabled){background:#493099}
.kc-season-shop .ss-tabs button[aria-pressed=true]:hover:not(:disabled){background:var(--navy)}
.kc-season-shop .ss-buy:disabled{background:#e5e6ec;color:#505873;box-shadow:none;cursor:default;opacity:1}
.kc-season-shop .ss-reset{display:block;margin:5px auto 0;font-size:13px;color:#5a6080}
.kc-season-shop .ss-tabs{display:flex;gap:5px;border-bottom:2px solid var(--line);padding-bottom:8px}
.kc-season-shop .ss-tabs button{flex:1;color:#535973;font-size:15px}
.kc-season-shop .ss-tabs button[aria-pressed=true]{color:#fff;background:var(--navy)}
.kc-season-shop .ss-tools{display:flex;align-items:center;justify-content:space-between;color:#64667c;font-size:13px}
.kc-season-shop .ss-tools button[aria-pressed=true]{color:var(--accent);background:#ece6ff}
.kc-season-shop .ss-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;align-content:start;max-height:clamp(260px,57dvh,600px);overflow:auto;padding:5px 6px 9px;overscroll-behavior:contain;scrollbar-width:thin}
.kc-season-shop [data-rank]{--rim:#aebacc;--tone:#475878}
.kc-season-shop [data-rank="고급"]{--rim:#56b28a;--tone:#12664e}
.kc-season-shop [data-rank="희귀"]{--rim:#609fe8;--tone:#1c59aa}
.kc-season-shop [data-rank="영웅"]{--rim:#ad87ef;--tone:#7437ad}
.kc-season-shop [data-rank="전설"]{--rim:#efb83f;--tone:#965000}
.kc-season-shop [data-rank="시즌"]{--rim:#ed8388;--tone:#ad3046}
.kc-season-shop [data-rank="업적"]{--rim:#ce9057;--tone:#88431e}
.kc-season-shop .ss-card{position:relative;display:flex;flex-direction:column;gap:5px;text-align:left;background:white;border:2px solid var(--rim);border-radius:12px;padding:5px 5px 9px;box-shadow:0 3px #342c5414;align-items:stretch}
.kc-season-shop .ss-card:hover{background:#f5f2ff}
.kc-season-shop .ss-card[data-selected=true]{outline:3px solid var(--accent);outline-offset:1px}
.kc-season-shop .ss-art{display:block;image-rendering:pixelated;aspect-ratio:1;width:100%;object-fit:contain;border-radius:6px;background:radial-gradient(white,#e0e6f8)}
.kc-season-shop .ss-card strong{font-size:14px;padding:0 3px;line-height:1.3}
.kc-season-shop .ss-cost{padding:0 3px;color:#555f79;font-size:12px;margin-top:auto}
.kc-season-shop .ss-rank{font-size:12px;font-weight:900;color:var(--tone);padding:0 3px}
.kc-season-shop .ss-badge{position:absolute;right:7px;top:7px;background:#18294c;color:white;border-radius:6px;font-size:12px;padding:3px 6px}
.kc-season-shop [data-worn=true] .ss-badge{background:#ffdb75;color:#402500}
.kc-season-shop .ss-error,.kc-season-shop .ss-empty{padding:16px;grid-column:1/-1}
@container(max-width:980px){.kc-season-shop .ss-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
@container(max-width:710px){
.kc-season-shop .ss-layout{display:block;padding:9px}
.kc-season-shop .ss-preview{display:grid;grid-template-columns:40% 1fr;align-items:center;gap:9px;padding:7px;margin-bottom:9px}
.kc-season-shop .ss-detail{padding:0;min-width:0}
.kc-season-shop .ss-name{font-size:16px}
.kc-season-shop .ss-info,.kc-season-shop .ss-reset{font-size:12px}
.kc-season-shop .ss-reset{margin:0;min-height:44px}
.kc-season-shop .ss-tabs button{font-size:13px;padding:4px}
.kc-season-shop .ss-bar{padding:8px 10px}
.kc-season-shop .ss-season,.kc-season-shop .ss-wallet{font-size:14px}
.kc-season-shop .ss-date{display:block;margin:0;font-size:12px}
.kc-season-shop .ss-grid{gap:10px;max-height:44dvh}
}
@container(max-width:440px){.kc-season-shop .ss-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
`;

function node(tag,cls,text){
  const el=document.createElement(tag);
  if(cls)el.className=cls;
  if(text!==undefined)el.textContent=text;
  return el;
}
function button(label,click,cls){
  const el=node('button',cls,label);el.type='button';el.onclick=click;return el;
}
function itemState(item){
  if(item.worn)return '착용 중';
  if(item.owned)return '보유 중';
  if(item.used)return '기간 만료';
  if(item.available)return item.price?'구매 가능':'보상 수령 가능';
  return item.price?'SP 부족':'목표 달성 전';
}
function itemTerm(item,now){
  if(item.expires){
    const days=Math.max(1,Math.ceil((item.expires-now)/86400000));
    return days+'일 남음 · '+new Date(item.expires).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})+' 만료';
  }
  return item.owned?'영구 소유':item.term;
}
function rank(item){
  if(item.goal||item.id==='crown')return '업적';
  if(item.price===700)return '시즌';
  return item.price>=1000?'전설':item.price>=500?'영웅':item.price>=250?'희귀':item.price?'고급':'일반';
}
export async function openShop(host,headers,profile,onChange){
  const api='/api/account/game-records/shop';
  let category='featured',busy=false,available=false,selected=null,draft={};
  const icons=new Map();
  function itemIcon(item){
    if(item.tile!=null){
      const tile=node('span','ss-art');paintScene(tile,item);return tile;
    }
    const img=node('img','ss-art');img.alt='';img.hidden=true;
    const key=item.id+':'+item.theme;
    if(!icons.has(key))icons.set(key,runtime().then(api=>{
      if(typeof api.drawSeasonIcon!=='function')return '';
      const canvas=document.createElement('canvas');canvas.width=canvas.height=96;
      try{return api.drawSeasonIcon(canvas.getContext('2d'),{id:item.id,theme:item.theme})?canvas.toDataURL('image/png'):''}
      finally{canvas.width=canvas.height=0}
    }).catch(()=> ''));
    icons.get(key).then(src=>{if(src&&img.isConnected){img.src=src;img.hidden=false}});
    return img;
  }
  function render(data){
    const root=node('div','kc-season-shop');
    host.replaceChildren(node('style',null,shopCss),root);
    const bar=node('div','ss-bar'),title=node('div','ss-season',data.title||'시즌 상점');
    if(data.seasonEnd>data.now)title.append(node('span','ss-date','시즌 종료까지 '+Math.ceil((data.seasonEnd-data.now)/86400000)+'일'));
    const wallet=node('div','ss-wallet',data.balance.toLocaleString('ko-KR')+' SP');
    wallet.title='시즌 누적 '+data.earned+' SP · 사용 '+data.spent+' SP';
    bar.append(title,wallet);
    const layout=node('div','ss-layout'),panel=node('section','ss-preview'),stage=node('div','ss-stage'),detail=node('div','ss-detail');
    detail.setAttribute('aria-live','polite');
    panel.append(stage,detail);
    const shelf=node('section'),tabs=node('div','ss-tabs'),tools=node('div','ss-tools'),grid=node('div','ss-grid');
    shelf.append(tabs,tools,grid);layout.append(panel,shelf);root.append(bar,layout);
    const scenes=data.items.some(i=>i.tile!=null);
    if(!scenes)category='gear';
    const byId=id=>data.items.find(i=>i.id===id);
    const worn=bg=>data.items.find(i=>i.worn&&(i.tile!=null)===bg);
    const choices=scenes?[['featured','✦ 추천'],['scene','배경'],['gear','장식'],['owned','보유함']]:[['gear','전체'],['owned','내 장식']];
    const buttons=new Map(),cards=new Map();
    for(const [key,label] of choices){
      const tab=button(label,()=>{category=key;available=false;list();syncSelection()});
      buttons.set(key,tab);tabs.append(tab);
    }
    const count=node('span'),toggle=button('획득 가능',()=>{
      available=!available;
      if(category==='owned')category=scenes?'featured':'gear';
      list();syncSelection();
    });
    tools.append(count,toggle);
    function syncSelection(){
      const last=byId(draft[category==='scene'?'scene':'gear']);
      const current=last||worn(category==='scene');
      preview(cards.has(current?.id)?current:null);
    }
    function preview(item){
      selected=item?.id;
      for(const [id,card] of cards){
        card.dataset.selected=String(id===selected);
        card.setAttribute('aria-pressed',card.dataset.selected);
      }
      const scene=byId(draft.scene)||worn(true),gear=byId(draft.gear)||worn(false);
      void portrait(stage,gear?.id,gear?.theme,scene);
      detail.replaceChildren();
      if(item){
        detail.dataset.rank=rank(item);
        const bg=item.tile!=null;
        const action=item.worn?'remove':item.owned?'wear':'buy';
        const label=item.worn?(bg?'사용 중':'벗기'):item.owned?(bg?'적용':'착용'):
          item.used?'기간 만료':item.available?(item.price?item.price+' SP 구매':'보상 받기'):
          item.price?(item.price-data.balance)+' SP 부족':'업적 필요';
        const buy=button(label,async()=>{
          if(busy||!buy.isConnected)return;
          if(action==='buy'&&item.price){
            const owner=window.KidscadeAccount?.account?.loginId;
            const accepted=await window.KidscadeDialog?.confirm(item.name+' · '+item.term+'\n'+item.price+' SP를 사용할까요?\n구매 후 잔액 '+(data.balance-item.price)+' SP','구매하기','시즌 상점');
            if(!accepted||busy||!buy.isConnected||owner!==window.KidscadeAccount?.account?.loginId)return;
          }
          void load({item:item.id,season:data.season,action});
        },'ss-buy');
        buy.disabled=!!(bg&&item.worn)||!(item.owned||item.available);
        detail.append(node('span','ss-rank',rank(item)+' · '+(bg?'배경':'장식')+' 미리보기'),
          node('strong','ss-name',item.name),node('div','ss-info',itemTerm(item,data.now)),buy);
      }else detail.append(node('strong','ss-name','코디 미리보기'),node('div','ss-info','상품을 선택해 보세요.'));
      detail.append(button('현재 착용 보기',()=>{
        draft={};syncSelection();
      },'ss-reset'));
    }
    function list(){
      for(const [key,tab] of buttons)tab.setAttribute('aria-pressed',String(category===key));
      toggle.setAttribute('aria-pressed',String(available));
      toggle.hidden=category==='owned'&&scenes;
      let items=data.items.filter(i=>category==='owned'?i.owned:category==='scene'?i.tile!=null:category==='gear'?i.tile==null:true);
      if(category==='featured'){
        const order=['scene-16','scene-17','scene-10','scene-11','scene-8','orbit','scene-3','scene-6','cape','scene-9'];
        const pos=i=>order.includes(i.id)?order.indexOf(i.id):order.length;
        items.sort((a,b)=>pos(a)-pos(b));
      }
      if(available)items=items.filter(i=>!i.owned&&i.available);
      count.textContent=items.length+'개 상품';
      cards.clear();grid.replaceChildren();grid.scrollTop=0;
      if(!items.length)grid.append(node('div','ss-empty',available?'지금 획득할 상품이 없어요.':'보유한 상품이 없어요.'));
      for(const item of items){
        const card=button(undefined,()=>{
          draft[item.tile!=null?'scene':'gear']=item.id;
          preview(item);
        },'ss-card');
        card.dataset.rank=rank(item);card.dataset.worn=String(!!item.worn);
        card.setAttribute('aria-label',item.name+' 미리보기 · '+itemState(item));
        card.append(itemIcon(item),node('span','ss-rank',rank(item)),node('strong',null,item.name),
          node('span','ss-cost',item.owned?itemTerm(item,data.now).split(' · ')[0]:item.used?'기간 만료':item.price?item.price+' SP':'업적 보상'));
        if(item.owned)card.append(node('span','ss-badge',item.worn?'★ 착용 중':'✓ 보유'));
        cards.set(item.id,card);grid.append(card);
      }
    }
    list();
    if(cards.has(selected))preview(byId(selected));
    else if(category==='featured'&&!worn(false))preview(worn(true));
    else syncSelection();
  }
  async function load(order){
    if(busy||!host.isConnected)return;
    busy=true;host.textContent=order?'서버에서 처리 결과 확인 중…':'상점 확인 중…';
    try{
      const res=await fetch(api,{headers,cache:'no-store',method:order?'POST':'GET',body:order?JSON.stringify(order):undefined});
      const data=await res.json();
      if(!host.isConnected)return;
      if(!res.ok||!data.ok)throw Error();
      onChange?.(data);
      if(!host.isConnected)return;
      const worn=data.items.find(i=>i.worn&&i.tile==null);
      profile.scene=data.items.find(i=>i.worn&&i.tile!=null);
      if(profile.scene&&typeof document.dispatchEvent==='function')document.dispatchEvent(new CustomEvent('kidscade:scene-change',{detail:profile.scene}));
      profile.outfit=worn?{item:worn.id,theme:worn.theme,expires:worn.expires}:null;
      if(order?.action==='remove'){delete draft.gear;selected=profile.scene?.id}
      if(order?.action==='buy')available=false;
      render(data);
    }catch{
      if(!host.isConnected)return;
      host.replaceChildren(node('style',null,shopCss));
      const root=node('div','kc-season-shop'),error=node('div','ss-error','처리 결과를 확인하지 못했어요. 잔액과 보유 장식을 다시 확인해 주세요.');
      error.append(button('상점 다시 확인',()=>void load()));root.append(error);host.append(root);
    }finally{busy=false}
  }
  await load();
}
