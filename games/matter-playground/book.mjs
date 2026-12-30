// Each entry pairs an engine event with a hint, observed outcome and optional brush.
export const chapters={
  '화산':[
    ['glass_lava','유리를 1,450℃ 이상 가열하기','녹은 유리 → 용암','lava'],
    ['stone_lava','돌을 1,300℃ 이상 가열하기','녹은 돌 → 용암','lava'],
    ['slate_lava','점판암을 1,300℃ 이상 가열하기','녹은 점판암 → 용암','lava'],
    ['sandstone_lava','사암을 1,250℃ 이상 가열하기','녹은 사암 → 용암','lava'],
    ['obsidian_lava','흑요석을 1,200℃ 이상 가열하기','녹은 흑요석 → 용암','lava'],
    ['lava_glass','모래 위에 뜨거운 용암 붓기','유리','glass'],
    ['brick','용암에 흙이나 진흙 대기','벽돌','brick'],
    ['lava_ice','눈이나 얼음에 용암 붓기','돌과 수증기'],
    ['lava_iron','철 위에 뜨거운 용암 붓기','녹은 철'],
    ['obsidian','물에 용암 떨어뜨리기','흑요석과 수증기'],
    ['lava_stone','용암을 천천히 식히기','돌'],
    ['wildfire','나무에 용암 붓기','불길']
  ],
  '물과 흙':[
    ['snowfall','비구름을 0℃ 아래로 식히기','눈송이','snow'],
    ['mud','흙과 물 섞기','진흙','mud'],
    ['dry_mud','진흙을 100℃까지 데우기','마른 흙'],
    ['wet','모래에 물 붓기','젖은 모래','wet'],
    ['dry_sand','젖은 모래를 100℃까지 데우기','마른 모래'],
    ['brine_dissolve','물에 소금 녹이기','소금물'],
    ['brine_evap','소금물을 104℃ 이상으로 데우기','소금 결정'],
    ['salt_melt','눈 위에 소금 뿌리기','녹은 눈'],
    ['freeze','물을 0℃ 아래로 식히기','얼음'],
    ['thaw','눈이나 얼음 데우기','물'],
    ['boil','물을 100℃까지 데우기','수증기'],
    ['condense','수증기를 높은 곳에 모으거나 식히기','구름 또는 물방울'],
    ['rain','비구름을 하늘에 그리기','비'],
    ['lightning','아주 큰 비구름 만들기','번개']
  ],
  '과일과 간식':[
    ['juice','딸기를 물에 섞기','딸기 주스','juice'],
    ['berry_heat','딸기를 100℃까지 데우기','딸기즙','juice'],
    ['icepop','딸기 주스를 −4℃까지 식히기','딸기 아이스바','icepop'],
    ['juice_thaw','아이스바를 3℃ 이상 데우기','녹은 딸기 주스','juice'],
    ['jam','설탕과 닿은 딸기나 주스를 80℃까지 데우기','딸기잼','jam'],
    ['toast','빵 위에 딸기잼 얹기','딸기잼 빵','toast'],
    ['milk_ice','우유를 −2℃까지 식히기','우유 얼음','creamice'],
    ['milk_thaw','우유 얼음을 3℃ 이상 데우기','녹은 우유','milk'],
    ['milk_dough','밀가루와 우유 섞기','우유 반죽','dough'],
    ['egg_cook','달걀을 72℃까지 데우기','익은 달걀','cooked'],
    ['batter','밀가루와 달걀 섞기','케이크 반죽','batter'],
    ['cake','케이크 반죽을 150℃까지 데우기','케이크','cake']
  ],
  '요리':[
    ['dough','밀가루에 물 붓기','반죽','dough'],
    ['bread','반죽을 145℃까지 데우기','빵','bread'],
    ['pop','옥수수를 180℃까지 데우기','팝콘','pop'],
    ['burn','빵이나 팝콘을 310℃ 이상 데우기','재'],
    ['syrup','물에 설탕 녹이기','설탕물','syrup'],
    ['crystal','설탕물을 100℃까지 데우기','설탕 결정','sugar'],
    ['caramel','설탕을 160℃까지 데우기','캐러멜','caramel']
  ],
  '생태계':[
    ['wilt','풀 한 포기를 불투명한 벽으로 빈틈없이 감싸기','빛을 잃은 풀'],
    ['algae_spore','조류를 물속 깊이 잠기게 하기','조류 포자','spore'],
    ['spore_hatch','밝은 곳에 조류 포자를 놓고 주변을 비워 두기','포자에서 자란 조류','algae'],
    ['plant_grow','풀을 모아 심고 물 주기','새로 자란 풀','plant'],
    ['krill_breed','조류가 풍부한 물에서 크릴 키우기','크릴 번식','krill'],
    ['ciliate_breed','크릴이 많은 곳에서 섬모충 키우기','섬모충 번식','ciliate'],
    ['germinate','진흙 위에 씨앗 뿌리기','새싹','sapling'],
    ['tree','새싹 위에 자랄 공간 남기기','나무'],
    ['vine_grow','벽을 따라 덩굴 심기','덩굴 성장'],
    ['photosynthesis','풀에 물과 이산화탄소 공급하기','산소'],
    ['salt_blight','풀에 소금물 붓기','시든 풀'],
    ['algae_grow','물에 조류와 영양분 넣기','조류 번식'],
    ['krill_graze','크릴과 조류를 함께 키우기','크릴의 식사'],
    ['ciliate_hunt','섬모충과 크릴을 함께 키우기','섬모충의 사냥'],
    ['decompose','죽은 생물 주변에 분해균 놓기','분해']
  ],
  '불과 전기':[
    ['ash','공기가 닿는 곳에서 석탄 태우기','석탄재','ash'],
    ['charcoal','나무를 255℃ 이상 데우기','숯','coal'],
    ['oil_fire','기름에 불 붙이기','기름불'],
    ['oxy_fire','불 옆에 산소 넣기','강해진 불꽃'],
    ['smother','불 위에 이산화탄소 뿌리기','약해진 불꽃'],
    ['douse','불 위에 물 붓기','꺼진 불'],
    ['bulb_light','전구와 연결된 구리선에 전기 찍기','켜진 전구'],
    ['fulgurite','모래 위에 번개가 치게 하기','번개 유리']
  ],
  '상상과 불꽃':[
    ['rocket_show','불꽃놀이 도구 누르기','밤하늘을 수놓는 불꽃']
  ],
  '방사능':[
    ['spontaneous','방사성 물질의 변화 관찰','중성자 방출(시간을 단축한 모형)'],
    ['u_fission','우라늄의 변화 관찰','우라늄 핵분열과 발열'],
    ['pu_fission','플루토늄의 변화 관찰','플루토늄 핵분열과 발열'],
    ['control_rod','제어봉 관찰','중성자 흡수'],
    ['fallout_decay','낙진의 시간 변화 관찰','게임에서는 낙진이 재로 바뀌어요.'],
    ['krill_mutate','피폭된 크릴 관찰','빛나는 크릴(상상)'],
    ['ciliate_mutate','피폭된 섬모충 관찰','빛나는 섬모충(상상)']
  ],
  '암석과 금속':[
    ['zinc_melt','아연을 420°C 이상 데우기','녹은 아연'],
    ['cobalt_melt','코발트를 1,495°C 이상 데우기','녹은 코발트'],
    ['zinc_copper','아연에 황산 구리 수용액 떨어뜨리기','구리와 무색의 황산 아연 수용액'],
    ['iron_copper','철에 황산 구리 수용액 떨어뜨리기','구리와 연녹색 황산 철(II) 수용액'],
    ['cobalt_copper','코발트에 황산 구리 수용액 떨어뜨리기','구리와 분홍색 황산 코발트(II) 수용액'],
    ['quench_cast','녹은 금속에 물을 붓기','굳은 금속과 수증기'],
    ['tin_pest','주석을 13℃ 아래로 식히고 기다리기','회색 주석','tinpest'],
    ['cuprite','구리선에 물을 붓고 기다리기','적동석','cuprite'],
    ['steel_corrode','강철을 소금물에 담가 두기','강철에 생긴 녹','rust'],
    ['sand_glass','모래를 1,100℃ 이상 데우기','유리'],
    ['sandstone','모래를 두껍게 쌓고 기다리기','사암'],
    ['marble','깊이 묻은 석회암을 550℃ 이상 데우기','대리석'],
    ['rust','철 위에 물 붓고 기다리기','녹'],
    ['patina','구리선에 소금물 붓기','녹청','patina'],
    ['bronze','구리선 옆 주석을 180℃ 이상 데우기','청동'],
    ['steel','맞닿은 석탄과 철을 800℃ 이상 데우기','강철'],
    ['diamond','석탄을 1,400℃ 넘게 가열하기','다이아몬드','diamond'],
    ['iron_smelt','석탄 옆 철광석을 1,150℃ 넘게 데우기','철 제련']
  ],
  '도예와 제련':[
    ['wet_clay','점토에 물 붓기','젖은 점토','softclay'],
    ['dry_clay','젖은 점토를 100℃까지 데우기','마른 점토','clay'],
    ['fire_clay','마른 점토를 700℃까지 데우기','도자기','pottery'],
    ['glaze','무지개 모래를 얹은 도자기를 500℃까지 데우기','청록빛 유약 도자기','glaze'],
    ['smelt_copper','석탄 옆 공작석을 700℃까지 데우기','구리 제련'],
    ['smelt_tin','석탄 옆 주석석을 600℃까지 데우기','주석 제련']
  ],
  '돌의 순환':[
    ['weather','물과 공기에 닿은 돌이 깎일 때까지 기다리기','모래','sand'],
    ['slate','돌을 깊이 묻고 550℃ 넘게 데우기','점판암','slate'],
    ['quartzite','사암을 깊이 묻고 550℃ 넘게 데우기','단단한 돌','stone'],
    ['calcine','석회암을 760℃ 넘게 데우기','생석회','quicklime'],
    ['slake','실험판에서 생석회에 물 붓기','소석회와 수증기','slaked'],
    ['carbonation','소석회에 이산화탄소 공급하기','석회암','limestone']
  ],
  '판타지':[
    ['star_freeze','무지개 물을 −5℃까지 식히기','별빛 얼음','starice'],
    ['star_thaw','별빛 얼음을 5℃ 이상 데우기','녹은 무지개 물','magic'],
    ['star_mist','무지개 물을 100℃까지 데우기','별빛 구름','starmist'],
    ['star_rain','별빛 구름 아래를 비워 두기','무지개 비','magic'],
    ['prism','무지개 모래에 용암 붓기','무지개 유리','prism'],
    ['magic','무지개 모래와 물 섞기','무지개 물','magic'],
    ['bloom','씨앗에 무지개 물 붓기','무지개 나무','bloom']
  ]
};

export function createBook(data,refresh,select){
  const $=id=>document.getElementById(id);
  const recipes=Object.values(chapters).flat();
  const index=new Map(recipes.map(row=>[row[0],row]));
  const found=new Set(),key='kidscade.matter.discovery.v1';
  let chapter='화산',timer,temporary=false;
  const brushNames={slaked:'소석회',magic:'무지개 물',juice:'딸기 주스',dough:'반죽'};
  function add(id){
    if(!index.has(id)||found.has(id))return false;
    found.add(id);
    const [,,name,brush]=index.get(id);
    if(brush&&!Object.values(data).flat().some(row=>row[0]===brush)){
      (data['발견']??=[]).push([brush,brushNames[brush]||name]);
    }
    return true;
  }
  try{
    const saved=JSON.parse(localStorage.getItem(key)||'[]');
    if(Array.isArray(saved))saved.forEach(add);
  }catch{temporary=true;}
  function progress(){
    const count=found.size+' / '+recipes.length;
    $('open-book').textContent='조합 도감 '+count;
    $('book-title').textContent='조합 도감 · '+count;
    $('completion').max=recipes.length;$('completion').value=found.size;
    const awards=Object.keys(chapters).filter(name=>chapters[name].every(([id])=>found.has(id)));
    if(found.size>=10)awards.unshift('꼬마 과학자');
    if(found.size===recipes.length)awards.unshift('위대한 연금술사');
    $('badges').textContent=(awards.length?'🏅 '+awards.join(' · '):'10개를 발견하면 꼬마 과학자 배지를 받아요.')+
      (temporary?' 저장할 수 없어 이번에만 기록돼요.':' 이 브라우저에 기록돼요.');
  }
  const query=$('recipe-query'),missing=$('missing-only');
  query.oninput=missing.onchange=render;
  function render(){
    const term=query.value.trim().replaceAll(' ','');
    $('chapters').hidden=!!term;
    $('chapters').replaceChildren();$('recipes').replaceChildren();
    for(const [name,rows] of Object.entries(chapters)){
      const b=document.createElement('button');
      b.textContent=name+' '+rows.filter(([id])=>found.has(id)).length+'/'+rows.length;
      b.setAttribute('aria-pressed',String(name===chapter));
      b.onclick=()=>{chapter=name;render();$('chapters').querySelector('[aria-pressed=true]').focus();};
      $('chapters').append(b);
    }
    const rows=term?recipes:chapters[chapter];
    for(const [id,hint,name,brush] of rows){
      if(missing.checked&&found.has(id))continue;
      if(term&&!(hint+(found.has(id)?name:'')).replaceAll(' ','').includes(term))continue;
      const row=document.createElement('div'),title=document.createElement('strong'),tip=document.createElement('small');
      title.textContent=found.has(id)?'✓ '+name:'???';
      tip.textContent=hint;
      row.append(title,tip);
      if(brush&&found.has(id)){
        const b=document.createElement('button');b.textContent='꺼내기';
        b.setAttribute('aria-label',name+' 꺼내기');
        b.onclick=()=>{$('book').close();void select(brush);};
        row.append(b);
      }
      $('recipes').append(row);
    }
    if(!$('recipes').childElementCount){
      $('recipes').textContent=term?'일치하는 힌트가 없어요. 다른 재료를 찾아보세요.':'이 분야는 모두 발견했어요!';
    }
  }
  progress();
  $('open-book').onclick=()=>{query.value='';render();$('book').showModal();};
  return {collect(ids){
    if(!ids)return;
    const previous=data.발견?.length;
    const fresh=ids.filter(add);
    if(!fresh.length)return;
    try{localStorage.setItem(key,JSON.stringify([...found]));temporary=false;}catch{temporary=true;}
    progress();if(previous!==data.발견?.length)refresh();

    const note=$('discovery');
    note.textContent='✦ 새 발견  '+fresh.slice(0,2).map(id=>index.get(id)[2]).join(' · ')+(fresh.length>2?' 외 '+(fresh.length-2)+'개':'');
    note.hidden=false;clearTimeout(timer);timer=setTimeout(()=>note.hidden=true,2900);
  }};
}
