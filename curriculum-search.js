// 2022 revised elementary math. Topic labels are search summaries, not official wording.
// 경기도교육청 교육과정 성취기준 https://www.goe.go.kr/resource/old/BBSMSTR_000000030136/BBS_202312210923589990.pdf#page=94
(function(){
  'use strict';
  const areas = ['수와 연산','변화와 관계','도형과 측정','자료와 가능성'];
  const grades = ['1~2학년','3~4학년','5~6학년'];
  const levels = ['직접 연계','부분 연계','수업 활용'];
  const topics = [
  [
    "100까지 수 세기 읽기 쓰기|네 자리 수와 자릿값 일 십 백 천|수의 순서와 크기 비교|수 가르기와 모으기|생활 속 덧셈과 뺄셈|두 자리 수 덧셈과 뺄셈|덧셈과 뺄셈의 관계|세 수의 덧셈과 뺄셈|빈칸이 있는 덧셈식과 뺄셈식|묶어 세기와 곱셈의 뜻|구구단 곱셈구구 한 자리 수 곱셈",
    "배열에서 규칙 찾기|규칙을 정해 배열하기",
    "생활 속 입체 모양 찾기|쌓기나무 모양 만들고 설명하기|생활 속 평면 모양 찾기|삼각형 사각형 원 알아보고 그리기|삼각형과 사각형의 특징|길이 들이 무게 넓이 비교|시계 읽기 몇 시 몇 분|시간과 분 바꾸기|시간과 달력의 단위|자로 길이 재기 cm m|미터와 센티미터 바꾸기|길이 어림하기|길이의 덧셈과 뺄셈",
    "기준에 따라 분류하고 세기|자료를 표로 정리하기|기호 그래프 그리기"
  ],
  [
    "만 이상의 큰 수와 자릿값|큰 수 순서와 크기 비교|세 자리 수 덧셈과 뺄셈|한두 자리 수로 곱하기|나눗셈의 뜻과 곱셈의 관계 등분제 포함제|한 자리 수로 나누기 몫과 나머지 나머지가 있는 나눗셈|두 자리 수로 나누는 나눗셈|사칙연산 결과 어림하기|똑같이 나눈 부분과 분수 읽기|단위분수 진분수 가분수 대분수|분수의 크기 비교 같은 분모와 단위분수|소수 한 자리와 분수|소수 두세 자리와 자릿값|소수 크기 비교|분모가 같은 분수 덧셈과 뺄셈|소수 두 자리까지 덧셈과 뺄셈",
    "변화 규칙을 수와 식으로 나타내기|계산식에서 규칙 찾기|등호와 두 양의 관계",
    "직선 선분 반직선|직각 예각 둔각 구별|수직과 평행|도형 밀기 뒤집기 돌리기|점의 위치와 방향 이동|원의 중심 반지름 지름|컴퍼스로 원 그리기|이등변삼각형 정삼각형|직각 예각 둔각 삼각형 분류|여러 가지 사각형 분류와 성질|다각형과 정다각형|도형으로 모양 만들고 채우기|초 단위 시각 읽기|초까지 시간 더하고 빼기|길이 재기 mm km|길이 단위 바꾸기|들이 재기 L mL|들이 단위 바꾸기|들이 더하고 빼기|무게 재기 g kg|무게 단위 바꾸기|톤과 킬로그램|무게 더하고 빼기|각도기로 각도 재기와 어림|삼각형 사각형 내각의 합",
    "그림그래프와 막대그래프|꺾은선그래프|자료를 모아 그래프로 해석하기"
  ],
  [
    "자연수 사칙연산 혼합 계산 순서|이상 이하 초과 미만|올림 버림 반올림 어림값|약수 공약수 최대공약수|배수 공배수 최소공배수|크기가 같은 분수 약분과 통분|분수의 크기 비교 다른 분모|분모가 다른 분수 덧셈과 뺄셈|분수의 곱셈|자연수 나눗셈 몫을 분수로|분수의 나눗셈|분수와 소수 변환 비교|소수의 곱셈|자연수 나눗셈 몫을 소수로|소수의 나눗셈",
    "대응 관계와 식|두 양 비교와 비|비율과 백분율|비례식 풀기|비례배분",
    "합동인 도형|선대칭과 점대칭|직육면체 정육면체 성질|직육면체 정육면체 겨냥도와 전개도|각기둥과 각뿔|각기둥 전개도|원기둥 원뿔 구|원기둥 전개도|쌓기나무 개수 세기|쌓기나무 위 앞 옆 모습|평면도형 둘레|넓이 단위|직사각형 정사각형 넓이|평행사변형 삼각형 사다리꼴 마름모 넓이|원주와 지름 원주율|원주와 원의 넓이|직육면체 정육면체 겉넓이|부피 단위|직육면체 정육면체 부피",
    "평균 구하기|띠그래프와 원그래프|자료를 수집해 알맞은 그래프로 해석|가능성 비교하기|가능성을 수로 표현하기 확률|자료로 가능성을 예상하고 판단하기"
  ]
];
  const standards = topics.flatMap((groups,g)=>groups.flatMap((line,a)=>
    line.split('|').map((topic,i)=>({
      code: (g+1)*2+'수0'+(a+1)+'-'+String(i+1).padStart(2,'0'),
      grade: grades[g], area: areas[a], topic
    }))));
  // game ID, standard, level index, classroom activity
  const links = [
    ["potato_packing","4수01-06",0,"감자를 한 상자에 몇 개씩 담을지 정하고 상자 수와 남은 감자 수를 입력해요."],
    ["math_icecream_division","4수01-05",0,"같이 나누기와 한 컵씩 묶기를 비교해요. 곱셈식으로도 확인해 보세요."],
    ["math_icecream_division","4수01-06",0,"더 나눌 수 없는 스쿱만 남기는 주문을 해결해요."],
    ["low_order_pang","2수01-03",1,"풍선에 적힌 수를 1부터 순서대로 찾아요."],
    ["tod_puzzle_time","2수01-03",1,"숫자 타일을 순서대로 놓아요."],
    ["low_math_dog_runner","2수01-11",0,"달리며 곱셈구구의 정답 차선을 찾아요."],
    ["high_gugudan_stairs","2수01-11",0,"곱셈의 답을 골라 계단을 올라가요."],
    ["infinite_gugudan","2수01-11",0,"구구단 모드에서 2~9단을 연습해요."],
    ["infinite_gugudan","6수01-09",1,"분수 모드에서 곱셈 문제가 나왔을 때 풀이 과정을 설명해요."],
    ["infinite_gugudan","6수01-11",1,"분수 모드에서 나눗셈 계산을 연습해요. 다른 연산도 섞여요."],
    ["infinite_gugudan","6수01-13",1,"소수 모드에서 곱셈 연습에 활용해요."],
    ["tod_shape_color","2수04-01",1,"색과 모양을 기준으로 바구니를 고르고 분류한 개수는 따로 세어 보세요."],
    ["magic_scale","2수03-06",1,"양팔저울이 기울어지는 쪽을 보고 무게를 비교해요."],
    ["alien_sandwich","2수03-10",0,"자의 센티미터 눈금을 읽고 주문 길이에 맞춰 재료를 잘라요."],
    ["math_stationery_boss","2수01-05",2,"거스름돈을 뺄셈으로 표현해 보세요. 큰 금액은 작은 수로 바꿔 주세요."],
    ["low_math_number_tower","2수01-05",2,"탑에서 수가 늘고 줄어드는 장면을 덧셈식과 뺄셈식으로 바꿔 보세요."],
    ["alien_pizza","4수01-09",1,"피자 전체를 같은 크기로 나누고 주문한 분수만큼 채워요."],
    ["high_fraction_smith","4수01-09",1,"재단대에서 전체 길이 중 분수만큼을 잘라요."],
    ["alien_pizza","6수01-06",1,"같은 양의 피자를 다른 분수로 만드는 동치분수 보너스에 도전해요."],
    ["geo_exorcist","4수03-10",1,"사각형의 성질에 맞는 부적을 선택하고 분류 근거를 설명해요."],
    ["laser_angle","4수03-24",1,"거울을 돌릴 각도를 어림하고 각도기 눈금과 비교해요."],
    ["math_quiz","6수01-01",0,"혼합 계산식에서 먼저 계산해야 할 부분을 짚고 답을 골라요."],
    ["number_maze","6수01-01",1,"혼합 계산 단계에서 가로세로 수식을 완성해요."],
    ["fraction_quiz","6수01-06",0,"분수를 약분하고 공통분모를 찾아 통분해요."],
    ["fraction_quiz","6수01-08",0,"통분 활용 문제에서 분모가 다른 분수끼리 더하고 빼요."],
    ["math_tower_defense","6수01-04",1,"적의 수를 나누어떨어지게 하는 약수 터렛을 선택해요."],
    ["math_rune_forest","6수01-04",1,"적의 수를 나누는 무기를 찾고 약수를 설명해요."],
    ["math_rune_forest","6수01-05",1,"배수 모드에서 적의 수의 배수인 무기를 찾아요."],
    ["gigacity_lite","6수01-04",1,"합성수를 나눌 수 있는 소수 탄환을 골라요."],
    ["triangle_compare","6수03-14",1,"모눈 위 꼭짓점을 바꾸며 삼각형의 넓이를 비교해요."],
    ["triangle_situation","6수03-14",1,"밑변과 높이를 이용해 넓이가 같은 삼각형을 찾아요."],
    ["polygon_area","6수03-14",1,"도형을 자르고 옮겨 넓이가 유지되는 이유를 설명해요."],
    ["probability_dice_survival","6수04-04",1,"면 수가 다른 주사위에서 같은 수가 나올 가능성을 비교해요."],
    ["probability_dice_survival","6수04-05",1,"선택한 숫자가 나올 가능성을 먼저 수로 적고 표시값과 대조해요."],
    ["probability_dice_survival","6수04-06",2,"예상한 가능성과 실제 시행 결과를 비교하고 다음 선택의 근거를 말해요."]
  ];
  const compact = value => value.normalize('NFKC').toLowerCase()
    .replace(/[\s\[\]~·-]/g,'').replace(/나머지가?있는나눗셈/g,'나머지나눗셈');
  const byId = new Map();
  for(const item of standards){
    item.key = [item.code,'수학',item.grade,item.area,item.topic].map(compact).join('|');
    item.links = links.filter(row=>row[1]===item.code);
    for(const [id] of item.links){
      if(!byId.has(id)) byId.set(id,[]);
      byId.get(id).push(item);
    }
  }
  function matches(id,query){
    const key = compact(query);
    return !!key && !!byId.get(id)?.some(item=>item.key.includes(key));
  }
  const api = {standards,links,matches};
  if(typeof module==='object' && module.exports){module.exports=api;return;}
  window.KidscadeCurriculum=api;

  function mount(){
    const search=document.getElementById('game-search-input');
    if(!search || document.getElementById('kc-study')) return;
    const open=document.createElement('button');
    open.type='button';
    open.id='kc-study-open';
    open.textContent='교육과정';
    open.setAttribute('aria-haspopup','dialog');
    search.parentElement.append(open);
    const dialog=document.createElement('dialog');
    dialog.id='kc-study';
    dialog.setAttribute('aria-labelledby','kc-study-title');
    dialog.innerHTML=`
      <style>
      #kc-study-open{flex:none;border:0;border-radius:18px;padding:0 12px;min-height:40px;background:#e8e4ff;color:#49329b;font:inherit;font-size:14px;font-weight:800;cursor:pointer}
      .kc-top-search #game-search-input{min-width:0}
      #kc-study{--ink:#252441;--sub:#595875;--bg:#faf9ff;--card:white;--line:#dedcec;--accent:#5940b1;box-sizing:border-box;width:min(800px,95vw);max-width:95vw;max-height:90dvh;border:0;border-radius:20px;background:var(--bg);color:var(--ink);padding:0;margin:auto;text-align:left;overscroll-behavior:contain}
      #kc-study::backdrop{background:#17132e88}
      .dark-mode #kc-study{--bg:#17182c;--card:#262740;--ink:#f4f2ff;--sub:#c3bfdc;--accent:#c3b3ff;--line:#474866}
      #kc-study *{box-sizing:border-box}
      #kc-study .filters{position:sticky;top:0;background:var(--bg);padding:16px;border-bottom:1px solid var(--line)}
      #kc-study .row{display:flex;align-items:center;justify-content:space-between;gap:8px}
      #kc-study h2{font-size:20px;margin:0}
      #kc-study p{font-size:14px;color:var(--sub);margin:6px 0;line-height:1.5}
      #kc-study :is(button,input,select){border-radius:10px;border:1px solid var(--line);padding:8px;font:inherit;font-size:15px;background:var(--card);color:var(--ink);min-height:44px;min-width:0}
      #kc-study button{font-weight:700;cursor:pointer;color:var(--accent)}
      #kc-study input{width:100%;font-size:16px;margin:6px 0}
      #kc-study .grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
      #kc-study .list{padding:0 16px 16px}
      #kc-study article{padding:14px;background:var(--card);border:1px solid var(--line);border-radius:14px;margin-top:10px;word-break:keep-all}
      #kc-study small{color:var(--accent);font-weight:700}
      #kc-study h3{font-size:17px;margin:5px 0}
      #kc-study .game{border-top:1px solid var(--line);padding-top:10px;margin-top:10px}
      #kc-study .game button{flex:none;background:#5841bb;color:white;padding:8px 14px}
      @media(max-width:580px){#kc-study .grid{grid-template-columns:1fr 1fr}#kc-study .filters{padding:10px}#kc-study h2{font-size:17px}#kc-study-open{padding:0 8px;font-size:13px}}
      @media(max-height:600px){#kc-study .filters{position:static}}
      </style>
      <div class="filters">
        <div class="row"><h2 id="kc-study-title">2022 개정 · 초등 수학</h2><button type="button" data-close>닫기</button></div>
        <p>성취기준은 요약했어요. 연계 수준은 게임 활동에 따른 수업 제안이에요.</p>
        <input type="search" autofocus aria-label="성취기준 또는 게임 검색" placeholder="4수01-06, 몫과 나머지, 게임 이름">
        <div class="grid"></div>
      </div>
      <div class="list">
        <div class="row"><p role="status"></p><button type="button" data-reset>초기화</button></div>
        <div class="results"></div>
        <p>자료 출처 · 경기도교육청 2022 개정 교육과정 성취기준</p>
      </div>`;
    document.body.append(dialog);
    const find=s=>dialog.querySelector(s);
    const input=find('input');
    function select(label,values){
      const el=document.createElement('select');
      el.setAttribute('aria-label',label);
      el.add(new Option(label,''));
      for(const v of values) el.add(new Option(v,v));
      find('.grid').append(el);
      el.onchange=render;
      return el;
    }
    const grade=select('모든 학년군',grades);
    const area=select('모든 영역',areas);
    const level=select('모든 연계 수준',levels);
    const time=select('모든 시간',['5분 이내','10분 이내','15분 이내']);
    function add(parent,tag,label,cls){
      const el=document.createElement(tag);
      if(cls) el.className=cls;
      el.textContent=label;
      parent.append(el);
      return el;
    }
    const ordered=[...standards].sort((a,b)=>Number(!a.links.length)-Number(!b.links.length));
    function render(){
      const games=new Map((window.KidscadeCatalog?.games||[]).map(g=>[g.id,g]));
      const key=compact(input.value);
      const list=find('.results');
      list.replaceChildren();
      const unique=new Set();
      let count=0;
      for(const item of ordered){
        if(grade.value && grade.value!==item.grade || area.value && area.value!==item.area) continue;
        const standardHit=item.key.includes(key);
        const rows=item.links.filter(([id,,n])=>{
          const game=games.get(id);
          return game && (!level.value || levels[n]===level.value)
            && (!time.value || game.sessionMinutes<=parseInt(time.value,10))
            && (standardHit || compact(game.title).includes(key));
        });
        if(!rows.length && (!standardHit || time.value || level.value)) continue;
        const block=add(list,'article','');
        count++;
        add(block,'small',item.grade+' · '+item.area+' · ['+item.code+']');
        add(block,'h3',item.topic);
        if(!rows.length) add(block,'p','아직 연계한 게임이 없어요.');
        for(const [id,,n,activity] of rows){
          const game=games.get(id);
          unique.add(id);
          const row=add(block,'div','','game row');
          const info=add(row,'div','');
          add(info,'b',game.title);
          add(info,'p',levels[n]+' · 약 '+game.sessionMinutes+'분');
          add(info,'p',activity);
          const play=add(row,'button','실행');
          play.setAttribute('aria-label',game.title+' 실행');
          play.onclick=()=>{
            const card=window.KidscadeGames?.getCard?.(id) || document.querySelector('#game-list [data-id="'+id+'"]');
            if(!card || card.classList.contains('disabled') || card.getAttribute('aria-disabled')==='true'){play.textContent='준비 중';return;}
            dialog.close();
            card.click();
          };
        }
      }
      find('[role=status]').textContent='기준 '+count+'개 · 게임 '+unique.size+'개';
      if(!count) add(list,'p','조건에 맞는 결과가 없어요. 필터를 초기화하거나 다른 낱말을 입력해 보세요.');
      dialog.scrollTop=0;
    }
    function reset(){
      grade.value=area.value=level.value=time.value=input.value='';
    }
    find('[data-reset]').onclick=()=>{reset();render();input.focus();};
    find('[data-close]').onclick=()=>dialog.close();
    input.oninput=render;
    open.onclick=()=>{
      reset();input.value=search.value;
      render();dialog.showModal();
    };
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',mount,{once:true});
  else mount();
})();
