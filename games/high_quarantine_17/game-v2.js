(()=>{
'use strict';

const A='../../assets/game/characters/people/kenney-platformer-characters/';
const ITEM='../../assets/game/2d/items/kenney-generic-items/colored/';
const sprites={
  player:A+'player/poses/player-stand.png',
  female:A+'female/poses/female-stand.png',
  adventurer:A+'adventurer/poses/adventurer-stand.png',
  soldier:A+'soldier/poses/soldier-stand.png',
  zombie:A+'zombie/poses/zombie-stand.png'
};
const itemIcons={bag:ITEM+'generic-item-color-102.png',resp:ITEM+'generic-item-color-094.png',doc:ITEM+'generic-item-color-151.png'};

const css=[
'.tools{grid-template-columns:repeat(4,minmax(0,1fr))!important}',
'.desk{height:255px!important}.booth{min-height:720px!important}',
'.tool.new-tool{border-color:#5b6f74;background:#1f292b}',
'.tool .hotkey{color:#e4bf62}',
'.bag-panel{position:absolute;z-index:15;right:18px;top:80px;width:255px;background:#d8d0b8;color:#1e2428;border:7px solid #8a806d;padding:12px;box-shadow:8px 10px 25px #000a;display:none;transform:rotate(1deg)}',
'.bag-panel.open{display:block;animation:paperIn .18s ease-out}',
'.bag-panel h3{margin:0 0 8px;font-size:15px;border-bottom:2px solid #5f584b;padding-bottom:6px}',
'.bag-item{display:flex;gap:8px;align-items:center;padding:6px 0;border-bottom:1px dashed #8f8571;font-size:12px}',
'.bag-item img{width:28px;height:28px;object-fit:contain}',
'.bag-item.danger{font-weight:900;color:#8b2525}',
'.permit-flags{display:flex;gap:5px;flex-wrap:wrap;margin-top:7px}',
'.permit-flag{font-size:9px;font-weight:900;border:1px solid #625d53;padding:3px 5px;background:#c9c0aa}',
'.permit-flag.warn{background:#d6b56e}',
'.case-tag{position:absolute;left:14px;top:44px;padding:4px 7px;background:#11171bdd;border:1px solid #65727d;color:#c7d1d8;font-size:10px;letter-spacing:.05em;z-index:4}',
'.city-bulletin{margin:0 12px 12px;background:#101418;border-left:4px solid #bca14b;padding:9px 10px;color:#b7c0c8;font-size:11px;line-height:1.45}',
'.city-bulletin b{color:#e3c969}',
'.meter.warn strong{color:#efca66}.meter.danger strong{color:#ef7777}',
'.result-chip.danger{border-color:#8c4141;background:#2b1717}.result-chip.warn{border-color:#8b6e36;background:#282216}',
'.review-results{margin-top:7px;border:1px solid #59646e;background:#161b20;color:#d7dde2;padding:6px 9px;font-size:11px;cursor:pointer}.review-results:hover{background:#222a31}',
'.test-review{position:absolute;z-index:18;left:18px;right:18px;bottom:248px;background:#10151aee;border:1px solid #66727d;padding:11px;box-shadow:0 10px 30px #000a;display:none}.test-review.open{display:block}.test-review h3{margin:0 0 8px;font-size:13px}.test-review-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.test-review-item{background:#20262c;border:1px solid #39434d;padding:8px;font-size:11px}.test-review-item b{display:block;color:#e5c96d;margin-bottom:2px}.test-review-empty{color:#89949e;font-size:11px}',
'.status-msg.big{font-size:17px;padding:15px 20px}',
'.summary-cards{grid-template-columns:repeat(4,1fr)}',
'.report td:last-child{min-width:230px}',
'.ending{background:#dcd5be;color:#1c2226;padding:16px;margin:14px 0;border-left:6px solid #b89b37}',
'.ending h3{margin:0 0 7px}',
'@media(max-width:680px){.tools{grid-template-columns:repeat(2,minmax(0,1fr))!important}.desk{height:390px!important}.booth{min-height:860px!important}.bag-panel{left:10px;right:10px;width:auto;top:70px}.summary-cards{grid-template-columns:repeat(2,1fr)}}'
].join('\n');
const style=document.createElement('style');style.textContent=css;document.head.appendChild(style);

function p(name,age,district,job,sprite,temp,cough,uv,blood,opt){
  opt=opt||{};
  return Object.assign({name:name,age:age,district:district,job:job,sprite:sprite,temp:temp,cough:!!cough,uv:!!uv,blood:!!blood,resp:false,forged:false,docSprite:null,bagRequired:false,bioSample:false,bloodRequired:false,redEyes:false,infected:false,bagItems:['개인 소지품','작업 장갑'],dialogue:'검사 부탁드립니다.'},opt);
}

const weeks=[
 {week:1,title:'초기 감염 기준',rev:'01',newTool:'체온계',bloodKits:0,time:46,
  rules:['모든 시민은 체온을 측정한다.','38.0℃ 이상 고열과 지속 기침이 함께 확인되면 즉시 격리·소각한다.','발열 또는 기침 중 하나만 있는 경우 통과시킨다.'],
  memo:'첫 주입니다. 눈으로 아파 보인다는 이유만으로 즉시 소각하지 마십시오.',
  citizens:[
   p('김도윤',31,'A-2','정비사','player',36.7,false,false,false,{dialogue:'아침부터 줄이 길군요.'}),
   p('박유진',27,'C-1','서점원','female',38.6,true,false,false,{infected:true,redEyes:true,dialogue:'콜록… 어젯밤부터 몸이 으슬으슬해요.'}),
   p('오현수',44,'B-4','배관공','adventurer',38.4,false,false,false,{dialogue:'열은 좀 나지만 기침은 안 합니다.'}),
   p('서하린',22,'A-5','학생','female',37.2,true,false,false,{dialogue:'콜록… 먼지 많은 창고에서 일했어요.'}),
   p('장민재',36,'C-3','운송기사','soldier',39.1,true,false,false,{infected:true,redEyes:true,dialogue:'콜록! 빨리 끝내 주시죠.'}),
   p('윤서아',52,'B-1','조리사','adventurer',36.9,false,false,false,{dialogue:'검사 끝나면 바로 출근해야 해요.'})
  ]},
 {week:2,title:'형광성 피부 반응',rev:'02',newTool:'UV 검사기',bloodKits:0,time:55,
  rules:['모든 시민에게 체온 및 UV 검사를 실시한다.','고열 + 기침 복합 기준은 유지한다.','UV 조사에서 청록색 형광 반점이 확인되면 즉시 격리·소각한다.'],
  memo:'신규 B형 변이는 피부 아래에 형광성 병변을 만듭니다. 일반 얼룩은 빛나지 않습니다.',
  citizens:[
   p('이주원',29,'A-4','우편원','player',36.6,false,false,false,{}),
   p('한예린',34,'B-2','교사','female',36.8,false,true,false,{infected:true,dialogue:'피부가 조금 간지럽긴 해요.'}),
   p('강태오',41,'C-5','용접공','adventurer',38.5,false,false,false,{dialogue:'작업장 열기 때문에 그런가 봅니다.'}),
   p('최은비',25,'A-1','디자이너','female',37.0,true,false,false,{dialogue:'콜록… 감기약은 먹었습니다.'}),
   p('문지후',38,'C-2','경비원','soldier',38.8,true,false,false,{infected:true,dialogue:'콜록! 몸이 계속 뜨겁습니다.'}),
   p('정하나',46,'B-6','화훼사','adventurer',37.3,true,true,false,{infected:true,dialogue:'꽃가루 때문인지 자꾸 기침이…'}),
   p('배시우',33,'A-7','회계사','player',36.5,false,false,false,{})
  ]},
 {week:3,title:'무증상 변이와 특별구역',rev:'03',newTool:'혈액 검사',bloodKits:5,time:72,
  rules:['체온과 UV 검사는 계속 실시한다.','D-7 거주자는 증상과 무관하게 혈액검사가 의무다. 혈액 양성이면 즉시 격리·소각한다.','D-7 외 시민의 단독 UV 반응은 즉시 소각하지 말고 추가검사·관찰로 보낸다.','고열 + 기침이 함께 있으면 즉시 격리·소각한다.'],
  memo:'K형 무증상 사례가 보고되었습니다. 혈액 키트는 제한되어 있습니다.',
  citizens:[
   p('남지안',26,'D-7','연구보조','female',36.6,false,false,true,{infected:true,dialogue:'전 아무 증상도 없는데요.'}),
   p('고민준',48,'B-5','목수','adventurer',36.9,false,true,false,{dialogue:'팔에 뭔가 난 것 같긴 합니다.'}),
   p('신유나',39,'C-4','간호조무사','female',39.0,true,false,false,{infected:true,dialogue:'콜록… 몸이 많이 뜨겁네요.'}),
   p('류정우',30,'D-7','택배기사','player',36.8,false,false,false,{dialogue:'D-7이라고 다 감염자는 아니잖아요.'}),
   p('임소민',21,'A-3','학생','female',38.2,false,false,false,{}),
   p('황도현',55,'D-7','시설관리','soldier',37.1,true,false,true,{infected:true,dialogue:'콜록… 그냥 목이 칼칼한 겁니다.'}),
   p('조아라',43,'B-3','약사','adventurer',36.7,false,true,false,{}),
   p('차시온',35,'D-7','공무원','player',36.5,false,false,false,{})
  ]},
 {week:4,title:'위조 통행증 단속',rev:'04',newTool:'신원 대조',bloodKits:5,time:94,
  rules:['모든 시민의 체온·UV 검사와 통행증 사진·발급번호·유효기간·거주지 대조를 실시한다. 문서 불일치는 추가검사 대상이다.','D-7 거주자는 혈액검사 의무를 유지한다.','고열 + 기침은 즉시 격리·소각, 단독 UV 반응은 구역과 무관하게 추가검사·관찰이다.','즉시 소각 기준과 신원 이상이 동시에 있으면 즉시 격리·소각을 우선한다.'],
  memo:'봉쇄구역 이탈을 위해 타인의 통행증을 사용하는 사례가 발견되었습니다.',
  citizens:[
   p('유채원',28,'A-2','사서','female',36.8,false,false,false,{forged:true,docSprite:'player',dialogue:'사진이 좀 옛날 거예요.'}),
   p('권태민',46,'D-7','전기기사','soldier',36.9,false,false,true,{infected:true}),
   p('백서윤',32,'B-4','연구원','female',36.7,false,true,false,{}),
   p('송지호',37,'C-2','배달기사','player',38.7,true,false,false,{infected:true}),
   p('이나경',24,'A-6','미용사','female',36.6,false,false,false,{}),
   p('도윤호',51,'D-7','창고관리','adventurer',36.7,false,false,false,{forged:true,docSprite:'soldier'}),
   p('김하람',42,'D-7','간호사','female',36.8,false,false,false,{}),
   p('문태양',34,'C-6','목수','adventurer',38.1,false,false,false,{})
  ]},
 {week:5,title:'오염 물품 반입',rev:'05',newTool:'소지품 검사',bloodKits:5,time:102,
  rules:['모든 시민은 체온·UV 및 문서 검사를 받는다. 통행증에 노란 「소지품 검사」 표식이 있는 시민은 가방 검사가 의무다.','봉인되지 않은 생체시료 또는 오염 샘플이 발견되면 즉시 격리·소각한다.','신원 불일치는 추가검사·관찰, D-7 혈액 양성은 즉시 격리·소각한다.','고열 + 기침은 즉시 격리·소각하고, 단독 UV 반응은 구역과 무관하게 추가검사·관찰한다.'],
  memo:'감염보다 물품 운반이 더 위험할 수 있습니다. 노란 표식을 놓치지 마십시오.',
  citizens:[
   p('서민준',40,'B-1','실험기자재원','player',36.8,false,false,false,{bagRequired:true,bioSample:true,infected:true,bagItems:['작업 장갑','깨진 샘플병','봉인 안 된 생체시료'],dialogue:'회사 물건뿐입니다.'}),
   p('임하은',29,'A-5','교사','female',36.9,false,false,false,{bagRequired:true,bagItems:['도시락','교재','우산']}),
   p('노준혁',35,'D-7','정비공','adventurer',36.7,false,false,true,{infected:true}),
   p('정유리',33,'C-4','디자이너','female',36.6,false,false,false,{forged:true,docSprite:'adventurer',infected:true,dialogue:'통행증 확인만 끝나면 바로 들어가도 되죠?'}),
   p('박시현',47,'B-6','화훼사','soldier',37.0,false,true,false,{}),
   p('최도겸',26,'A-1','학생','player',39.0,true,false,false,{infected:true}),
   p('오세린',38,'D-7','조리사','female',36.8,false,false,false,{bagRequired:true,bagItems:['앞치마','식재료','보온병']}),
   p('한도윤',50,'C-3','운송기사','adventurer',36.5,false,false,false,{bagRequired:true,bioSample:true,infected:true,bagItems:['배송 전표','냉각팩','미신고 조직 샘플']})
  ]},
 {week:6,title:'호흡기 변이',rev:'06',newTool:'호흡 검사',bloodKits:5,time:101,
  rules:['모든 시민은 체온·UV 및 문서 검사를 받는다. 기침 증상이 있는 시민은 반드시 호흡 검사를 실시한다.','기침 + 비정상 호흡이 확인되면 체온과 무관하게 즉시 격리·소각한다.','고열 + 기침이라도 호흡이 정상이면 즉시 소각하지 말고 추가검사·관찰로 보낸다.','D-7 혈액검사, 신원 대조, 표식 시민의 소지품 검사는 계속 유지한다.'],
  memo:'새 변이는 열보다 호흡 기능을 먼저 떨어뜨립니다. 기존 고열 중심 규칙이 변경되었습니다.',
  citizens:[
   p('배지훈',30,'A-4','택배기사','player',37.1,true,false,false,{resp:true,infected:true,dialogue:'콜록… 숨이 조금 찹니다.'}),
   p('김예나',27,'B-2','교사','female',38.5,true,false,false,{resp:false,dialogue:'열은 나는데 숨쉬는 건 괜찮아요.'}),
   p('전우진',49,'D-7','시설관리','soldier',36.7,false,false,true,{infected:true}),
   p('안서현',31,'C-1','약사','female',36.8,true,false,false,{resp:false}),
   p('류민석',43,'A-7','목수','adventurer',36.9,false,true,false,{}),
   p('차윤아',36,'B-5','연구보조','female',36.6,false,false,false,{bagRequired:true,bioSample:true,infected:true,bagItems:['메모장','시험관','봉인 안 된 배양 샘플']}),
   p('신태경',41,'C-6','경비원','soldier',37.3,true,false,false,{resp:true,infected:true}),
   p('마지수',25,'A-2','학생','female',36.5,false,false,false,{forged:true,docSprite:'player'})
  ]},
 {week:7,title:'교차반응 경보',rev:'07',newTool:'선별 혈액검사',bloodKits:6,time:92,
  rules:['모든 시민은 UV와 문서 검사를 받는다. D-7 및 통행증의 「R-혈액」 표식 시민은 혈액검사가 의무다. 기침이 있으면 호흡, 소지품 표식이 있으면 가방도 검사한다.','D-7 외 시민의 혈액 양성만으로는 즉시 소각하지 않고 추가검사·관찰로 보낸다.','기침 + 비정상 호흡은 즉시 격리·소각한다.','단독 UV 반응, 신원 불일치, 혈액 단독 양성은 추가검사·관찰이다.','오염 생체시료 소지는 즉시 격리·소각한다.'],
  memo:'일부 정상인에게 항원 교차반응이 확인됐습니다. 혈액 양성 하나만 보고 즉시 소각하지 마십시오.',
  citizens:[
   p('김로아',28,'B-3','간호조무사','female',36.8,false,false,true,{bloodRequired:true,infected:true,dialogue:'예전에 백신 부작용이 있었습니다.'}),
   p('윤재호',45,'D-7','배관공','adventurer',36.7,false,false,true,{infected:true}),
   p('박하준',39,'C-2','운송기사','player',36.9,true,false,false,{resp:true,infected:true}),
   p('최수빈',34,'A-6','회계사','female',36.5,false,true,false,{}),
   p('오승민',52,'B-4','창고관리','soldier',36.8,false,false,true,{bloodRequired:true,infected:false}),
   p('서이안',23,'A-1','학생','female',36.6,false,false,false,{forged:true,docSprite:'adventurer'}),
   p('강민호',37,'C-5','연구원','adventurer',36.8,false,false,false,{bagRequired:true,bioSample:true,infected:true,bagItems:['노트북','냉각팩','미신고 혈액 샘플']}),
   p('한가은',42,'B-7','교사','female',37.2,true,false,false,{resp:false})
  ]},
 {week:8,title:'최종 변이 · 복합 판정',rev:'08',newTool:'전 검사 체계',bloodKits:6,time:114,
  rules:['모든 시민은 신원 대조와 UV 검사를 받는다. 표식 검사는 빠짐없이 실시한다. 기침이 있으면 체온과 호흡을 검사하고, D-7 외 혈액 양성자는 호흡도 검사한다.','D-7 혈액 양성 또는 기침 + 비정상 호흡은 즉시 격리·소각한다.','D-7 외 시민은 혈액 양성과 UV/호흡 이상이 함께 있을 때 즉시 격리·소각한다. 혈액 단독 양성은 추가검사·관찰이다.','고열 + 기침만 있는 경우는 계절성 감염 가능성 때문에 추가검사·관찰로 보낸다.','신원 불일치·단독 UV 반응은 추가검사·관찰, 오염 생체시료는 즉시 격리·소각한다. 기침 및 소지품 표식에 따른 의무 검사도 유지한다.'],
  memo:'마지막 주입니다. 초기에 배운 규칙 중 일부는 더 이상 유효하지 않습니다. 현재 지침만 따르십시오.',
  citizens:[
   p('정세아',30,'D-7','연구원','female',36.7,false,false,true,{infected:true}),
   p('김현우',44,'B-2','정비사','adventurer',38.7,true,false,false,{resp:false,infected:true,dialogue:'콜록… 열은 나지만 숨은 괜찮습니다.'}),
   p('이채린',27,'A-4','교사','female',36.8,false,true,true,{bloodRequired:true,infected:true}),
   p('남도현',36,'C-3','운송기사','player',36.9,true,false,true,{bloodRequired:true,resp:true,infected:true}),
   p('권서영',49,'B-5','조리사','female',36.6,false,false,true,{bloodRequired:true,infected:false}),
   p('문준서',32,'A-7','기술자','soldier',36.8,false,false,false,{forged:true,docSprite:'player'}),
   p('백지아',25,'C-1','학생','female',36.5,false,false,false,{bagRequired:true,bioSample:true,infected:true,bagItems:['책','보온병','봉인 안 된 조직 샘플']}),
   p('오태성',53,'B-6','목수','adventurer',36.7,false,false,false,{}),
   p('신나연',35,'A-3','약사','female',37.0,true,true,false,{resp:false})
  ]}
];

function $id(id){return document.getElementById(id)}
const booth=$id('booth'),citizen=$id('citizen'),img=$id('citizenImg'),speech=$id('speech');
const toolsBox=document.querySelector('.tools');
function addTool(id,label,sub,key,icon){
  const b=document.createElement('button');b.className='tool new-tool';b.id=id;b.type='button';
  b.innerHTML='<img src="'+icon+'" alt=""><span><b>'+label+'</b><small>'+sub+' · <span class="hotkey">'+key+'</span></small></span>';
  toolsBox.appendChild(b);return b;
}
const respBtn=addTool('toolResp','호흡 검사','호흡 지수','R',itemIcons.resp);
const bagBtn=addTool('toolBag','소지품 검사','가방 개봉','G',itemIcons.bag);
const docBtn=addTool('toolDoc','문서 대조','사진·번호·기한','D',itemIcons.doc);
const buttons={id:$id('toolId'),temp:$id('toolTemp'),uv:$id('toolUv'),blood:$id('toolBlood'),resp:respBtn,bag:bagBtn,doc:docBtn};
const equipmentArt={
 id:'<path fill="#cec09a" d="M4 8h24v18H4z"/><path fill="#748573" d="M7 11h8v10H7z"/><path fill="#504c3a" d="M18 12h7v2h-7zm0 4h7v2h-7zm0 4h5v2h-5z"/><path fill="#e4c9a5" d="M9 13h4v4H9z"/><path fill="#46584b" d="M8 18h6v3H8z"/>',
 temp:'<path fill="#686f5b" d="M8 3h16v12h-5v14h-9V15H8z"/><path fill="#28372a" d="M10 5h12v7H10z"/><path fill="#b6c98d" d="M12 7h8v3h-8z"/><path fill="#b68a5b" d="M12 18h5v4h-5z"/>',
 uv:'<path fill="#72766b" d="M4 10h19v12H4z"/><path fill="#444d43" d="M7 13h10v6H7zM6 22h7v7H6z"/><path fill="#929c9b" d="M21 8h6v16h-6z"/><path fill="#8ebac5" d="M27 10h3v12h-3z"/>',
 blood:'<path fill="#757b68" d="M3 7h26v19H3z"/><path fill="#26342c" d="M6 10h11v8H6z"/><path fill="#b5c487" d="M8 13h7v2H8z"/><path fill="#c5baa1" d="M20 11h5v12h-5z"/><path fill="#9e5d49" d="M21 17h3v5h-3z"/><path fill="#9a9d7f" d="M6 22h11v2H6z"/>',
 resp:'<path fill="#858976" d="M3 7h22v18H3z"/><path fill="#26372a" d="M6 10h16v12H6z"/><path fill="#aec58a" d="M7 17h4v-3h3v5h3v-5h4v2h-2v5h-7v-5h-1v3H7z"/><path fill="#9e9d83" d="M25 12h4v8h-4z"/>',
 bag:'<path fill="#b0a07b" d="M11 4h10v5h-3V7h-4v2h-3z"/><path fill="#847451" d="M4 10h24v17H4z"/><path fill="#a99669" d="M6 12h20v8H6z"/><path fill="#c6b68a" d="M13 18h6v4h-6z"/>',
 doc:'<path fill="#8b917b" d="M3 5h20v24H3z"/><path fill="#d4c9a5" d="M6 8h14v16H6z"/><path fill="#555c49" d="M8 11h10v2H8zm0 4h8v2H8zm0 4h6v2H8z"/><path fill="#b6c6a0" fill-rule="evenodd" d="M18 13h9v9h-9zm2 2v5h5v-5z"/><path fill="#758471" d="M25 21h3v8h-3z"/>'
};
for(const [key,button] of Object.entries(buttons)){const icon=button.querySelector('img');if(icon)icon.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" shape-rendering="crispEdges">'+equipmentArt[key]+'</svg>')}


const bagPanel=document.createElement('section');bagPanel.className='bag-panel';bagPanel.id='bagPanel';bagPanel.setAttribute('aria-label','소지품 검사 결과');$id('deskPapers').appendChild(bagPanel);
const reviewPanel=document.createElement('section');reviewPanel.className='test-review';reviewPanel.id='testReview';reviewPanel.setAttribute('aria-label','검사 기록 다시보기');$id('deskPapers').appendChild(reviewPanel);
// Keep all three paper panels inside #deskPapers; do not reparent them.
const reviewBtn=document.createElement('button');reviewBtn.type='button';reviewBtn.className='review-results';reviewBtn.textContent='검사 기록 다시보기 · V';$id('testStrip').insertAdjacentElement('afterend',reviewBtn);
const tag=document.createElement('div');tag.className='case-tag';tag.id='caseTag';booth.appendChild(tag);
const bulletin=document.createElement('div');bulletin.className='city-bulletin';bulletin.id='cityBulletin';document.querySelector('.rules-panel .rulebook').insertBefore(bulletin,document.querySelector('.rules-panel .paper'));
const meters=document.querySelector('.meters');meters.insertAdjacentHTML('beforeend','<div class="meter" id="timeMeter">교대 여유 <strong id="shiftTime">0</strong></div><div class="meter">연속 정확 <strong id="streak">0</strong></div>');
document.querySelector('.footer-note').textContent='검역 기록실 · 제17검역소 / 2D 작전판';

// The opening is authored in HTML; keep the original start hook for facility modules.
const MISSION_TARGETS=Object.freeze({infection:8,trust:72,accuracy:88});
function missionStatus(st){
 const accuracy=st.totalCases?Math.round(st.totalCorrect/st.totalCases*100):null;
 return {accuracy,checks:[{label:'도시 감염률',value:st.infection+'%',target:'8% 이하',met:st.infection<=MISSION_TARGETS.infection},{label:'시민 신뢰',value:String(st.trust),target:'72 이상',met:st.trust>=MISSION_TARGETS.trust},{label:'판정 정확도',value:accuracy===null?'—':accuracy+'%',target:'88% 이상',met:accuracy!==null&&accuracy>=MISSION_TARGETS.accuracy}]};
}
function missionMarkup(st){
 const m=missionStatus(st);
 return m.checks.map(c=>'<div class="mission-stat'+(c.met?' met':'')+'"><span>'+c.label+'</span><b>'+c.value+'</b><small>'+c.target+'</small></div>').join('');
}
function renderMission(){
 const node=$id('missionStatus');if(node)node.innerHTML=missionMarkup(state);
 const progress=$id('campaignProgress');if(progress){progress.max=weeks.reduce((n,w)=>n+w.citizens.length,0);progress.value=state.totalCases}
 const label=$id('campaignCount');if(label)label.textContent=state.totalCases+' / '+weeks.reduce((n,w)=>n+w.citizens.length,0)+'명 판정';
 const week=$id('missionWeek');if(week)week.textContent=(state.weekIndex+1)+' / 8주차';
}
const WEEK_GUIDES=[
 {tool:'체온계',key:'T',steps:['체온계를 선택한다.','시민의 이마에 나타난 표시를 누른다.','체온과 기침 여부를 규정집과 대조한다.']},
 {tool:'UV 검사기',key:'U',steps:['UV 검사기를 선택한다.','양쪽 볼과 목을 누르거나 빛을 쓸어 세 곳을 조사한다.','형광 반응과 현재 규정을 확인한다.']},
 {tool:'신분증·혈액 검사',key:'I / B',steps:['통행증을 펼쳐 거주지를 확인한다.','D-7 거주자는 혈액 검사를 실시한다.','키트 수량을 확인하고 현재 지침으로 판정한다.']},
 {tool:'문서 대조',key:'D',steps:['문서 대조를 열어 통행증과 접수 기록을 펼친다.','사진·발급번호·기한·거주지를 비교한다.','네 항목에 일치 또는 불일치를 표시한다.']},
 {tool:'소지품 검사',key:'G',steps:['통행증의 소지품 검사 표식을 확인한다.','가방을 열고 물품을 하나씩 확인한다.','금지된 시료인지 규정집으로 판단한다.']},
 {tool:'호흡 검사',key:'R',steps:['기침하는 시민에게 호흡 검사기를 선택한다.','가슴에 나타난 표시를 누른다.','측정 결과와 새 호흡기 규정을 대조한다.']},
 {tool:'선별 혈액 검사',key:'I / B',steps:['D-7 또는 R-혈액 표식 여부를 확인한다.','필수 대상의 혈액을 검사한다.','양성만으로 결론을 내리지 말고 현재 규정을 확인한다.']},
 {tool:'복합 판정',key:'V',steps:['의무 검사 목록을 확인한다.','필요하면 검사 기록을 다시 열어 근거를 비교한다.','마지막 주 규정으로 최종 판정한다.']}
];
const PRACTICE_ACTIONS={temp:'체온계를 선택하고 이마를 누르세요.',uv:'UV 검사기로 양쪽 볼과 목을 조사하세요.',id:'통행증을 펼쳐 거주지와 표식을 확인하세요.',doc:'문서 대조를 열어 네 항목을 표시하세요.',blood:'혈액 검사기로 항원 반응을 확인하세요.',resp:'호흡 검사기를 선택하고 가슴을 누르세요.',bag:'가방을 열어 물품을 하나씩 확인하세요.'};
function practiceHint(pp,wi,tests){
 const view=visibleChecks(pp,wi,tests),next=view.checks.find(x=>!x.done);
 return next?PRACTICE_ACTIONS[next.key]:'검사 기록을 금주의 지침과 비교한 뒤 판정 도장을 선택하세요.';
}
function renderPractice(){
 const node=$id('practiceHint');if(!node)return;
 node.hidden=!state.started||state.locked||state.caseIndex!==0;
 if(!node.hidden)node.textContent=practiceHint(current(),state.weekIndex,state.tests);
}
function guideMarkup(wi){
 const guide=WEEK_GUIDES[wi];if(!guide)return '';
 return '<section class="week-guide"><span class="guide-label">이번 주 실습 · '+guide.key+'</span><h3>'+guide.tool+'</h3><ol>'+guide.steps.map(x=>'<li>'+x+'</li>').join('')+'</ol></section>';
}

let state={weekIndex:0,caseIndex:0,trust:82,infection:9,score:0,bloodKits:0,records:[],tests:{},locked:false,started:false,time:0,streak:0,bestStreak:0,totalCorrect:0,totalCases:0,emergencyUsed:false};
function currentWeek(){return weeks[state.weekIndex]}function current(){return currentWeek().citizens[state.caseIndex]}function clamp(v,a,b){return Math.max(a,Math.min(b,v))}
function main3DCase(pp,idx){
 pp=pp||current();idx=idx==null?state.caseIndex:idx;
 return{id:'w'+state.weekIndex+'c'+idx,name:pp.name,sprite:pp.sprite,age:pp.age,job:pp.job,district:pp.district,cough:!!pp.cough,temp:Number(pp.temp)||36.5,redEyes:!!pp.redEyes,uv:!!pp.uv,blood:!!pp.blood,resp:!!pp.resp}
}
function main3DSnapshot(){
 const w=currentWeek(),pp=current();
 return{weekIndex:state.weekIndex,caseIndex:state.caseIndex,week:state.weekIndex+1,infection:state.infection,trust:state.trust,score:state.score,started:state.started,locked:state.locked,tests:Object.assign({},state.tests),current:main3DCase(pp,state.caseIndex),queue:w.citizens.slice(state.caseIndex+1,state.caseIndex+4).map(function(q,i){return{id:'w'+state.weekIndex+'c'+(state.caseIndex+i+1),sprite:q.sprite}})}
}
function emitMain3D(type,extra){try{window.dispatchEvent(new CustomEvent('q17-main3d',{detail:Object.assign({type:type,snapshot:main3DSnapshot()},extra||{})}))}catch(e){}}
function esc(s){return String(s).replace(/[&<>"']/g,function(ch){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]})}
function tone(freq,dur,type,gain){try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;window.__q17ac=window.__q17ac||new AC();const ac=window.__q17ac,o=ac.createOscillator(),g=ac.createGain();o.type=type||'square';o.frequency.value=freq||440;g.gain.value=gain||.03;o.connect(g);g.connect(ac.destination);o.start();g.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+(dur||.06));o.stop(ac.currentTime+(dur||.06))}catch(e){}}
function clickSound(){tone(540,.035,'square',.018)}function errorSound(){tone(150,.13,'sawtooth',.025)}
function equipmentSound(tool,positive=false){
 const sounds={temp:[740,.07,'sine'],uv:[880,.06,'sine'],resp:[430,.10,'triangle'],blood:[positive?210:700,.09,'square'],paper:[190,.04,'triangle'],stamp:[92,.11,'triangle']};
 const x=sounds[tool];if(x)tone(x[0],x[1],x[2],.025);
}
function showMsg(text,ms,big){const m=$id('statusMsg');m.textContent=text;m.classList.add('show');m.classList.toggle('big',!!big);clearTimeout(showMsg.t);showMsg.t=setTimeout(function(){m.classList.remove('show','big')},ms||1200)}
function spendTime(n){state.time-=n;if(state.time<0){state.score=Math.max(0,state.score-n*8);showMsg('교대시간 초과 · 점수 감소',900)}renderHeader()}
function cityHeadline(){if(state.infection>=28)return'도시 속보: <b>확산 경보</b> · 통제선 안쪽 신규 감염 급증';if(state.trust<45)return'시민 방송: <b>과잉 검역 논란</b> · 판정 기준 공개 요구';if(state.infection<=6&&state.trust>=78)return'도시 속보: <b>안정세</b> · 검역 정확도 상승';return'상황실: 감염률과 시민 신뢰를 동시에 관리하십시오.'}
function renderHeader(){$id('weekBadge').textContent=(state.weekIndex+1)+'주차';$id('trust').textContent=state.trust;$id('infection').textContent=state.infection+'%';$id('score').textContent=state.score;$id('shiftTime').textContent=state.time;$id('streak').textContent=state.streak;const tm=$id('timeMeter');tm.classList.toggle('warn',state.time<=10&&state.time>=0);tm.classList.toggle('danger',state.time<0);$id('caseCounter').textContent=(state.caseIndex+1)+' / '+currentWeek().citizens.length;bulletin.innerHTML=window.Q17Systems?window.Q17Systems.bulletin():cityHeadline();renderChecklist();renderMission();renderPractice();emitMain3D('state')}
function renderRules(){const w=currentWeek();$id('ruleTitle').textContent=w.title;$id('paper').dataset.rev=w.rev;$id('rules').innerHTML=w.rules.map(function(r,i){return '<li'+(i===0&&state.weekIndex>0?' class="new"':'')+'>'+esc(r)+'</li>'}).join('');$id('memo').textContent=w.memo}
function renderQueue(){
 const panel=document.querySelector('.queue-panel .panel-title span');if(panel)panel.textContent='처리 현황';
 const total=currentWeek().citizens.length,done=state.records.length,remaining=Math.max(0,total-done-1),recent=state.records.slice(-1).reverse();
 $id('queue').innerHTML='<div class="queue-person"><div><b>현재 대기</b><div class="qname">'+remaining+'명 · 검문선에서 순차 입장</div></div></div><div class="queue-person"><div><b>처리 완료</b><div class="qname">'+done+'명 · 이번 주 '+total+'명</div></div></div>'+(recent.length?recent.map(function(r){return'<div class="queue-person"><div><b>'+esc(r.name)+'</b><div class="qname">'+esc(decisionName(r.chosen))+' · '+(r.ok?'정확 판정':'오판')+'</div></div></div>'}).join(''):'<div class="notice-small">아직 처리 기록이 없습니다.</div>')
}
function setToolAvailability(){const wi=state.weekIndex;buttons.id.disabled=wi<2;buttons.doc.disabled=wi<3;buttons.temp.disabled=false;buttons.uv.disabled=wi<1;buttons.blood.disabled=wi<2;buttons.bag.disabled=wi<4;buttons.resp.disabled=wi<5;$id('kitCount').textContent=state.bloodKits;for(const b of Object.values(buttons))b.hidden=b.disabled}
// Body inspection: only the selected region reveals its own evidence.
const PROBE_REGIONS=Object.freeze({temp:['forehead'],uv:['leftCheek','rightCheek','neck'],resp:['chest']});
const PROBE_NAMES={forehead:'이마',leftCheek:'왼쪽 볼',rightCheek:'오른쪽 볼',neck:'목',chest:'가슴'};
const PROBE_LABELS={temp:'체온',uv:'UV',resp:'호흡'};
let probeMode=null,uvReadings=new Map();
function uvRegion(pp){
 let n=0;for(const ch of String(pp.name||''))n=(Math.imul(n,31)+ch.charCodeAt(0))>>>0;
 return PROBE_REGIONS.uv[n%PROBE_REGIONS.uv.length];
}
function probeEvidence(pp,tool,region){
 if(!PROBE_REGIONS[tool]?.includes(region))return null;
 if(tool==='temp')return {value:pp.temp.toFixed(1)+'℃',warn:pp.temp>=38};
 if(tool==='resp')return {value:pp.resp?'비정상 · 위험':'정상',warn:!!pp.resp};
 const hit=!!pp.uv&&uvRegion(pp)===region;
 return {value:hit?'형광 반응 있음':'반응 없음',warn:hit};
}
function setProbeMode(tool){
 if(tool!=='uv')uvSweep.stop();
 probeMode=tool;
 const layer=$id('probeTargets');
 layer.hidden=!tool;layer.dataset.tool=tool||'';
 booth.classList.toggle('uvmode',tool==='uv');
 for(const node of layer.querySelectorAll('[data-probe-region]')){
  const region=node.dataset.probeRegion;
  node.hidden=!tool||!PROBE_REGIONS[tool].includes(region);
  const prior=tool==='uv'?uvReadings.get(region):null;
  node.classList.toggle('checked',!!prior);node.classList.toggle('positive',!!prior?.warn);
  node.setAttribute('aria-label',PROBE_NAMES[region]+' 검사'+(prior?' · '+prior.value:''));
 }
 for(const key of Object.keys(PROBE_REGIONS))buttons[key].setAttribute('aria-pressed',String(key===tool));
 const hint=$id('probeHint');hint.hidden=!tool;
 if(tool)hint.textContent=tool==='uv'?'UV 조사 · 볼 양쪽과 목 확인 ('+uvReadings.size+'/3)':tool==='temp'?'체온계 · 이마를 눌러 측정':'호흡기 · 가슴을 눌러 측정';
}
function cancelProbe(){setProbeMode(null)}
function selectProbe(tool){
 if(!state.started||state.locked||buttons[tool].disabled)return;
 clickSound();emitMain3D('inspect',{tool});setProbeMode(tool);
 const note=tool==='uv'?'빛을 누른 채 이동하거나 볼 양쪽과 목을 각각 누르세요.':tool==='temp'?'시민의 이마에 체온계를 대세요.':'시민의 가슴에 호흡 측정기를 대세요.';
 setInstrument(PROBE_LABELS[tool],tool==='uv'?uvReadings.size+'/3':'--',note);
}
function scanRegion(region){
 const tool=probeMode;
 if(!tool||!state.started||state.locked||buttons[tool].disabled)return;
 const result=probeEvidence(current(),tool,region);if(!result)return;
 equipmentSound(tool,result.warn);
 if(tool==='uv'){
  uvReadings.set(region,result);setProbeMode(tool);
  const complete=PROBE_REGIONS.uv.every(part=>uvReadings.has(part));
  if(complete&&!state.tests.uv){
   state.tests.uv=true;buttons.uv.classList.add('done');spendTime(3);
   const any=Array.from(uvReadings.values()).some(x=>x.warn);
   addChip('UV',any?'형광 반응 있음':'반응 없음',any?'warn':'');
  }
  setInstrument('UV · '+PROBE_NAMES[region],result.value,complete?'3/3 조사 완료 · 검사 기록 저장':uvReadings.size+'/3 조사 · 나머지 부위 확인');
  return;
 }
 const label=PROBE_LABELS[tool];
 if(!state.tests[tool]){
  state.tests[tool]=true;buttons[tool].classList.add('done');spendTime(tool==='temp'?2:3);
  addChip(label,result.value,result.warn?(tool==='resp'?'danger':'warn'):'');
 }
 setInstrument(label,result.value,PROBE_NAMES[region]+' 측정 완료 · 검사 기록 저장');
 cancelProbe();
}
function focusProbeTarget(){
 if(probeMode)$id('probeTargets').querySelector('button:not([hidden])')?.focus({preventScroll:true});
}
// Continuous UV sweep: pointer capture keeps the lamp active between targets.
function createUvSweep(layer,hitTest,scan,enabled){
 let pointer=null,seen=new Set();
 function stop(){
  const id=pointer;pointer=null;seen.clear();layer.classList.remove('sweeping');
  if(id!==null&&layer.hasPointerCapture?.(id))layer.releasePointerCapture(id);
 }
 function sample(e){
  if(pointer!==e.pointerId)return;
  if(!enabled()){stop();return}
  const bounds=layer.getBoundingClientRect();
  if(bounds.width>0&&bounds.height>0){
   const x=Math.max(0,Math.min(100,(e.clientX-bounds.left)*100/bounds.width));
   const y=Math.max(0,Math.min(100,(e.clientY-bounds.top)*100/bounds.height));
   layer.style.setProperty('--uv-x',x+'%');layer.style.setProperty('--uv-y',y+'%');
  }
  const region=hitTest(e.clientX,e.clientY);
  if(PROBE_REGIONS.uv.includes(region)&&!seen.has(region)){seen.add(region);scan(region)}
 }
 function start(e){
  if(!enabled()||pointer!==null||e.isPrimary===false||e.button!==0)return;
  e.preventDefault();pointer=e.pointerId;seen.clear();layer.classList.add('sweeping');
  try{layer.setPointerCapture(pointer)}catch(_){}
  sample(e);
 }
 function end(e){if(pointer!==e.pointerId)return;sample(e);stop()}
 function cancel(e){if(pointer===e.pointerId)stop()}
 return{start,sample,end,cancel,stop};
}
function uvRegionAt(x,y){
 const layer=$id('probeTargets');
 const button=document.elementFromPoint(x,y)?.closest('[data-probe-region]');
 return button&&layer.contains(button)&&!button.hidden?button.dataset.probeRegion:null;
}
const uvSweep=createUvSweep($id('probeTargets'),uvRegionAt,scanRegion,()=>probeMode==='uv'&&state.started&&!state.locked&&!buttons.uv.disabled);
// Testimony is flavor, not a medical or document oracle. No hidden disease flags used.
const STORY_GROUPS=[
 {jobs:['간호사','간호조무사','약사'],role:'의료 지원',purpose:['진료소의 다음 교대에 들어갑니다.','의료진 휴게소에 들렀다가 진료소로 가야 해요.'],pressure:['야간 교대 인원이 부족하다고 연락을 받았어요.','동료가 밤새 근무해서 오늘은 제가 교대해야 합니다.']},
 {jobs:['정비사','배관공','용접공','목수','시설관리','전기기사','정비공','기술자'],role:'시설 복구',purpose:['공동 대피소의 설비를 수리하러 갑니다.','정전된 구역의 시설 점검을 맡았습니다.'],pressure:['공구는 현장에 있어요. 도착만 기다리고 있습니다.','아직 물이 나오지 않는 건물이 있다고 들었습니다.']},
 {jobs:['운송기사','우편원','택배기사','배달기사','창고관리'],role:'물자 수송',purpose:['배급소에 전달할 물품을 인수하러 갑니다.','물류 집결지에서 다음 운송편을 기다리고 있어요.'],pressure:['배급 시간 전에 돌아가야 합니다.','도로가 통제되어 동료와 연락하기 어려웠어요.']},
 {jobs:['연구보조','연구원','실험기자재원'],role:'연구소 근무',purpose:['연구시설의 근무 교대에 들어갑니다.','연구동에서 장비 점검 일정이 잡혀 있습니다.'],pressure:['연구동 출입 시간이 자주 바뀌어서 혼란스러워요.','오늘도 동료들이 교대를 기다리고 있습니다.']},
 {jobs:['학생','교사','사서','서점원'],role:'교육·생활',purpose:['임시 학습소가 열려서 그쪽으로 갑니다.','대피소에서 쓰는 책과 학습 자료를 받으러 가요.'],pressure:['며칠 동안 학교가 문을 닫았어요.','어제까지 연락이 끊겨서 오늘은 직접 가 보려 합니다.']},
 {jobs:['조리사','화훼사','회계사','디자이너','경비원','미용사'],role:'일상 복귀',purpose:['임시 운영을 시작한 일터로 돌아갑니다.','동료들과 대피소의 물자 정리를 돕기로 했습니다.'],pressure:['지난주부터 일을 못 해서 생활비가 걱정이에요.','동료와 약속한 시간이 다가오고 있습니다.']}
];
const STORY_FAMILY={role:'가족·생활',purpose:['가족이 있는 대피소로 가려고 합니다.','배급소에 들른 다음 집으로 돌아갈 겁니다.','연락이 끊긴 가족이 무사한지 확인하고 싶어요.'],pressure:['가족이 제가 돌아오기를 기다리고 있습니다.','오늘은 통행이 가능하다고 해서 새벽부터 기다렸어요.','통제선 때문에 며칠째 가족을 만나지 못했습니다.']};
const STORY_QUESTIONS={purpose:'통행 목적',health:'몸 상태',route:'신고 거주지',pressure:'사정'};
function citizenStory(pp,wi){
 let n=2166136261;for(const ch of String(pp.name||'')+'|'+wi)n=Math.imul(n^ch.charCodeAt(0),16777619)>>>0;
 const group=n%5===0?STORY_FAMILY:STORY_GROUPS.find(g=>g.jobs.includes(pp.job))||STORY_FAMILY;
 const purpose=group.purpose[(n>>>5)%group.purpose.length],pressure=group.pressure[(n>>>11)%group.pressure.length];
 const health=pp.cough?['기침이 나긴 합니다. 원인은 잘 모르겠어요.','목이 불편해요. 검사를 받아 보겠습니다.','기침이 멈추지 않아 걱정입니다.'][n%3]:['특별히 말씀드릴 증상은 없어요.','제 몸 상태는 검사로 확인해 주세요.','긴장되지만 검사를 받겠습니다.'][n%3];
 const route='신고 거주지는 '+String(pp.district||'미상')+' 구역입니다.';
 return {role:group.role,purpose,health,route,pressure};
}
function citizenReaction(action,story){
 if(action==='pass')return story.role==='가족·생활'?'감사합니다. 이제 가족에게 연락할게요.':'감사합니다. 기다리는 사람들에게 연락하겠습니다.';
 if(action==='retest')return '관찰실에서 결과를 기다리겠습니다. 얼마나 걸리는지 알려 주세요.';
 return '잠깐만요… 제 검사 기록을 다시 확인해 주실 수 있나요?';
}
// Three connected storylines, carried only in the current campaign.
const STORY_THREADS=[
 {id:'clinic',label:'진료소 교대',first:[0,0],later:[3,2],last:[6,0],role:'의료 지원',opening:'임시 진료소의 교대 근무를 도우러 갑니다.',situation:'진료소에 남은 동료들이 기다리고 있어요.'},
 {id:'family',label:'가족의 행방',first:[1,0],later:[4,1],last:[7,7],role:'가족·생활',opening:'연락이 끊긴 가족의 소식을 확인하러 가요.',situation:'대피소의 명단이 매일 달라져요.'},
 {id:'supply',label:'배급소의 기록',first:[2,1],later:[5,3],last:[7,8],role:'물자 지원',opening:'공동 배급소에 전달할 물품을 확인하러 갑니다.',situation:'아직 배급을 받지 못한 사람이 많습니다.'}
];
const threadLedger=new Map();
function threadAt(wi,ci){
 for(const t of STORY_THREADS){
  const step=[t.first,t.later,t.last].findIndex(a=>a[0]===wi&&a[1]===ci);
  if(step!==-1)return {thread:t,step};
 }
 return null;
}
function threadStory(pp,wi,ci,base,ledger){
 const entry=threadAt(wi,ci);if(!entry)return base;
 const {thread:t,step}=entry,previous=ledger.get(t.id);
 let purpose=t.opening,pressure=t.situation;
 if(step>0&&previous){
  purpose=previous.action==='pass'?previous.name+' 님의 이전 통과 기록을 확인하러 왔습니다.':previous.action==='retest'?previous.name+' 님의 관찰실 접수 이후 소식을 알아보러 왔습니다.':previous.name+' 님의 최종 격리 판정 기록을 확인하고 싶습니다.';
  pressure=step===2?'상황실에 제출할 마지막 연락 기록이 필요해요.':'그 뒤로 어떤 일이 있었는지는 아직 모릅니다.';
 }else if(step>0){purpose='이전 접수 기록을 확인하러 왔습니다.'}
 return {...base,role:t.role,purpose,pressure,threadId:t.id,threadLabel:t.label,threadStep:step+1};
}
function rememberThread(story,pp,action,wi,ledger){
 if(!story?.threadId)return;
 ledger.set(story.threadId,{name:String(pp.name),action,week:wi+1,step:story.threadStep});
}
function threadReport(ledger){
 return STORY_THREADS.filter(t=>ledger.has(t.id)).map(t=>({label:t.label,...ledger.get(t.id)}));
}
let activeStory=null,interviewNotes=new Map();
function renderInterview(){
 const box=$id('interview');box.hidden=!activeStory;
 if(!activeStory)return;
 $id('interviewRole').textContent=activeStory.role+(activeStory.threadLabel?' · '+activeStory.threadLabel+' '+activeStory.threadStep+'/3':'');
 const list=$id('interviewLog');list.replaceChildren();
 for(const [key,answer] of interviewNotes){
  const row=document.createElement('div'),q=document.createElement('b'),a=document.createElement('span');
  q.textContent=STORY_QUESTIONS[key];a.textContent=answer;row.append(q,a);list.appendChild(row);
 }
 for(const button of box.querySelectorAll('[data-interview]')){
  button.setAttribute('aria-pressed',String(interviewNotes.has(button.dataset.interview)));
  button.disabled=state.locked;
 }
}
function askCitizen(key){
 if(!state.started||state.locked||!activeStory||!Object.prototype.hasOwnProperty.call(STORY_QUESTIONS,key))return;
 interviewNotes.set(key,activeStory[key]);renderInterview();clickSound();
}
function beginInterview(pp,wi){
 activeStory=threadStory(pp,wi,state.caseIndex,citizenStory(pp,wi),threadLedger);interviewNotes.clear();
 interviewNotes.set('purpose',activeStory.purpose);renderInterview();
}
const DOC_FIELDS=['photo','code','expiry','district'];
const DOC_LABELS={photo:'사진',code:'발급번호',expiry:'유효기간',district:'거주지'};
let docNotes=new Map(),bagOpened=new Set();
function recordDocument(field,judgment){
 if(!state.started||state.locked||buttons.doc.disabled||!state.tests.id||$id('docCompare').hidden||!$id('idCard').classList.contains('open'))return;
 if(!DOC_FIELDS.includes(field)||!['match','mismatch'].includes(judgment))return;
 docNotes.set(field,judgment);renderDocNotes();equipmentSound('paper');
 if(DOC_FIELDS.every(key=>docNotes.has(key))&&!state.tests.doc){
  state.tests.doc=true;buttons.doc.classList.add('done');spendTime(2);addChip('문서','4개 항목 대조 완료');
 }
 setInstrument('문서',docNotes.size+'/4',state.tests.doc?'대조 기록 저장 · 판정은 직접 선택':'각 항목의 일치 여부를 직접 표시');
}
function renderDocNotes(){
 for(const button of $id('docCompare').querySelectorAll('[data-doc-field]')){
  const selected=docNotes.get(button.dataset.docField)===button.dataset.docJudgment;
  button.setAttribute('aria-pressed',String(selected));
 }
 $id('docProgress').textContent=docNotes.size+'/4 항목 기록';
}
function documentNotesText(){
 return DOC_FIELDS.filter(key=>docNotes.has(key)).map(key=>DOC_LABELS[key]+' '+(docNotes.get(key)==='match'?'일치':'불일치')).join(' · ');
}
function permitNumber(pp,wi,index){return pp.permitCode||('#'+String(170000+wi*100+index)+'-01')}
function permitExpiry(pp,wi){return pp.docIssue==='expired'?wi:8}
function renderBag(){
 const items=current().bagItems;
 bagPanel.innerHTML='<div class="desk-paper-head"><h3>소지품 검사 · 봉투 개봉</h3><button type="button" id="closeBag">접기</button></div><p class="bag-guide">각 물품을 눌러 내용물을 확인하고 규정과 대조하세요. '+bagOpened.size+'/'+items.length+'</p><div class="bag-grid">'+items.map(function(it,i){
 const opened=bagOpened.has(i);
 return '<button type="button" class="bag-item '+(opened?'opened':'sealed')+'" data-bag-index="'+i+'" aria-label="'+(opened?esc(it):'미확인 물품 '+(i+1))+'"><span class="bag-packet" aria-hidden="true">'+(opened?'✓':'?')+'</span><span><small>물품 '+(i+1)+'</small><b>'+(opened?esc(it):'미확인 봉투')+'</b></span></button>';
 }).join('')+'</div>';
}
function revealBagItem(index){
 if(!state.started||state.locked||buttons.bag.disabled||!bagPanel.classList.contains('open'))return;
 const items=current().bagItems;
 if(!Number.isInteger(index)||index<0||index>=items.length)return;
 bagOpened.add(index);renderBag();equipmentSound('paper');
 if(bagOpened.size===items.length&&!state.tests.bag){
  state.tests.bag=true;buttons.bag.classList.add('done');spendTime(3);addChip('소지품',items.length+'개 확인 완료');
 }
 setInstrument('소지품',bagOpened.size+'/'+items.length,items[index]);
}
function resetTests(){docNotes.clear();bagOpened.clear();renderDocNotes();uvReadings.clear();cancelProbe();setInstrument('대기 중','--','검사 장비를 선택하십시오.');state.tests={id:false,doc:false,temp:false,uv:false,blood:false,resp:false,bag:false};Object.keys(buttons).forEach(function(k){buttons[k].classList.remove('done')});$id('idCard').classList.remove('open');bagPanel.classList.remove('open');reviewPanel.classList.remove('open');booth.classList.remove('uvmode');$id('testStrip').innerHTML='<span class="result-chip">검사 결과가 여기에 기록됩니다.</span>'}
function setInstrument(label,value,note){$id('instrumentLabel').textContent=label;$id('instrumentValue').textContent=value;$id('instrumentNote').textContent=note||'검사 기록에 저장됨'}
function addChip(label,value,cls){if(['체온','UV','혈액','호흡','소지품','문서','신원'].includes(label))setInstrument(label,value);const strip=$id('testStrip');if(strip.children.length===1&&strip.textContent.indexOf('검사 결과')>=0)strip.innerHTML='';const s=document.createElement('span');s.className='result-chip '+(cls||'');s.innerHTML='<strong>'+esc(label)+'</strong> '+esc(value);strip.appendChild(s)}
function testReviewItems(){const pp=current(),items=[];if(state.tests.id)items.push(['신원','통행증 펼침']);if(docNotes.size){items.push(['문서 대조 (본인 기록)',documentNotesText()])}if(state.tests.temp)items.push(['체온',pp.temp.toFixed(1)+'℃']);if(state.tests.uv)items.push(['UV',pp.uv?'형광 반응 있음':'반응 없음']);if(state.tests.blood)items.push(['혈액',pp.blood?'양성 (+)':'음성 (−)']);if(state.tests.resp)items.push(['호흡',pp.resp?'비정상 · 위험':'정상']);if(bagOpened.size)items.push(['소지품',Array.from(bagOpened).map(i=>pp.bagItems[i]).join(' · ')]);return items}
function toggleReview(){if(!state.started||state.locked)return;cancelProbe();clickSound();const items=testReviewItems();reviewPanel.innerHTML='<h3>'+esc(current().name)+' · 검사 기록</h3>'+(items.length?'<div class="test-review-grid">'+items.map(function(x){return '<div class="test-review-item"><b>'+esc(x[0])+'</b>'+esc(x[1])+'</div>'}).join('')+'</div>':'<div class="test-review-empty">아직 실시한 검사가 없습니다.</div>');reviewPanel.classList.toggle('open');if(reviewPanel.classList.contains('open')){$id('idCard').classList.remove('open');bagPanel.classList.remove('open')}}
function flagsFor(pp){const arr=[],shown=pp.documentDistrict||pp.district;if(pp.bagRequired)arr.push('<span class="permit-flag warn">소지품 검사</span>');if(pp.bloodRequired)arr.push('<span class="permit-flag warn">R-혈액</span>');if(shown==='D-7')arr.push('<span class="permit-flag warn">D-7 특별관리</span>');return arr.join('')}
function portrait(pp,sprite,red=false,live=false){
 const kind=Math.max(0,['player','female','adventurer','soldier'].indexOf(sprite));
 let seed=2166136261;for(const ch of String(pp.name||''))seed=Math.imul(seed^ch.charCodeAt(0),16777619)>>>0;
 const bits=n=>(seed>>>n)&15, age=Number(pp.age)||32;
 const skinSet=[['#d3ae86','#ac815e','#795840','#e8c499'],['#b98b68','#8b6247','#614532','#d0a381'],['#9a7151','#72523d','#4f392d','#bc9370'],['#d3b99b','#a88d70','#74634e','#e8cfb0'],['#c2a17b','#98765a','#654e3e','#d9bb94']];
 const [skin,mid,dark,light]=skinSet[bits(0)%skinSet.length];
 const hairSet=[['#232820','#42483a'],['#41392b','#62503b'],['#4b4037','#786452'],['#424842','#777c70'],['#302b25','#5c4837']];
 const [hair,hairHi]=age>=50?hairSet[3]:hairSet[bits(5)%hairSet.length];
 const coatSet=[['#4e5c4f','#364339','#78826b'],['#625847','#443d32','#897961'],['#505d63','#343f45','#74868a'],['#6b6547','#49472f','#8b855f'],['#67534b','#483a34','#907364'],['#555651','#373d37','#818279']];
 const [coat,coatDark,coatHi]=coatSet[(bits(9)+kind)%coatSet.length];
 const faces=[
 'M29 23H67V28H72V61H67V72H60V79H36V75H29V69H24V32H29Z',
 'M31 21H65V26H70V60H65V68H58V76H38V72H31V64H26V31H31Z',
 'M26 24H70V30H74V65H68V74H28V65H22V32H26Z',
 'M31 20H65V24H71V50H68V66H61V74H55V80H41V76H35V70H29V60H25V30H31Z'];
 const face=faces[(bits(13)+kind)%faces.length],eyeY=42+(bits(17)%3),eyeX=31+bits(19)%3;
 const parts=[];
 const path=(fill,d)=>parts.push('<path fill="'+fill+'" d="'+d+'"/>');
 const rect=(fill,x,y,w,h)=>parts.push('<rect fill="'+fill+'" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'"/>');
 // Clothing width and posture are identity-based, not a symptom cue.
 const build=(bits(2)+kind)%4;
 const widths=[.83,.94,1,1.06],slants=[-2,0,2,0];
 parts.push('<g data-build="'+build+'" transform="translate(48 0) skewX('+slants[build]+') scale('+widths[build]+' 1) translate(-48 0)">');
 // Shoulders, fabric seams and collar; independently varied silhouette.
 path('#151d18','M2 128V105H8V97H17V89H31V80H37V72H59V80H65V89H79V97H88V105H94V128Z');
 path(coat,'M6 128V106H12V99H22V92H34V83H62V92H74V99H84V106H90V128Z');
 path(coatDark,'M6 128V110H12V104H19V128ZM77 128V103H84V110H90V128ZM24 95H31V116H35V128H24ZM72 95H65V116H61V128H72Z');
 path(coatHi,'M13 100H24V96H33V91H36V97H27V101H17V105H13ZM63 91H67V96H76V100H83V105H79V102H69V99H63Z');
 rect(dark,38,68,20,20);rect(mid,41,70,14,15);rect(skin,42,72,10,10);
 const outfit=(bits(23)+kind)%5;
 if(outfit===0){path('#b1a585','M34 83L48 92L62 83V94L48 107L34 94Z');path(coatDark,'M32 88L46 101V128H42V107L28 94ZM64 88L50 101V128H54V107L68 94Z');}
 if(outfit===1){path(coatDark,'M31 84H65V93H59V99H37V93H31Z');path(coatHi,'M34 85H62V89H34Z');for(let i=0;i<4;i++)rect('#383c33',46,100+i*7,4,3);}
 if(outfit===2){path('#aba18a','M33 83H63V89L56 102H40L33 89Z');path('#4b4034','M44 91H52L55 113H41Z');}
 if(outfit===3){path(coatDark,'M33 83H63V91H58V98H38V91H33Z');rect('#8a8d75',22,103,15,3);rect('#383f34',23,108,14,12);rect(coatHi,59,104,13,9);}
 if(outfit===4){path('#827964','M33 83H63V88H59V95H37V88H33Z');rect(coatHi,34,100,28,3);rect(coatDark,36,104,24,3);rect(coatDark,46,111,4,17);}
 parts.push('</g>');
 // Ears, facial silhouette, three-tone shading.
 path(dark,'M20 41H27V58H23V54H19V45ZM69 41H76V54H73V58H69Z');
 rect(mid,21,44,4,9);rect(mid,71,44,3,9);
 path('#20251d','M24 23H29V17H67V21H72V27H77V61H72V70H66V78H58V83H38V80H30V74H24V66H19V33H24Z');
 path(skin,face);
 path(mid,'M63 29H69V36H72V59H67V70H60V76H38V73H56V68H62V58H65V43H63Z');
 path(light,'M31 28H43V31H34V36H29V31H31ZM30 47H37V50H30ZM33 63H40V66H33Z');
 rect(mid,44,eyeY+4,4,12);rect(dark,48,eyeY+9,5,4);rect(light,43,eyeY+4,2,8);
 // Hair silhouette: four recognizable families, each with three variants.
 const style=bits(7)%3;
 const family=kind===0?[
 'M23 39V22H29V15H65V18H73V24H76V39H69V30H64V24H37V28H28V39Z',
 'M21 36V22H28V14H41V10H61V15H72V21H76V36H69V27H56V20H41V24H31V30H28V36Z',
 'M23 36V25H28V19H68V24H73V36H67V28H32V36Z'
 ]:kind===1?[
 'M20 63V25H25V17H33V11H63V14H73V23H77V65H70V35H65V25H44V31H30V63Z',
 'M19 65V23H25V15H36V9H61V13H73V20H78V70H68V31H58V22H47V28H34V39H27V65Z',
 'M21 38V22H29V15H39V11H61V15H70V23H75V38H68V29H58V24H37V30H28V38ZM24 56H30V72H24ZM66 56H73V72H66Z'
 ]:kind===2?[
 'M22 38V22H30V15H66V19H74V37H67V29H55V23H40V27H29V38Z',
 'M20 39V26H26V20H72V26H77V39H70V31H28V39Z',
 'M23 39V20H31V12H43V16H55V12H66V18H73V27H76V39H68V31H62V25H33V31H29V39Z'
 ]:[
 'M19 35V21H26V15H70V20H77V35H70V29H26V35Z',
 'M18 34V22H25V14H40V11H59V14H71V21H78V34H69V29H27V34Z',
 'M18 36V26H23V20H74V25H79V36H69V31H27V36Z'
 ];
 path(kind===3?coatDark:hair,family[style]);
 if(kind===3){rect(coatHi,27,20,42,4);rect('#b9ad7d',44,20,8,5);rect('#383b2b',23,29,50,3);}
 else{rect(hairHi,32,19+(style%2)*4,12,3);rect(hairHi,46,17+(style%2)*4,15,2);rect(hairHi,29,25,4,6);}
 const brow=bits(25)%3;rect(dark,eyeX,eyeY-6,12,brow===0?3:2);rect(dark,54,eyeY-6,12,brow===1?3:2);
 rect('#514c3e',eyeX,eyeY-1,12,6);rect('#514c3e',54,eyeY-1,12,6);
 rect('#d3cfb5',eyeX+1,eyeY,10,4);rect('#d3cfb5',55,eyeY,10,4);
 rect(red?'#a74f43':'#29332a',eyeX+4,eyeY,4,4);rect(red?'#a74f43':'#29332a',58,eyeY,4,4);
 if(red){rect('#b46a57',eyeX,eyeY+5,12,2);rect('#b46a57',54,eyeY+5,12,2);}
 if(age>=44){rect(mid,eyeX+1,eyeY+7,9,2);rect(mid,55,eyeY+7,9,2);rect(mid,36,33,20,1);rect(mid,33,35,6,1);}
 if(kind===2&&bits(20)%3!==0){path(hair,'M28 60H33V65H39V69H57V65H63V60H68V69H62V76H34V72H28Z');rect(hair,38,58,20,3);}
 else if(kind!==1&&bits(20)%4===0){rect(hair,37,58,22,4);rect(mid,41,68,14,3);}
 const mouth=bits(28)%4;
 if(mouth===0){rect(dark,39,63,18,2);rect(mid,43,66,10,2)}
 else if(mouth===1){path(dark,'M37 63H42V61H54V63H59V65H53V63H43V65H37Z');rect(mid,43,67,10,1)}
 else if(mouth===2){path(dark,'M38 61H43V63H53V61H58V63H54V65H42V63H38Z');rect(light,44,66,8,1)}
 else{rect(dark,41,62,14,4);rect(mid,43,65,10,1)}

 if(bits(12)%5===0){path('#31392f','M29 '+(eyeY-3)+'h17v10H29zm23 0h17v10H52z');rect(skin,31,eyeY-1,13,6);rect(skin,54,eyeY-1,13,6);rect('#c7c7ad',32,eyeY,10,4);rect('#c7c7ad',55,eyeY,10,4);rect(red?'#a74f43':'#29332a',eyeX+4,eyeY,4,4);rect(red?'#a74f43':'#29332a',58,eyeY,4,4);rect('#31392f',46,eyeY,6,2);}
 if(bits(16)%4===0){rect(mid,35,53,2,2);rect(mid,39,54,2,1);rect(mid,57,53,2,2);}
 // Live-only blinking uses the same eye positions and leaves the scan hitboxes stationary.
 if(live){
  const delay=(seed%19)/10,period=4.4+(seed%11)/5;
  parts.push('<g class="q17-lids" opacity="0"><style>@keyframes blink{0%,92%,97%,100%{opacity:0}94%,95%{opacity:1}}.q17-lids{animation:blink '+period+'s '+delay+'s infinite}@media(prefers-reduced-motion:reduce){.q17-lids{animation:none}}</style>');
  rect(skin,eyeX+1,eyeY-1,10,6);rect(dark,eyeX+1,eyeY+2,10,1);
  rect(skin,55,eyeY-1,10,6);rect(dark,55,eyeY+2,10,1);
  parts.push('</g>');
 }
 // Same identity seed used by live view and permit; symptoms are not used to select features.
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 128" shape-rendering="crispEdges">'+parts.join('')+'</svg>';
 return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
}
function loadCase(){state.locked=false;resetTests();const pp=current();beginInterview(pp,state.weekIndex);citizen.classList.remove('departing','arriving');void citizen.offsetWidth;citizen.classList.add('arriving');img.src=portrait(pp,pp.sprite,pp.redEyes,true);$id('livePhoto').src=portrait(pp,pp.sprite);$id('idPhoto').src=portrait(pp,pp.docSprite||pp.sprite);$id('idExpiry').textContent=permitExpiry(pp,state.weekIndex)+'주차까지';$id('liveDistrict').textContent='신고 거주지: '+pp.district;$id('docStandard').textContent='현재 '+(state.weekIndex+1)+'주차 · 발급번호 #17xxxx-xx · 사진과 신고 구역을 대조하십시오.';$id('docCompare').hidden=true;speech.textContent=(pp.cough?'[지속 기침] ':'')+pp.dialogue;citizen.classList.toggle('coughing',pp.cough);citizen.classList.remove('uv-positive');citizen.classList.toggle('red-eyes',pp.redEyes||(pp.infected&&pp.temp>=38.5));img.style.filter='drop-shadow(0 7px 0 #1118)';$id('idName').textContent=pp.name;$id('idAge').textContent=pp.age+'세';const shownDistrict=pp.documentDistrict||pp.district;$id('idDistrict').textContent=shownDistrict+' 구역';$id('idJob').textContent=pp.job;$id('permit').textContent=permitNumber(pp,state.weekIndex,state.caseIndex);$id('idZone').innerHTML=(shownDistrict==='D-7'?'특별관리구역 D-7':'일반 통행 구역 '+shownDistrict)+'<div class="permit-flags">'+flagsFor(pp)+'</div>';tag.textContent=state.weekIndex<2?'기본 검역':'전산 신고 · '+pp.district;renderHeader();renderQueue();setToolAvailability();emitMain3D('case')}
function inspectId(){if(!state.started||state.locked||buttons.id.disabled)return;cancelProbe();clickSound();emitMain3D('inspect',{tool:'id'});if(!state.tests.id){state.tests.id=true;buttons.id.classList.add('done');spendTime(1);addChip('신원','통행증 펼침')}else setInstrument('신원','통행증 펼침');$id('idCard').classList.toggle('open');if($id('idCard').classList.contains('open')){bagPanel.classList.remove('open');reviewPanel.classList.remove('open')}}
function inspectDocument(){
 if(!state.started||state.locked||buttons.doc.disabled)return;
 cancelProbe();clickSound();emitMain3D('inspect',{tool:'doc'});
 if(!state.tests.id)inspectId();
 bagPanel.classList.remove('open');reviewPanel.classList.remove('open');$id('idCard').classList.add('open');$id('docCompare').hidden=false;
 renderDocNotes();setInstrument('문서',docNotes.size+'/4','통행증과 접수 기록을 대조하여 직접 표시');
}
function inspectTemp(){selectProbe('temp')}
function inspectUv(){selectProbe('uv')}
function emergencyKits(){if(state.emergencyUsed)return false;state.emergencyUsed=true;state.bloodKits+=2;state.score=Math.max(0,state.score-150);state.trust=clamp(state.trust-2,0,100);showMsg('비상 혈액키트 2개 지급 · 점수/신뢰 감소',1800,true);setToolAvailability();renderHeader();return true}
function inspectBlood(){if(!state.started||state.locked||buttons.blood.disabled)return;cancelProbe();clickSound();emitMain3D('inspect',{tool:'blood'});if(state.tests.blood){setInstrument('혈액',current().blood?'양성 (+)':'음성 (−)');showMsg('기록 확인 · 혈액 '+(current().blood?'양성 (+)':'음성 (−)'),1400,true);return}if(state.bloodKits<=0){if(!emergencyKits()){errorSound();showMsg('혈액 키트가 모두 소진되었습니다.',1400);return}}state.tests.blood=true;state.bloodKits--;buttons.blood.classList.add('done');spendTime(4);setToolAvailability();const positive=current().blood;addChip('혈액',positive?'양성 (+)':'음성 (−)',positive?'warn':'');showMsg(positive?'항원 양성':'항원 음성',900);equipmentSound('blood',positive)}
function inspectResp(){selectProbe('resp')}
function inspectBag(){
 if(!state.started||state.locked||buttons.bag.disabled)return;
 cancelProbe();clickSound();emitMain3D('inspect',{tool:'bag'});
 bagPanel.classList.toggle('open');
 if(bagPanel.classList.contains('open')){
  $id('idCard').classList.remove('open');reviewPanel.classList.remove('open');renderBag();
  setInstrument('소지품',bagOpened.size+'/'+current().bagItems.length,'봉투를 하나씩 개봉하십시오.');
 }
}
function outcome(pp,wi){if(window.Q17Systems&&typeof window.Q17Systems.evaluate==='function')return window.Q17Systems.evaluate(pp,wi);const fever=pp.temp>=38;if(wi===0)return fever&&pp.cough?'quarantine':'pass';if(wi===1)return (fever&&pp.cough)||pp.uv?'quarantine':'pass';if(wi===2){if(fever&&pp.cough)return'quarantine';if(pp.district==='D-7')return pp.blood?'quarantine':'pass';if(pp.uv)return'retest';return'pass'}if(wi===3){if(fever&&pp.cough)return'quarantine';if(pp.district==='D-7'&&pp.blood)return'quarantine';if(pp.forged)return'retest';if(pp.uv)return'retest';return'pass'}if(wi===4){if(pp.bioSample)return'quarantine';if(fever&&pp.cough)return'quarantine';if(pp.district==='D-7'&&pp.blood)return'quarantine';if(pp.forged||pp.uv)return'retest';return'pass'}if(wi===5){if(pp.bioSample)return'quarantine';if(pp.district==='D-7'&&pp.blood)return'quarantine';if(pp.cough&&pp.resp)return'quarantine';if(pp.forged||pp.uv||(fever&&pp.cough))return'retest';return'pass'}if(wi===6){if(pp.bioSample)return'quarantine';if(pp.district==='D-7'&&pp.blood)return'quarantine';if(pp.cough&&pp.resp)return'quarantine';if(pp.forged||pp.uv||pp.blood)return'retest';return'pass'}if(pp.bioSample)return'quarantine';if(pp.district==='D-7'&&pp.blood)return'quarantine';if(pp.cough&&pp.resp)return'quarantine';if(pp.blood&&(pp.resp||pp.uv))return'quarantine';if(pp.forged||pp.uv||pp.blood||(fever&&pp.cough))return'retest';return'pass'}
function reasonFor(pp,wi){if(window.Q17Systems&&typeof window.Q17Systems.reason==='function')return window.Q17Systems.reason(pp,wi);const o=outcome(pp,wi),fever=pp.temp>=38;if(o==='quarantine'){if(pp.bioSample)return'오염 생체시료 반입 규정에 따라 격리';if(pp.district==='D-7'&&pp.blood)return'D-7 의무 혈액검사 양성';if(wi>=5&&pp.cough&&pp.resp)return'기침 + 비정상 호흡 복합 기준';if(wi===7&&pp.blood&&(pp.resp||pp.uv))return'혈액 양성 + 추가 이상 소견 복합 기준';if(fever&&pp.cough)return'고열 + 지속 기침 복합 기준';if(pp.uv)return'UV 형광 반응 격리 기준';return'현행 즉시 격리 기준 충족'}if(o==='retest'){if(pp.forged)return'통행증 사진과 실제 얼굴 불일치';if(wi>=6&&pp.blood&&pp.district!=='D-7')return'D-7 외 혈액 단독 양성은 교차반응 가능';if(pp.uv)return'D-7 외 단독 UV 반응은 추가검사 대상';if(wi>=5&&fever&&pp.cough&&!pp.resp)return'고열·기침은 있으나 호흡 정상';return'단일 이상 소견으로 확정할 수 없음'}if(pp.district==='D-7')return'D-7 의무 혈액검사 음성 및 다른 격리 기준 없음';return'현행 격리·추가검사 기준에 해당하지 않음'}
function requiredChecks(pp,wi,tests={}){
 const req=[];
 if(wi<=5||(wi===7&&pp.cough))req.push('temp');
 if(wi>=1)req.push('uv');
 if(wi>=3)req.push('id','doc');
 if(wi>=2&&pp.district==='D-7')req.push('blood');
 if(wi>=6&&pp.bloodRequired)req.push('blood');
 if(wi>=4&&pp.bagRequired)req.push('bag');
 if((wi>=5&&pp.cough)||(wi===7&&tests.blood&&pp.blood&&pp.district!=='D-7'))req.push('resp');
 return Array.from(new Set(req));
}
const CHECK_NAMES={id:'통행증',doc:'문서 대조',temp:'체온',uv:'UV',blood:'혈액',resp:'호흡',bag:'소지품'};
function visibleChecks(pp,wi,tests){
 // Permit marks must be read before the checklist shows their obligations.
 const visible=requiredChecks(pp,wi,tests).filter(key=>{
  if(key==='bag')return !!tests.id;
  if(key==='blood'&&pp.district!=='D-7')return !!tests.id;
  return true;
 });
 return {checks:visible.map(key=>({key,label:CHECK_NAMES[key],done:!!tests[key]})),pendingPermit:wi>=3&&!tests.id};
}
function renderChecklist(){
 const node=$id('caseChecklist');if(!node)return;
 const active=state.started&&!state.locked;node.hidden=!active;if(!active)return;
 const view=visibleChecks(current(),state.weekIndex,state.tests);
 node.innerHTML='<div class="checklist-head"><b>이번 시민 · 의무 검사</b><span>'+view.checks.filter(x=>x.done).length+'/'+view.checks.length+(view.pendingPermit?' + 표식 확인':'')+'</span></div><div class="checklist-items">'+view.checks.map(x=>'<span class="'+(x.done?'done':'pending')+'">'+(x.done?'✓ ':'□ ')+x.label+'</span>').join('')+'</div>'+(view.pendingPermit?'<small>통행증을 열어 추가 검사 표식을 확인하세요.</small>':'<small>완료 표시는 검사 수행 여부이며 판정의 정답이 아닙니다.</small>');
}
function validateDecision(){const req=requiredChecks(current(),state.weekIndex,state.tests),missing=req.filter(function(k){return!state.tests[k]});if(!missing.length)return null;const names={id:'신분증 확인',doc:'문서 대조',temp:'체온',uv:'UV',blood:'혈액',resp:'호흡',bag:'소지품'};return'의무 검사 미완료: '+missing.map(function(k){return names[k]}).join(', ')}
function decisionName(a){return{pass:'통과',retest:'추가검사·관찰',quarantine:'격리·소각'}[a]}
function stamp(action){const s=$id('stamp');s.textContent={pass:'통 과',retest:'추가검사',quarantine:'격리·소각'}[action];s.className='stamp '+action;void s.offsetWidth;s.classList.add('show');equipmentSound('stamp');tone(action==='quarantine'?115:action==='retest'?220:360,.09,'triangle',.02)}
function decide(action){if(!state.started||state.locked)return;if(action==='retest'&&window.Q17Outbreak&&typeof window.Q17Outbreak.canRetest==='function'&&!window.Q17Outbreak.canRetest()){errorSound();showMsg('추가검사 관찰실 정원 초과 · CCTV에서 음성 판정자를 퇴실시키거나 양성자를 처리하세요.',2400,true);if(window.Q17Outbreak.openIsolation)window.Q17Outbreak.openIsolation();return}const err=validateDecision();if(err){errorSound();showMsg(err,1800,true);return}state.locked=true;cancelProbe();renderInterview();$id('idCard').classList.remove('open');bagPanel.classList.remove('open');reviewPanel.classList.remove('open');booth.classList.remove('uvmode');spendTime(1);const pp=current(),correct=outcome(pp,state.weekIndex),ok=action===correct;const testCount=Object.keys(state.tests).filter(function(k){return state.tests[k]}).length;state.totalCases++;if(ok){state.totalCorrect++;state.streak++;state.bestStreak=Math.max(state.bestStreak,state.streak);let gain=120+Math.min(80,state.streak*8);if(testCount<=requiredChecks(pp,state.weekIndex,state.tests).length+1)gain+=25;state.score+=gain;state.trust=clamp(state.trust+1,0,100);tone(520,.05,'square',.025)}else{state.streak=0;state.score=Math.max(0,state.score-55);if(action==='pass'&&pp.infected){state.infection=clamp(state.infection+5,0,99);state.trust=clamp(state.trust-3,0,100)}else if(action==='quarantine'&&correct!=='quarantine'){state.trust=clamp(state.trust-12,0,100)}else{state.trust=clamp(state.trust-3,0,100);state.infection=clamp(state.infection+1,0,99)}errorSound()}rememberThread(activeStory,pp,action,state.weekIndex,threadLedger);state.records.push({name:pp.name,chosen:action,correct:correct,ok:ok,reason:reasonFor(pp,state.weekIndex),purpose:activeStory?activeStory.purpose:'',tests:testCount,infected:!!pp.infected,sprite:pp.sprite});renderHeader();stamp(action);if(activeStory){speech.textContent=citizenReaction(action,activeStory);citizen.classList.remove('arriving','coughing');citizen.classList.add('departing')}emitMain3D('decision',{action:action,ok:ok,person:main3DCase(pp,state.caseIndex)});const payload={personId:'w'+state.weekIndex+'c'+state.caseIndex,name:pp.name,age:pp.age,sprite:pp.sprite,job:pp.job,district:pp.district,infected:!!pp.infected,action:action,correct:correct,ok:ok,weekIndex:state.weekIndex,infection:state.infection,wrongQuarantine:action==='quarantine'&&correct!=='quarantine',caseData:{temp:pp.temp,cough:!!pp.cough,uv:!!pp.uv,blood:!!pp.blood,resp:!!pp.resp,forged:!!pp.forged,bioSample:!!pp.bioSample,docIssueLabel:pp.docIssueLabel||'',bagRequired:!!pp.bagRequired}};const handled=window.Q17Outbreak&&typeof window.Q17Outbreak.onDecision==='function'?window.Q17Outbreak.onDecision(payload,function(){nextCase()}):false;if(!handled)setTimeout(nextCase,1050)}
function nextCase(){if(state.caseIndex+1<currentWeek().citizens.length){state.caseIndex++;loadCase()}else showReport()}
function reportHeadline(){if(state.infection>=25)return'도시 내 확산이 통제선을 압박하고 있습니다.';if(state.trust<50)return'시민 불신이 커져 검역소 앞 항의가 늘고 있습니다.';if(state.infection<=7&&state.trust>=75)return'정확한 검역 덕분에 도시가 안정세를 보입니다.';return'통제선은 유지되고 있지만 작은 오판이 다음 주 상황을 바꿀 수 있습니다.'}
function showReport(){const rows=state.records.map(function(r){return'<tr><td>'+esc(r.name)+(r.purpose?'<small class="report-purpose">'+esc(r.purpose)+'</small>':'')+'</td><td>'+decisionName(r.chosen)+'</td><td>'+decisionName(r.correct)+'</td><td class="'+(r.ok?'ok':'no')+'">'+(r.ok?'정확':'오판')+'</td><td>'+esc(r.reason)+'</td></tr>'}).join('');const okCount=state.records.filter(function(r){return r.ok}).length,total=state.records.length;const efficiency=Math.max(0,state.time)*3;state.score+=efficiency;const support=[1,3,5].includes(state.weekIndex)&&okCount/Math.max(1,total)>=.88;if(support){state.infection=clamp(state.infection-2,0,99);state.trust=clamp(state.trust+1,0,100);state.score+=220;renderHeader()}const nextLabel='다음 주 지침 받기';$id('reportContent').innerHTML='<h2>'+(state.weekIndex+1)+'주차 검역 보고서</h2><p>'+esc(reportHeadline())+'</p>'+(support?'<p>지원팀 정기 방역 성공 · 감염률 −2%p · 신뢰 +1 · 점수 +220</p>':'')+'<div class="summary-cards"><div class="sum"><b>'+okCount+'/'+total+'</b><small>정확 판정</small></div><div class="sum"><b>'+state.trust+'</b><small>시민 신뢰</small></div><div class="sum"><b>'+state.infection+'%</b><small>도시 감염률</small></div><div class="sum"><b>+'+efficiency+'</b><small>효율 보너스</small></div></div><table class="report"><thead><tr><th>시민</th><th>내 판정</th><th>정답</th><th>결과</th><th>판정 근거</th></tr></thead><tbody>'+rows+'</tbody></table>'+(state.weekIndex<weeks.length-1?'<button class="primary" id="continueBtn" type="button">'+nextLabel+'</button>':finalText());$id('reportModal').classList.add('show');const b=$id('continueBtn');if(b)b.addEventListener('click',function(){clickSound();$id('reportModal').classList.remove('show');const advance=function(){state.weekIndex++;state.caseIndex=0;state.records=[];prepareWeek();showBriefing()};advance()});saveBest()}
function endingData(){const accuracy=state.totalCases?Math.round(state.totalCorrect/state.totalCases*100):0;if(state.infection<=MISSION_TARGETS.infection&&state.trust>=MISSION_TARGETS.trust&&accuracy>=MISSION_TARGETS.accuracy)return['철벽과 신뢰','감염 확산을 막으면서도 시민의 협조를 유지했습니다. 제17검역소는 최종 안전구역 인계에 성공하고 새로운 표준 검역소로 지정됩니다.'];if(state.infection<=8&&state.trust<55)return['통제는 성공, 신뢰는 붕괴','감염은 억제했지만 과잉 판정의 대가로 시민 신뢰가 무너졌습니다. 통제선은 남았지만 검역소 앞에는 긴 항의 행렬이 생깁니다.'];if(state.infection>=25&&state.trust>=65)return['친절했던 문','시민의 신뢰는 지켰지만 놓친 감염 사례가 누적되었습니다. 도시는 이제 검역소 안쪽에 새로운 통제선을 세웁니다.'];if(state.infection>=25&&state.trust<55)return['제17구역 폐쇄','감염과 불신이 동시에 임계점을 넘었습니다. 검역소는 폐쇄되고 전 구역 이동 금지령이 내려집니다.'];return['불안한 균형','완벽하진 않았지만 통제선은 유지되었습니다. 다음 검역관에게 당신의 기록과 개정된 지침서가 전달됩니다.']}
const Q17_BEST_KEY='kidscade_quarantine17_best_v2',Q17_BEST_LEGACY='quarantine17'+'BestV2';
function saveBest(){try{const old=Number(localStorage.getItem(Q17_BEST_KEY)||localStorage.getItem(Q17_BEST_LEGACY)||0);if(state.score>old)localStorage.setItem(Q17_BEST_KEY,String(state.score))}catch(e){}}
function finalText(){const end=endingData(),accuracy=state.totalCases?Math.round(state.totalCorrect/state.totalCases*100):0;if(end[0]==='철벽과 신뢰'&&state.weekIndex===weeks.length-1){try{window.KidscadeGame?.milestone?.('q17_trust',{accuracy,final:true});}catch(_){}}
let best=state.score;try{best=Math.max(best,Number(localStorage.getItem(Q17_BEST_KEY)||localStorage.getItem(Q17_BEST_LEGACY)||0))}catch(e){}const archive=threadReport(threadLedger).map(t=>'<li><b>'+esc(t.label)+'</b> · '+esc(t.name)+' · '+esc(decisionName(t.action))+' ('+t.week+'주차)</li>').join('');return'<div class="ending"><h3>엔딩 · '+esc(end[0])+'</h3>'+esc(end[1])+'</div><div class="brief-rules"><b>8주 작전 종료 · 안전구역 인계 보고</b><div class="mission-stats final-mission">'+missionMarkup(state)+'</div>정확도 '+accuracy+'% · 최고 연속 '+state.bestStreak+' · 최종 점수 '+state.score+'<br>시민 신뢰 '+state.trust+' · 도시 감염률 '+state.infection+'% · 개인 최고점 '+best+'</div>'+(archive?'<div class="brief-rules"><b>연결된 시민 기록 · 마지막 접수</b><ul>'+archive+'</ul></div>':'')+'<button class="primary" id="restartBtn" type="button">처음부터 다시</button>'}
function prepareWeek(){const w=currentWeek();let prep={};if(window.Q17Systems&&typeof window.Q17Systems.prepareWeek==='function')prep=window.Q17Systems.prepareWeek(w,state.weekIndex)||{};state.bloodKits=Math.max(0,w.bloodKits+(prep.bloodKitsDelta||0));state.time=w.time;state.emergencyUsed=false;renderRules();renderHeader();setToolAvailability();if(window.Q17Systems){const b=$id('cityBulletin');if(b)b.innerHTML=window.Q17Systems.bulletin()}}
function showBriefing(){const w=currentWeek();let extra=state.weekIndex===0?'<div class="brief-rules"><b>판정과 시설</b><br>통과: 안전구역 입장 · 추가검사: A 관찰실 · 격리: 즉시 소각. 화면 하단에서 격리시설과 생존자 캠프를 확인하세요. 상세 도움말은 상단 안내 버튼에서 다시 열 수 있습니다.</div>':'';const incident=window.Q17Systems&&window.Q17Systems.weekIncident?window.Q17Systems.weekIncident():null;if(incident)extra+='<div class="brief-rules"><b>상황실 특보 · '+esc(incident.label)+'</b><br>'+esc(incident.desc)+'</div>';if(w.bloodKits||state.bloodKits)extra+='<p>이번 주 혈액 키트: <b>'+state.bloodKits+'개</b>'+(state.bloodKits<w.bloodKits?' · 배송 지연으로 기본 보급보다 적습니다.':'. 잘못 소진하면 비상 보급을 받을 수 있지만 큰 페널티가 있습니다.')+'</p>';$id('briefContent').innerHTML='<div class="briefing"><img src="'+ITEM+'generic-item-color-033.png" alt="규정집"><div><h2>'+w.week+'주차 · '+esc(w.title)+'</h2><p>최종 안전구역 인계까지 '+(8-state.weekIndex)+'주. 이번 주 새 지침을 확인하세요.</p>'+guideMarkup(state.weekIndex)+'<div class="brief-rules"><ol>'+w.rules.map(function(r){return'<li>'+esc(r)+'</li>'}).join('')+'</ol></div>'+extra+'<p>이번 주 교대 여유: <b>'+w.time+'</b>. 검사를 많이 할수록 줄어들며 초과 근무는 점수를 깎습니다.</p><button class="primary" id="briefStart" type="button">검역 개시</button></div></div>';$id('briefModal').classList.add('show');$id('briefStart').addEventListener('click',function(){clickSound();$id('briefModal').classList.remove('show');loadCase()})}
function restart(){threadLedger.clear();activeStory=null;interviewNotes.clear();state={weekIndex:0,caseIndex:0,trust:82,infection:9,score:0,bloodKits:0,records:[],tests:{},locked:false,started:true,time:0,streak:0,bestStreak:0,totalCorrect:0,totalCases:0,emergencyUsed:false};if(window.Q17Outbreak&&window.Q17Outbreak.reset)window.Q17Outbreak.reset();$id('reportModal').classList.remove('show');prepareWeek();showBriefing()}

const start=$id('startBtnV2');if(start)start.addEventListener('click',function(){clickSound();$id('introModal').classList.remove('show');state.started=true;prepareWeek();showBriefing()});
$id('interview').addEventListener('click',function(e){const b=e.target.closest('[data-interview]');if(b)askCitizen(b.dataset.interview)});
$id('docCompare').addEventListener('click',function(e){const button=e.target.closest('[data-doc-field]');if(button)recordDocument(button.dataset.docField,button.dataset.docJudgment)});
$id('closePermit').addEventListener('click',function(){$id('idCard').classList.remove('open')});
bagPanel.addEventListener('click',function(e){if(e.target.closest('#closeBag')){bagPanel.classList.remove('open');return}const button=e.target.closest('[data-bag-index]');if(button){const index=Number(button.dataset.bagIndex);revealBagItem(index);bagPanel.querySelector('[data-bag-index="'+index+'"]')?.focus({preventScroll:true})}});
const probeLayer=$id('probeTargets');
probeLayer.addEventListener('pointerdown',uvSweep.start);
probeLayer.addEventListener('pointermove',uvSweep.sample);
probeLayer.addEventListener('pointerup',uvSweep.end);
probeLayer.addEventListener('pointercancel',uvSweep.cancel);
probeLayer.addEventListener('lostpointercapture',uvSweep.cancel);
probeLayer.addEventListener('click',function(e){
 if(probeMode==='uv'&&typeof PointerEvent!=='undefined'&&e.detail>0)return;
 const target=e.target.closest('[data-probe-region]');if(target&&!target.hidden)scanRegion(target.dataset.probeRegion);
});
$id('probeCancel').addEventListener('click',function(){if(!probeMode)return;cancelProbe();setInstrument('대기 중','--','장비를 내려놓았습니다. 이미 확인한 검사 기록은 유지됩니다.')});
buttons.id.addEventListener('click',inspectId);buttons.doc.addEventListener('click',inspectDocument);buttons.temp.addEventListener('click',inspectTemp);buttons.uv.addEventListener('click',inspectUv);buttons.blood.addEventListener('click',inspectBlood);buttons.resp.addEventListener('click',inspectResp);buttons.bag.addEventListener('click',inspectBag);reviewBtn.addEventListener('click',toggleReview);
document.querySelectorAll('.decide').forEach(function(b){b.addEventListener('click',function(){decide(b.dataset.action)})});
document.addEventListener('click',function(e){if(e.target&&e.target.id==='restartBtn')restart()});
document.addEventListener('keydown',function(e){if(!state.started||document.querySelector('.modal.show')||document.querySelector('#q17Isolation.show')||document.querySelector('#q17Camp.show')||document.querySelector('#q17Outbreak.show,#q17FieldMission.show,#q17CityModal.show,#q17Tutorial.show'))return;if(['INPUT','TEXTAREA'].indexOf(document.activeElement.tagName)>=0)return;const k=e.key.toLowerCase();if(k==='i')inspectId();else if(k==='d')inspectDocument();else if(k==='t'){inspectTemp();focusProbeTarget()}else if(k==='u'){inspectUv();focusProbeTarget()}else if(k==='b')inspectBlood();else if(k==='r'){inspectResp();focusProbeTarget()}else if(k==='escape'&&probeMode)cancelProbe();else if(k==='g')inspectBag();else if(k==='v')toggleReview();else if(k==='1')decide('pass');else if(k==='2')decide('retest');else if(k==='3')decide('quarantine')});
// Reuse inspection identity art in isolation; only known zombie status changes appearance.
window.Q17CitizenArt=(person,zombie=false)=>portrait(person,person.sprite,!!zombie);
window.Q17Bridge={
 getState:function(){return{weekIndex:state.weekIndex,caseIndex:state.caseIndex,trust:state.trust,infection:state.infection,score:state.score,totalCorrect:state.totalCorrect,totalCases:state.totalCases}},
 getCurrentCase:function(){const pp=current();return{name:pp.name,sprite:pp.sprite,district:pp.district,infected:!!pp.infected,forged:!!pp.forged,bioSample:!!pp.bioSample,temp:pp.temp,cough:!!pp.cough,uv:!!pp.uv,blood:!!pp.blood,resp:!!pp.resp}},
 getMain3DSnapshot:function(){return main3DSnapshot()},
 applyOutbreakResult:function(result){
  result=result||{};
  state.infection=clamp(state.infection+(result.infectionDelta||0),0,99);
  state.trust=clamp(state.trust+(result.trustDelta||0),0,100);
  state.score=Math.max(0,state.score+(result.scoreDelta||0));
  renderHeader();saveBest();
  if(result.gameOver){state.locked=true;state.started=false;cancelProbe();renderInterview();}
 }
};
renderRules();renderHeader();setToolAvailability();
})();