(function(root,factory){
  const expansion=typeof module==='object'&&module.exports?require('./product-expansion.js'):root.FractionSmithExpansion;
  const api=factory(expansion);
  if(typeof module==='object'&&module.exports)module.exports=api;
  root.FractionSmithOrders=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(X){
  'use strict';
  const LEGACY_ITEMS=[
    {id:'sword',name:'여행자의 철검',icon:'⚔️',material:'강철',request:'길을 떠나기 전에 튼튼한 검이 필요해요!',family:'blade',reaction:'빛나는 칼날 덕분에 든든하겠어요!',unlockAt:0,customer:0},
    {id:'axe',name:'나무꾼의 도끼',icon:'🪓',material:'무쇠',request:'큰 나무도 거뜬히 벨 수 있게 부탁해요.',family:'tool',reaction:'내일 장작패기가 벌써 기대되네요!',unlockAt:0,customer:1},
    {id:'shield',name:'수호자의 방패',icon:'🛡️',material:'청동',request:'우리 마을을 지킬 단단한 방패를 만들어 주세요.',family:'guard',reaction:'이 방패라면 마을을 지킬 수 있겠어요!',unlockAt:0,customer:2},
    {id:'spear',name:'정찰병의 창',icon:'🔱',material:'강철',request:'먼 곳까지 닿는 길고 곧은 창이 필요해요.',family:'blade',reaction:'창끝이 반짝여서 멀리서도 보이겠네요!',unlockAt:2,customer:3},
    {id:'helmet',name:'기사의 투구',icon:'🪖',material:'강철',request:'머리를 든든하게 지켜 줄 투구를 부탁해요.',family:'guard',reaction:'투구가 꼭 맞아요! 고맙습니다!',unlockAt:4,customer:4},
    {id:'dagger',name:'상인의 단검',icon:'🗡️',material:'무쇠',request:'여행길에 지닐 가벼운 단검을 만들어 주세요.',family:'blade',reaction:'작고 가벼워서 여행할 때 좋겠어요!',unlockAt:6,customer:5},
    {id:'hammer',name:'목수의 쇠망치',icon:'🔨',material:'강철',request:'오래 쓸 수 있는 튼튼한 망치를 부탁해요.',family:'tool',reaction:'손잡이에 착 붙네요. 좋은 망치예요!',unlockAt:9,customer:6},
    {id:'crown',name:'왕실의 왕관',icon:'👑',material:'금속',request:'궁궐에 올릴 아름다운 왕관을 만들어 주세요.',family:'royal',reaction:'전하께서 무척 기뻐하시겠군요!',unlockAt:12,customer:7}
  ];
  const ITEMS=[...LEGACY_ITEMS.map(item=>({...item,category:X.legacyCategories[item.id]})),...X.products.map(({shape,parts,asset,...item})=>item)];
  const CUSTOMERS=[
    {name:'여행자 루나',icon:'🧑‍🦰'},
    {name:'나무꾼 토비',icon:'🧔'},
    {name:'수비대 미나',icon:'👩‍✈️'},
    {name:'정찰병 레오',icon:'🧑‍🚀'},
    {name:'기사 아린',icon:'🦸'},
    {name:'상인 모모',icon:'🧑‍🌾'},
    {name:'목수 벤',icon:'👷'},
    {name:'왕실 전령',icon:'🤴'}
    ,...X.customers
  ];
  function unlockedItems(crafted=0){
    const count=Number.isSafeInteger(crafted)&&crafted>=0?crafted:0;
    return ITEMS.filter(item=>item.unlockAt<=count);
  }
  function create(number=0,mode='practice',crafted=0,requestedId=null){
    const available=mode==='practice'?unlockedItems(crafted):LEGACY_ITEMS.filter(item=>item.unlockAt<=crafted);
    const newest=available.find(item=>item.unlockAt>0&&item.unlockAt===crafted);
    const requested=mode==='practice'?available.find(item=>item.id===requestedId):null;
    const item=requested||newest||available[(number+(mode==='master'?2:0))%available.length];
    return {item:{...item},customer:{...CUSTOMERS[item.customer]},number:number+1};
  }
  function choices(number=0,crafted=0,previousId=null){
    const available=unlockedItems(crafted),suggested=create(number,'practice',crafted).item;
    const others=available.filter(item=>item.id!==suggested.id);
    const offset=((number%Math.max(1,others.length))+Math.max(1,others.length))%Math.max(1,others.length);
    const rotated=[...others.slice(offset),...others.slice(0,offset)];
    return [suggested,...rotated].slice(0,3);
  }
  return {ITEMS,CUSTOMERS,CATEGORIES:X.categories,unlockedItems,create,choices};
});
