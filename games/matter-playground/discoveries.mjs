// A curated, reachable set of simulated phenomena. No new chemistry is introduced.
export const RECIPES=Object.freeze([
  ['boil','상태 변화','💧','물의 끓음','물을 데워 보세요.','물 → 수증기'],
  ['freeze','상태 변화','🧊','물이 얼다','물을 충분히 차갑게 해 보세요.','물 → 얼음'],
  ['melt','상태 변화','💦','얼음이 녹다','얼음의 온도를 높여 보세요.','얼음 → 물'],
  ['condense','상태 변화','☁️','다시 물방울로','수증기를 차가운 곳에서 관찰해 보세요.','수증기 → 물 또는 구름'],
  ['brine_dissolve','물질 변화','🧂','사라진 소금','물과 소금을 함께 놓아 보세요.','물 + 소금 → 소금물'],
  ['brine_evap','물질 변화','💎','소금 되찾기','소금물에서 물이 사라지면 무엇이 남을까요?','소금물 → 소금 + 수증기'],
  ['sand_glass','물질 변화','🔷','모래에서 유리로','모래를 뜨겁게 데우거나 뜨거운 용암과 만나게 해 보세요.','모래 → 유리 (놀이용 모형)'],
  ['obsidian','물질 변화','🪨','검은 화산 유리','용암이 물을 만나면 어떻게 될까요?','용암 + 물 → 흑요석 + 수증기'],
  ['lava_stone','물질 변화','🌋','굳어지는 용암','용암이 식을 때 무엇이 될까요?','용암 → 돌'],
  ['rust','물질 변화','🟤','녹스는 철','철을 물과 함께 오래 관찰해 보세요.','철 → 녹 (물과 산소의 영향)'],
  ['bronze','물질 변화','🟠','청동의 탄생','모형 속 구리와 주석의 변화를 관찰해 보세요.','구리 + 주석 → 청동 (가열)'],
  ['sandstone','물질 변화','🏜️','겹겹이 쌓인 모래','모래를 두껍게 쌓고 기다려 보세요.','모래 → 사암 (압축 모형)'],
  ['bulb_light','에너지','💡','불을 밝히다','구리선과 전구를 연결해 보세요.','전하가 전구에 도달'],
  ['germinate','생명과 환경','🌱','첫 새싹','씨앗 곁에 흙과 물을 놓아 보세요.','씨앗 → 새싹'],
  ['plant_grow','생명과 환경','🌿','풀의 성장','풀이 자랄 수 있는 환경을 만들어 보세요.','풀의 새로운 성장'],
  ['tree','생명과 환경','🌳','새싹에서 나무로','새싹이 자라는 모습을 관찰해 보세요.','새싹 → 나무'],
  ['vine_grow','생명과 환경','🍃','뻗어가는 덩굴','덩굴 곁에 타고 오를 곳을 만들어 보세요.','덩굴의 성장'],
  ['algae_grow','생명과 환경','🟢','물속 작은 생명','물과 빛이 있는 곳에 조류를 놓아 보세요.','조류의 증가'],
  ['krill_graze','생명과 환경','🦐','먹이 사슬의 시작','물속에서 크릴이 무엇을 먹는지 관찰해 보세요.','크릴이 조류를 먹음'],
  ['ciliate_hunt','생명과 환경','🔬','작은 사냥꾼','섬모충과 크릴이 만나는 모습을 관찰해 보세요.','섬모충이 크릴을 먹음'],
  ['decompose','생명과 환경','♻️','자연의 재활용','물속 생물이 죽은 뒤 분해균의 변화를 관찰해 보세요.','분해균이 죽은 생물을 분해']
].map(([id,category,icon,title,hint,result])=>Object.freeze({id,category,icon,title,hint,result})));
const byId=new Map(RECIPES.map(recipe=>[recipe.id,recipe]));
export const discoveryId=id=>'matter_playground.discovery_'+id;
export function createJournal({read=()=>[],report=()=>false,current=()=>true,changed=()=>{}}={}){
  const local=new Set(),known=new Set(),reported=new Set();
  let invalid=false;
  const active=()=>!invalid&&current();
  function invalidate(){
    if(!invalid){invalid=true;local.clear();known.clear();reported.clear();changed([]);}
  }
  function sync(){
    if(!active()){invalidate();return false;}
    for(const id of read()||[])if(byId.has(id))known.add(id);
    for(const id of local){
      if(!active()){invalidate();return false;}
      if(!known.has(id)&&!reported.has(id)&&report(id)===true)reported.add(id);
    }
    return true;
  }
  function discovered(){return RECIPES.filter(r=>known.has(r.id)||local.has(r.id));}
  function receive(ids){
    if(!active()){invalidate();return [];}
    const candidates=[...new Set(ids||[])].filter(id=>byId.has(id)&&!local.has(id)&&!known.has(id));
    if(!candidates.length)return [];
    sync();const newly=[];
    for(const id of candidates){
      if(!byId.has(id)||local.has(id)||known.has(id))continue;
      local.add(id);newly.push(byId.get(id));
    }
    sync();
    if(newly.length)changed(newly);
    return newly;
  }
  return Object.freeze({receive,sync,discovered,invalidate,active});
}

// Same-origin parent owns achievement data (including logged-in and guest accounts).
// Direct URL play is deliberately session-only; it cannot award another student's progress.
export function mountDiscoveries({grid,win=window,doc=document}){
  const $=id=>doc.getElementById(id),button=$('discoveries'),dialog=$('discovery-dialog'),
    list=$('discovery-list'),counter=$('discovery-count'),bar=$('discovery-meter'),
    status=$('discovery-status'),note=$('discovery-note');
  let parent=null;
  try{if(win.parent!==win&&win.parent.location.origin===win.location.origin)parent=win.parent;}catch{}
  const owner=()=>{
    try{const a=parent?.KidscadeAccount?.account;
      return a?.role==='student'?JSON.stringify([a.classCode,a.loginId]):a?.role||'anonymous';
    }catch{return 'unavailable';}
  };
  const initialOwner=owner();
  const definitions=()=>parent?.KidscadeAchievements;
  const read=()=>{try{
    const items=definitions()?.getGameProgress?.('matter_playground')?.items||[];
    return items.filter(i=>i.unlocked&&i.id.startsWith('matter_playground.discovery_'))
      .map(i=>i.id.slice('matter_playground.discovery_'.length));
  }catch{return [];}};
  const report=id=>{
    try{
      if(!parent||owner()!==initialOwner||!definitions()?.getDefinition?.(discoveryId(id))?.enabled)return false;
      return win.KidscadeGame?.milestone?.('reaction_discovered',{uniqueKey:id,sourceAccount:initialOwner})===true;
    }catch{return false;}
  };
  const journal=createJournal({read,report,current:()=>!parent||owner()===initialOwner,
    changed:newly=>{
      render();
      if(newly.length)status.textContent='새 발견 '+newly.map(r=>r.title).join(' · ');
    }});
  function element(tag,text,className){
    const e=doc.createElement(tag);if(text)e.textContent=text;if(className)e.className=className;return e;
  }
  function render(){
    const found=new Set(journal.discovered().map(r=>r.id)),count=found.size;
    button.textContent='과학 도감 '+count+'/'+RECIPES.length;
    counter.textContent=count+' / '+RECIPES.length;
    bar.max=RECIPES.length;bar.value=count;
    note.textContent=!journal.active()?'계정이 바뀌었어요. 게임을 다시 열어 발견 기록을 이어가세요.':
      parent?'실제로 일어난 반응이 도감과 업적에 기록돼요. 같은 반응은 한 번만 인정해요.':
      '직접 주소로 열면 이 실험 동안만 발견을 표시해요. 키즈케이드 로비에서 게임을 열면 업적에 기록됩니다.';
    if(!dialog.open)return;
    list.replaceChildren();
    for(const category of new Set(RECIPES.map(r=>r.category))){
      const section=element('section','','discovery-section');
      section.append(element('h3',category));
      const cards=element('div','','discovery-cards');
      for(const r of RECIPES.filter(r=>r.category===category)){
        const done=found.has(r.id),card=element('article','',done?'discovery-card found':'discovery-card locked');
        card.append(element('span',done?r.icon:'?', 'discovery-icon'),
          element('strong',done?r.title:'미발견'),element('p',done?r.result:r.hint),
          element('small',done?'발견 완료':'관찰 힌트'));
        cards.append(card);
      }
      section.append(cards);list.append(section);
    }
  }
  function refresh(){journal.sync();render();}
  function accountChanged(){if(!journal.active()){journal.invalidate();grid.drainDiscoveries();status.textContent='계정이 변경되어 이전 실험의 업적 기록을 중지했어요.';}refresh();}
  button.addEventListener('click',()=>{dialog.showModal();refresh();});
  if(parent){
    parent.document.addEventListener('kidscade:achievements-changed',refresh);
    parent.document.addEventListener('kidscade:achievement-catalog-ready',refresh);
    parent.document.addEventListener('kidscade:account-changed',accountChanged);
    win.addEventListener('pagehide',()=>{
      parent.document.removeEventListener('kidscade:achievements-changed',refresh);
      parent.document.removeEventListener('kidscade:achievement-catalog-ready',refresh);
      parent.document.removeEventListener('kidscade:account-changed',accountChanged);
    },{once:true});
  }
  let lastSync=0;
  refresh();
  return Object.freeze({poll(now=win.performance.now()){
    const ids=grid.drainDiscoveries();if(ids.length)journal.receive(ids);
    // Cloud restore does not always emit an achievements event. Check occasionally;
    // never rebuild the dialog on every simulation frame.
    if(now-lastSync>=1500){
      lastSync=now;
      const count=journal.discovered().length,active=journal.active();
      journal.sync();
      if(count!==journal.discovered().length||active!==journal.active())render();
    }
  },journal});
}
