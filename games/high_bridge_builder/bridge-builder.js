(function(){
"use strict";

var canvas=document.getElementById("game");
var ctx=canvas.getContext("2d");
var W=1200,H=700,TAU=Math.PI*2;
var SAMPLE_STEP=5;
var MAX_JOIN_Y=145;
var MAX_POINTS=900;

var el={
  stageTitle:document.getElementById("stageTitle"),
  stageSelect:document.getElementById("stageSelect"),
  stageGoal:document.getElementById("stageGoal"),
  prev:document.getElementById("prevLevel"),
  next:document.getElementById("nextLevel"),
  help:document.getElementById("helpBtn"),
  reset:document.getElementById("resetBtn"),
  hint:document.getElementById("hint"),
  toast:document.getElementById("toast"),
  result:document.getElementById("resultCard"),
  resultIcon:document.getElementById("resultIcon"),
  resultTitle:document.getElementById("resultTitle"),
  resultText:document.getElementById("resultText"),
  stars:document.getElementById("stars"),
  retry:document.getElementById("retryBtn"),
  cont:document.getElementById("continueBtn"),
  tutorial:document.getElementById("tutorial"),
  tutorialClose:document.getElementById("tutorialClose"),
  modeBtn:document.getElementById("modeBtn"),
  undoBtn:document.getElementById("undoBtn"),
  goBtn:document.getElementById("goBtn")
};

var VEHICLES={
  sedan:{label:"노란 자동차",speed:150},
  bus:{label:"스쿨버스",speed:132},
  ambulance:{label:"구급차",speed:144},
  firetruck:{label:"소방차",speed:126},
  truck:{label:"화물차",speed:118}
};

/*
  up   = 아래에서 솟은 장애물. 길을 위로 그려 넘어가야 한다.
  down = 위에서 내려온 장애물. 길을 아래로 그려 통과해야 한다.
  같은 x에 up/down을 두면 좁은 통과문이 된다.
*/
var LEVELS=[
  {
    title:"1. 작은 개울",
    goal:"처음은 간단해요. 반대쪽까지 길 하나!",
    tip:"자동차 앞에서 반대쪽 벽까지 이어 보세요.",
    gap:330,vehicle:"sedan",leftY:408,rightY:408,waterY:590,par:1.02,
    obstacles:[]
  },
  {
    title:"2. 바위 기둥",
    goal:"가운데 바위 기둥을 위로 넘어가세요",
    tip:"직선으로 그리면 부딪혀요. 바위보다 높게 길을 올려 보세요.",
    gap:420,vehicle:"sedan",leftY:410,rightY:405,waterY:590,par:1.15,
    obstacles:[{type:"up",at:.52,w:100,top:342,label:"바위"}]
  },
  {
    title:"3. 낮은 터널",
    goal:"매달린 장애물 아래로 길을 내려 보세요",
    tip:"이번에는 길을 아래쪽으로 휘어 터널 밑을 지나가요.",
    gap:470,vehicle:"bus",leftY:395,rightY:405,waterY:565,par:1.16,
    obstacles:[{type:"down",at:.52,w:108,bottom:350,label:"터널"}]
  },
  {
    title:"4. 위로, 아래로!",
    goal:"첫 기둥은 위로, 다음 장애물은 아래로 피하세요",
    tip:"한 번 올라갔다가 다시 내려오는 S자 길을 그려 보세요.",
    gap:525,vehicle:"ambulance",leftY:408,rightY:405,waterY:575,par:1.26,
    obstacles:[
      {type:"up",at:.29,w:72,top:350,label:"기둥"},
      {type:"down",at:.72,w:82,bottom:300,label:"매달린 벽"}
    ]
  },
  {
    title:"5. 첫 번째 관문",
    goal:"위아래 장애물 사이의 틈을 통과하세요",
    tip:"가운데 관문 사이로 길을 넣어 보세요.",
    gap:560,vehicle:"sedan",leftY:408,rightY:408,waterY:575,par:1.16,
    obstacles:[
      {type:"down",at:.51,w:94,bottom:235,label:"위 관문"},
      {type:"up",at:.51,w:94,top:385,label:"아래 관문"}
    ]
  },
  {
    title:"6. 지그재그 협곡",
    goal:"기둥과 천장을 번갈아 피해 가세요",
    tip:"위 → 아래 → 위. 미리 방향을 바꾸면 더 쉬워요.",
    gap:600,vehicle:"bus",leftY:402,rightY:398,waterY:575,par:1.30,
    obstacles:[
      {type:"up",at:.18,w:58,top:350,label:"기둥"},
      {type:"down",at:.50,w:62,bottom:310,label:"천장"},
      {type:"up",at:.82,w:58,top:365,label:"기둥"}
    ]
  },
  {
    title:"7. 두 개의 관문",
    goal:"높이가 다른 두 관문을 차례로 통과하세요",
    tip:"첫 관문은 조금 높게, 두 번째 관문은 조금 낮게 지나가요.",
    gap:630,vehicle:"firetruck",leftY:410,rightY:395,waterY:580,par:1.32,
    obstacles:[
      {type:"down",at:.28,w:66,bottom:225,label:"관문"},
      {type:"up",at:.28,w:66,top:390,label:"관문"},
      {type:"down",at:.72,w:68,bottom:315,label:"관문"},
      {type:"up",at:.72,w:68,top:485,label:"관문"}
    ]
  },
  {
    title:"8. 네 번 꺾기",
    goal:"네 장애물을 번갈아 피해 화물차를 건너게 하세요",
    tip:"장애물 바로 앞이 아니라 조금 일찍 길의 높이를 바꿔 보세요.",
    gap:680,vehicle:"truck",leftY:420,rightY:370,waterY:585,par:1.38,
    obstacles:[
      {type:"up",at:.12,w:54,top:355,label:"바위"},
      {type:"down",at:.37,w:58,bottom:270,label:"천장"},
      {type:"up",at:.63,w:54,top:350,label:"바위"},
      {type:"down",at:.88,w:54,bottom:285,label:"천장"}
    ]
  },
  {
    title:"9. 구급차 출동",
    goal:"빠른 구급차가 세 장애물을 안전하게 지나게 하세요",
    tip:"아래 → 위 → 아래 순서로 부드럽게 이어 보세요.",
    gap:650,vehicle:"ambulance",leftY:400,rightY:400,waterY:575,par:1.28,
    obstacles:[
      {type:"down",at:.18,w:58,bottom:250,label:"천장"},
      {type:"up",at:.50,w:60,top:365,label:"기둥"},
      {type:"down",at:.82,w:58,bottom:285,label:"천장"}
    ]
  },
  {
    title:"10. 소방차 관문",
    goal:"서로 높이가 다른 두 관문을 소방차로 통과하세요",
    tip:"첫 관문을 통과한 뒤 천천히 아래 관문 높이로 내려가요.",
    gap:690,vehicle:"firetruck",leftY:410,rightY:390,waterY:585,par:1.33,
    obstacles:[
      {type:"down",at:.25,w:66,bottom:235,label:"관문"},
      {type:"up",at:.25,w:66,top:405,label:"관문"},
      {type:"down",at:.75,w:66,bottom:300,label:"관문"},
      {type:"up",at:.75,w:66,top:475,label:"관문"}
    ]
  },
  {
    title:"11. 긴 협곡",
    goal:"길어진 협곡의 네 장애물을 모두 피해 보세요",
    tip:"한 장애물을 지난 뒤 다음 장애물 방향을 바로 확인해요.",
    gap:720,vehicle:"bus",leftY:395,rightY:405,waterY:585,par:1.42,
    obstacles:[
      {type:"up",at:.12,w:54,top:355,label:"바위"},
      {type:"down",at:.38,w:56,bottom:285,label:"천장"},
      {type:"up",at:.64,w:54,top:345,label:"바위"},
      {type:"down",at:.90,w:54,bottom:300,label:"천장"}
    ]
  },
  {
    title:"12. 화물차 우회로",
    goal:"무거운 화물차가 넓은 계곡을 건너게 하세요",
    tip:"급하게 꺾기보다 넓게 휘어진 길을 그려 보세요.",
    gap:730,vehicle:"truck",leftY:420,rightY:400,waterY:590,par:1.34,
    obstacles:[
      {type:"down",at:.20,w:58,bottom:275,label:"천장"},
      {type:"up",at:.50,w:58,top:360,label:"바위"},
      {type:"down",at:.80,w:58,bottom:280,label:"천장"}
    ]
  },
  {
    title:"13. 관문 뒤의 바위",
    goal:"관문을 지난 뒤 바위를 넘고 마지막 천장을 피하세요",
    tip:"관문 높이에 맞춘 뒤 곧바로 다음 바위를 준비해요.",
    gap:740,vehicle:"ambulance",leftY:405,rightY:395,waterY:585,par:1.38,
    obstacles:[
      {type:"down",at:.20,w:60,bottom:230,label:"관문"},
      {type:"up",at:.20,w:60,top:390,label:"관문"},
      {type:"up",at:.52,w:58,top:350,label:"바위"},
      {type:"down",at:.84,w:58,bottom:290,label:"천장"}
    ]
  },
  {
    title:"14. 파도 협곡",
    goal:"파도처럼 위아래로 이어지는 길을 완성하세요",
    tip:"네 장애물의 높이를 먼저 보고 큰 물결처럼 이어 보세요.",
    gap:760,vehicle:"firetruck",leftY:410,rightY:390,waterY:590,par:1.46,
    obstacles:[
      {type:"up",at:.10,w:48,top:360,label:"바위"},
      {type:"down",at:.37,w:50,bottom:285,label:"천장"},
      {type:"up",at:.64,w:48,top:350,label:"바위"},
      {type:"down",at:.91,w:48,bottom:295,label:"천장"}
    ]
  },
  {
    title:"15. 세 개의 관문",
    goal:"높이가 다른 세 관문을 한 번에 통과하세요",
    tip:"높음 → 낮음 → 중간. 관문 가운데를 차례대로 이어 보세요.",
    gap:780,vehicle:"bus",leftY:400,rightY:400,waterY:590,par:1.44,
    obstacles:[
      {type:"down",at:.18,w:58,bottom:220,label:"관문"},
      {type:"up",at:.18,w:58,top:385,label:"관문"},
      {type:"down",at:.50,w:58,bottom:290,label:"관문"},
      {type:"up",at:.50,w:58,top:460,label:"관문"},
      {type:"down",at:.82,w:58,bottom:245,label:"관문"},
      {type:"up",at:.82,w:58,top:415,label:"관문"}
    ]
  },
  {
    title:"16. 첫 번째 대교",
    goal:"다섯 장애물을 피해 화물차를 건너게 하세요",
    tip:"처음부터 끝까지 경로를 보고 큰 지그재그 하나를 그려 보세요.",
    gap:800,vehicle:"truck",leftY:420,rightY:380,waterY:595,par:1.55,
    obstacles:[
      {type:"up",at:.10,w:44,top:360,label:"바위"},
      {type:"down",at:.30,w:44,bottom:285,label:"천장"},
      {type:"up",at:.50,w:44,top:350,label:"바위"},
      {type:"down",at:.70,w:44,bottom:300,label:"천장"},
      {type:"up",at:.90,w:44,top:355,label:"바위"}
    ]
  },
  {title:"17. 도심 진입로",goal:"건물 밑을 지나 바위를 넘어가요",tip:"건물 밑을 지나 바위를 넘어가요",vehicle:"truck",gap:650,leftY:410,rightY:405,waterY:575,par:1.3,obstacles:[{type:"down",at:0.25,w:72,bottom:275,label:"건물"},{type:"up",at:0.7,w:72,top:355,label:"바위"}]},
  {title:"18. 낮은 굴다리",goal:"낮은 천장 아래를 통과해요",tip:"낮은 천장 아래를 통과해요",vehicle:"sedan",gap:690,leftY:405,rightY:395,waterY:580,par:1.25,obstacles:[{type:"down",at:0.33,w:95,bottom:330,label:"굴다리"},{type:"down",at:0.73,w:70,bottom:290,label:"터널"}]},
  {title:"19. 공사장 통로",goal:"공사 중인 기둥 세 개를 넘어요",tip:"공사 중인 기둥 세 개를 넘어요",vehicle:"bus",gap:710,leftY:408,rightY:405,waterY:582,par:1.34,obstacles:[{type:"up",at:0.22,w:55,top:362,label:"기둥"},{type:"up",at:0.49,w:60,top:345,label:"기둥"},{type:"up",at:0.79,w:55,top:365,label:"기둥"}]},
  {title:"20. 왕복 고가도로",goal:"높낮이가 다른 관문을 차례로 통과해요",tip:"높낮이가 다른 관문을 차례로 통과해요",vehicle:"ambulance",gap:720,leftY:405,rightY:400,waterY:580,par:1.41,obstacles:[{type:"down",at:0.28,w:70,bottom:235,label:"위 벽"},{type:"up",at:0.28,w:70,top:405,label:"아래 벽"},{type:"down",at:0.73,w:72,bottom:300,label:"위 벽"},{type:"up",at:0.73,w:72,top:470,label:"아래 벽"}]},
  {title:"21. 산길의 첫 고개",goal:"두 언덕을 부드럽게 넘어가요",tip:"두 언덕을 부드럽게 넘어가요",vehicle:"sedan",gap:740,leftY:415,rightY:405,waterY:590,par:1.33,obstacles:[{type:"up",at:0.3,w:100,top:345,label:"산봉우리"},{type:"up",at:0.72,w:95,top:355,label:"산봉우리"}]},
  {title:"22. 산속 터널",goal:"높은 바위와 낮은 천장을 번갈아 피해요",tip:"높은 바위와 낮은 천장을 번갈아 피해요",vehicle:"firetruck",gap:740,leftY:415,rightY:400,waterY:590,par:1.43,obstacles:[{type:"up",at:0.25,w:70,top:355,label:"바위"},{type:"down",at:0.54,w:72,bottom:270,label:"천장"},{type:"up",at:0.82,w:70,top:360,label:"바위"}]},
  {title:"23. 굽이치는 계곡",goal:"먼저 아래로 내려갔다가 위로 올라와요",tip:"먼저 아래로 내려갔다가 위로 올라와요",vehicle:"truck",gap:770,leftY:410,rightY:385,waterY:592,par:1.43,obstacles:[{type:"down",at:0.22,w:70,bottom:305,label:"천장"},{type:"up",at:0.55,w:70,top:347,label:"절벽"},{type:"down",at:0.84,w:70,bottom:300,label:"천장"}]},
  {title:"24. 구름 다리",goal:"서로 다른 높이의 관문 세 개를 통과해요",tip:"서로 다른 높이의 관문 세 개를 통과해요",vehicle:"bus",gap:790,leftY:410,rightY:400,waterY:595,par:1.48,obstacles:[{type:"down",at:0.18,w:54,bottom:240,label:"위 벽"},{type:"up",at:0.18,w:54,top:408,label:"아래 벽"},{type:"down",at:0.5,w:56,bottom:295,label:"위 벽"},{type:"up",at:0.5,w:56,top:465,label:"아래 벽"},{type:"down",at:0.83,w:54,bottom:255,label:"위 벽"},{type:"up",at:0.83,w:54,top:425,label:"아래 벽"}]},
  {title:"25. 해안 동굴",goal:"천장이 세 번 낮아지는 구간을 통과해요",tip:"천장이 세 번 낮아지는 구간을 통과해요",vehicle:"ambulance",gap:760,leftY:405,rightY:410,waterY:585,par:1.36,obstacles:[{type:"down",at:0.24,w:65,bottom:280,label:"동굴"},{type:"down",at:0.52,w:65,bottom:325,label:"동굴"},{type:"down",at:0.8,w:65,bottom:275,label:"동굴"}]},
  {title:"26. 파도 암초",goal:"크기가 다른 암초 네 개를 피해요",tip:"크기가 다른 암초 네 개를 피해요",vehicle:"sedan",gap:780,leftY:408,rightY:395,waterY:590,par:1.46,obstacles:[{type:"up",at:0.14,w:52,top:360,label:"암초"},{type:"up",at:0.38,w:64,top:337,label:"암초"},{type:"up",at:0.64,w:50,top:355,label:"암초"},{type:"up",at:0.88,w:48,top:365,label:"암초"}]},
  {title:"27. 좁아진 해협",goal:"위아래 통로를 연속으로 번갈아 통과해요",tip:"위아래 통로를 연속으로 번갈아 통과해요",vehicle:"truck",gap:810,leftY:420,rightY:390,waterY:598,par:1.48,obstacles:[{type:"down",at:0.2,w:55,bottom:310,label:"낮은 천장"},{type:"up",at:0.48,w:60,top:353,label:"암초"},{type:"down",at:0.79,w:58,bottom:300,label:"천장"}]},
  {title:"28. 항구의 관문",goal:"네 관문을 지나 화물차를 건너게 해요",tip:"네 관문을 지나 화물차를 건너게 해요",vehicle:"truck",gap:820,leftY:410,rightY:400,waterY:598,par:1.55,obstacles:[{type:"down",at:0.15,w:44,bottom:255,label:"위 관문"},{type:"up",at:0.15,w:44,top:425,label:"아래 관문"},{type:"down",at:0.38,w:46,bottom:310,label:"위 관문"},{type:"up",at:0.38,w:46,top:485,label:"아래 관문"},{type:"down",at:0.62,w:46,bottom:240,label:"위 관문"},{type:"up",at:0.62,w:46,top:410,label:"아래 관문"},{type:"down",at:0.86,w:44,bottom:295,label:"위 관문"},{type:"up",at:0.86,w:44,top:470,label:"아래 관문"}]},
  {title:"29. 사막의 거대한 바위",goal:"두 개의 높은 바위를 우회해요",tip:"두 개의 높은 바위를 우회해요",vehicle:"bus",gap:770,leftY:415,rightY:405,waterY:590,par:1.4,obstacles:[{type:"up",at:0.3,w:110,top:340,label:"바위"},{type:"up",at:0.71,w:110,top:345,label:"바위"}]},
  {title:"30. 사막 협곡",goal:"천장과 바위를 지나 마지막 관문으로 가요",tip:"천장과 바위를 지나 마지막 관문으로 가요",vehicle:"ambulance",gap:800,leftY:408,rightY:400,waterY:597,par:1.5,obstacles:[{type:"down",at:0.17,w:58,bottom:300,label:"천장"},{type:"up",at:0.43,w:60,top:355,label:"바위"},{type:"down",at:0.75,w:54,bottom:250,label:"위 문"},{type:"up",at:0.75,w:54,top:423,label:"아래 문"}]},
  {title:"31. 바위 사이 길",goal:"두 관문 사이에 큰 바위가 있어요",tip:"두 관문 사이에 큰 바위가 있어요",vehicle:"firetruck",gap:820,leftY:410,rightY:400,waterY:597,par:1.55,obstacles:[{type:"down",at:0.17,w:52,bottom:255,label:"위 문"},{type:"up",at:0.17,w:52,top:425,label:"아래 문"},{type:"up",at:0.5,w:66,top:342,label:"바위"},{type:"down",at:0.82,w:52,bottom:300,label:"위 문"},{type:"up",at:0.82,w:52,top:470,label:"아래 문"}]},
  {title:"32. 노을빛 대협곡",goal:"다섯 바위와 천장을 번갈아 통과해요",tip:"다섯 바위와 천장을 번갈아 통과해요",vehicle:"truck",gap:840,leftY:418,rightY:390,waterY:599,par:1.6,obstacles:[{type:"up",at:0.1,w:42,top:360,label:"바위"},{type:"down",at:0.29,w:44,bottom:285,label:"천장"},{type:"up",at:0.48,w:42,top:345,label:"바위"},{type:"down",at:0.67,w:44,bottom:310,label:"천장"},{type:"up",at:0.87,w:42,top:352,label:"바위"}]},
  {title:"33. 빗속의 고가",goal:"낮은 천장 두 개 사이로 기둥을 넘어요",tip:"낮은 천장 두 개 사이로 기둥을 넘어요",vehicle:"sedan",gap:760,leftY:405,rightY:395,waterY:587,par:1.47,obstacles:[{type:"down",at:0.19,w:70,bottom:295,label:"천장"},{type:"up",at:0.5,w:75,top:340,label:"기둥"},{type:"down",at:0.82,w:70,bottom:300,label:"천장"}]},
  {title:"34. 안개 속 관문",goal:"높은 관문과 낮은 관문을 지나요",tip:"높은 관문과 낮은 관문을 지나요",vehicle:"bus",gap:800,leftY:400,rightY:410,waterY:592,par:1.43,obstacles:[{type:"down",at:0.27,w:75,bottom:245,label:"관문"},{type:"up",at:0.27,w:75,top:405,label:"관문"},{type:"down",at:0.72,w:75,bottom:320,label:"관문"},{type:"up",at:0.72,w:75,top:485,label:"관문"}]},
  {title:"35. 번개 협곡",goal:"네 장애물을 빨리 파악하고 길을 그려요",tip:"네 장애물을 빨리 파악하고 길을 그려요",vehicle:"ambulance",gap:820,leftY:405,rightY:395,waterY:595,par:1.54,obstacles:[{type:"up",at:0.14,w:50,top:348,label:"바위"},{type:"down",at:0.38,w:55,bottom:300,label:"천장"},{type:"up",at:0.62,w:55,top:350,label:"바위"},{type:"down",at:0.87,w:50,bottom:285,label:"천장"}]},
  {title:"36. 비바람 대교",goal:"세 개의 좁은 관문을 지나야 해요",tip:"세 개의 좁은 관문을 지나야 해요",vehicle:"firetruck",gap:840,leftY:410,rightY:395,waterY:599,par:1.57,obstacles:[{type:"down",at:0.18,w:53,bottom:275,label:"천장"},{type:"up",at:0.18,w:53,top:445,label:"바위"},{type:"down",at:0.51,w:55,bottom:225,label:"천장"},{type:"up",at:0.51,w:55,top:395,label:"바위"},{type:"down",at:0.83,w:53,bottom:315,label:"천장"},{type:"up",at:0.83,w:53,top:485,label:"바위"}]},
  {title:"37. 마지막 연습",goal:"길이 긴 장애물 두 개를 넘어가요",tip:"길이 긴 장애물 두 개를 넘어가요",vehicle:"sedan",gap:820,leftY:415,rightY:400,waterY:594,par:1.42,obstacles:[{type:"up",at:0.29,w:135,top:345,label:"긴 암초"},{type:"up",at:0.71,w:135,top:348,label:"긴 암초"}]},
  {title:"38. 교차 관문",goal:"높은 관문과 낮은 관문이 번갈아 나타나요",tip:"높은 관문과 낮은 관문이 번갈아 나타나요",vehicle:"bus",gap:840,leftY:410,rightY:405,waterY:597,par:1.6,obstacles:[{type:"down",at:0.15,w:48,bottom:225,label:"관문"},{type:"up",at:0.15,w:48,top:395,label:"관문"},{type:"down",at:0.38,w:48,bottom:300,label:"관문"},{type:"up",at:0.38,w:48,top:470,label:"관문"},{type:"down",at:0.63,w:48,bottom:245,label:"관문"},{type:"up",at:0.63,w:48,top:415,label:"관문"},{type:"down",at:0.87,w:48,bottom:290,label:"관문"},{type:"up",at:0.87,w:48,top:460,label:"관문"}]},
  {title:"39. 최후의 굽잇길",goal:"위쪽 바위 셋과 아래쪽 천장 둘을 피해요",tip:"위쪽 바위 셋과 아래쪽 천장 둘을 피해요",vehicle:"firetruck",gap:840,leftY:415,rightY:395,waterY:598,par:1.63,obstacles:[{type:"up",at:0.11,w:45,top:355,label:"바위"},{type:"down",at:0.3,w:46,bottom:300,label:"천장"},{type:"up",at:0.49,w:45,top:343,label:"바위"},{type:"down",at:0.68,w:46,bottom:300,label:"천장"},{type:"up",at:0.89,w:44,top:355,label:"바위"}]},
  {title:"40. 무지개 대교",goal:"다섯 관문을 지나 마지막 화물차를 건너게 해요",tip:"다섯 관문을 지나 마지막 화물차를 건너게 해요",vehicle:"truck",gap:840,leftY:410,rightY:395,waterY:599,par:1.67,obstacles:[{type:"down",at:0.11,w:38,bottom:255,label:"위 문"},{type:"up",at:0.11,w:38,top:425,label:"아래 문"},{type:"down",at:0.3,w:40,bottom:300,label:"위 문"},{type:"up",at:0.3,w:40,top:470,label:"아래 문"},{type:"down",at:0.5,w:40,bottom:235,label:"위 문"},{type:"up",at:0.5,w:40,top:405,label:"아래 문"},{type:"down",at:0.7,w:40,bottom:310,label:"위 문"},{type:"up",at:0.7,w:40,top:480,label:"아래 문"},{type:"down",at:0.9,w:38,bottom:260,label:"위 문"},{type:"up",at:0.9,w:38,top:430,label:"아래 문"}]}
];

var S={
  level:0,
  mode:"build",
  points:[],
  roadProfile:null,
  drawing:false,
  activePointerId:null,
  pointMode:false,
  waypoints:[],
  drawLength:0,
  bridgeReady:false,
  vehicle:null,
  pointer:null,
  pointerAngle:0,
  last:performance.now(),
  paused:false,
  toastTimer:0,
  hintTimer:0,
  autoTimer:0,
  smoke:[],
  failure:null,
  progressStep:-1,
  crashFlash:0
};

var audio={
  ctx:null,
  master:null,
  engineGain:null,
  engineA:null,
  engineB:null,
  filter:null
};

function clamp(v,a,b){return Math.max(a,Math.min(b,v))}
function dist(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}
function level(){return LEVELS[S.level]}

function banks(){
  var L=level(),cx=W/2;
  return{
    leftX:cx-L.gap/2,
    rightX:cx+L.gap/2,
    leftY:L.leftY,
    rightY:L.rightY,
    waterY:L.waterY
  };
}

function pointFromEvent(e){
  var r=canvas.getBoundingClientRect();
  // The canvas keeps its true aspect ratio; on wide screens its top/bottom may be clipped by the play frame.
  return{
    x:clamp((e.clientX-r.left)*W/Math.max(1,r.width),0,W),
    y:clamp((e.clientY-r.top)*H/Math.max(1,r.height),0,H)
  };
}

function ensureAudio(){
  if(audio.ctx){
    if(audio.ctx.state==="suspended")audio.ctx.resume().catch(function(){});
    return audio.ctx;
  }
  try{
    var AC=window.AudioContext||window.webkitAudioContext;
    if(!AC)return null;
    audio.ctx=new AC();
    audio.master=audio.ctx.createGain();
    audio.master.gain.value=.72;
    audio.master.connect(audio.ctx.destination);
    if(audio.ctx.state==="suspended")audio.ctx.resume().catch(function(){});
    return audio.ctx;
  }catch(_){
    return null;
  }
}

function stopEngine(fade){
  var ac=audio.ctx;
  if(!ac||!audio.engineGain)return;
  var now=ac.currentTime,seconds=fade==null ? .12 : fade;
  try{
    audio.engineGain.gain.cancelScheduledValues(now);
    audio.engineGain.gain.setValueAtTime(Math.max(.0001,audio.engineGain.gain.value),now);
    audio.engineGain.gain.exponentialRampToValueAtTime(.0001,now+seconds);
    if(audio.engineA)audio.engineA.stop(now+seconds+.03);
    if(audio.engineB)audio.engineB.stop(now+seconds+.03);
  }catch(_){}
  audio.engineGain=null;
  audio.engineA=null;
  audio.engineB=null;
  audio.filter=null;
}

function startEngine(){
  var ac=ensureAudio();
  if(!ac)return;
  stopEngine(.03);
  try{
    var now=ac.currentTime;
    var gain=ac.createGain();
    var filter=ac.createBiquadFilter();
    var a=ac.createOscillator();
    var b=ac.createOscillator();

    a.type="sawtooth";
    b.type="triangle";
    a.frequency.setValueAtTime(46,now);
    a.frequency.exponentialRampToValueAtTime(66,now+.28);
    b.frequency.setValueAtTime(92,now);
    b.frequency.exponentialRampToValueAtTime(132,now+.28);

    filter.type="lowpass";
    filter.frequency.value=420;
    filter.Q.value=.7;

    gain.gain.setValueAtTime(.0001,now);
    gain.gain.exponentialRampToValueAtTime(.035,now+.11);

    a.connect(filter);
    b.connect(filter);
    filter.connect(gain);
    gain.connect(audio.master);

    a.start(now);
    b.start(now);

    audio.engineGain=gain;
    audio.engineA=a;
    audio.engineB=b;
    audio.filter=filter;
  }catch(_){}
}

function updateEngine(angle){
  var ac=audio.ctx;
  if(!ac||!audio.engineA||!audio.engineB)return;
  var now=ac.currentTime;
  var load=clamp(Math.abs(angle),0,1);
  var base=62+load*22;
  try{
    audio.engineA.frequency.setTargetAtTime(base,now,.05);
    audio.engineB.frequency.setTargetAtTime(base*2.02,now,.05);
    if(audio.filter)audio.filter.frequency.setTargetAtTime(390+load*170,now,.08);
  }catch(_){}
}

function crashSound(){
  var ac=ensureAudio();
  if(!ac)return;
  try{
    var now=ac.currentTime;
    var osc=ac.createOscillator(),g=ac.createGain();
    osc.type="square";
    osc.frequency.setValueAtTime(115,now);
    osc.frequency.exponentialRampToValueAtTime(42,now+.18);
    g.gain.setValueAtTime(.055,now);
    g.gain.exponentialRampToValueAtTime(.0001,now+.2);
    osc.connect(g);g.connect(audio.master);
    osc.start(now);osc.stop(now+.21);
  }catch(_){}
}

function showToast(msg){
  el.toast.textContent=msg;
  el.toast.classList.add("show");
  clearTimeout(S.toastTimer);
  S.toastTimer=setTimeout(function(){el.toast.classList.remove("show")},1500);
}

function showHint(msg,fade){
  clearTimeout(S.hintTimer);
  el.hint.textContent=msg;
  el.hint.classList.remove("fade");
  if(fade!==false)S.hintTimer=setTimeout(function(){el.hint.classList.add("fade")},2400);
}

function parkVehicle(){
  var b=banks(),v=VEHICLES[level().vehicle];
  S.vehicle={
    x:b.leftX-58,
    y:b.leftY-29,
    angle:0,
    speed:v.speed,
    fall:false,
    vy:0,
    wobble:0
  };
}

function resetLevel(){
  clearTimeout(S.autoTimer);
  stopEngine(.04);
  S.mode="build";
  S.points=[];
  S.roadProfile=null;
  S.drawing=false;
  S.activePointerId=null;
  S.waypoints=[];
  S.drawLength=0;
  S.bridgeReady=false;
  S.pointer=null;
  S.smoke=[];
  S.crashFlash=0;
  S.failure=null;
  el.result.classList.add("hidden");
  el.stageTitle.textContent=level().title+" / "+LEVELS.length;
  el.stageSelect.value=String(S.level);
  el.stageGoal.textContent=sceneTheme().name+" · "+level().goal;
  parkVehicle();
  showHint(level().tip,false);
  updateControls();
}

function updateControls(){
  el.modeBtn.textContent=S.pointMode?"모드: 점 찍기":"모드: 손가락 그리기";
  el.modeBtn.setAttribute("aria-pressed",String(S.pointMode));
  el.undoBtn.classList.toggle("hidden",!S.pointMode);
  el.goBtn.classList.toggle("hidden",!S.pointMode);
  el.undoBtn.disabled=!S.waypoints.length||S.mode!=="build"||S.paused;
  el.goBtn.disabled=S.mode!=="build"||S.paused;
  el.modeBtn.disabled=S.mode==="run"||S.paused;
  el.stageSelect.disabled=S.mode==="run"||S.paused;
  el.prev.disabled=el.next.disabled=el.stageSelect.disabled;
}
function abortStroke(){
  if(!S.drawing)return;
  S.drawing=false;
  S.activePointerId=null;
  S.points=[];
  S.roadProfile=null;
  S.drawLength=0;
  S.pointer=null;
  S.bridgeReady=false;
  showHint("터치가 끊겼어요. 다시 그려 주세요.",false);
}
function startStroke(p){
  if(S.paused||S.mode!=="build"||S.pointMode)return;
  var b=banks();
  if(p.x>b.leftX+125){
    showToast("왼쪽 출발점 근처부터 그려 주세요");
    return;
  }
  clearTimeout(S.autoTimer);
  stopEngine(.03);
  S.points=[{x:b.leftX,y:b.leftY}];
  S.waypoints=[];
  S.roadProfile=null;
  S.bridgeReady=false;
  S.drawLength=0;
  S.drawing=true;
  S.pointer=p;
  S.pointerAngle=0;
  S.smoke=[];
  S.crashFlash=0;
  S.failure=null;
  parkVehicle();
  if(p.x>b.leftX+4)appendPoint({x:p.x,y:p.y},true);
}
function appendPoint(p,force){
  var pts=S.points,b=banks();
  if(pts.length>=MAX_POINTS)return;
  p={x:clamp(p.x,b.leftX,b.rightX),y:clamp(p.y,35,H-35)};
  var last=pts.length?pts[pts.length-1]:null;
  if(last){
    // A road must advance toward the goal. Backtracking can create a road
    // different from what the player drew when re-sampled by X.
    if(p.x<=last.x+1)return;
    var d=dist(last,p);
    if(!force&&d<3)return;
    S.drawLength+=d;
    S.pointerAngle=Math.atan2(p.y-last.y,p.x-last.x);
  }
  pts.push(p);
  S.pointer=p;
}
function extendStroke(p){
  if(!S.drawing||S.paused)return;
  appendPoint(p,false);
}
function rebuildWaypointPreview(){
  S.failure=null;
  var b=banks();
  S.points=[{x:b.leftX,y:b.leftY}].concat(S.waypoints,[{x:b.rightX,y:b.rightY}]);
  S.drawLength=0;
  for(var i=1;i<S.points.length;i++)S.drawLength+=dist(S.points[i-1],S.points[i]);
  S.roadProfile=null;
  S.bridgeReady=false;
  updateControls();
}
function addWaypoint(p){
  if(!S.pointMode||S.paused||S.mode!=="build")return;
  var b=banks(),last=S.waypoints[S.waypoints.length-1];
  p={x:clamp(p.x,b.leftX+22,b.rightX-22),y:clamp(p.y,45,H-45)};
  // Keep a strictly increasing X order, but don't reject close points:
  // narrow obstacle gaps often need several waypoints just a few pixels apart.
  if(last&&p.x<=last.x+1){
    showToast("점을 왼쪽에서 오른쪽 순서로 찍어 주세요");
    return;
  }
  if(S.waypoints.length>=14){showToast("점은 최대 14개까지 찍을 수 있어요");return;}
  S.waypoints.push(p);
  rebuildWaypointPreview();
  showHint("점을 더 찍거나 '출발!'을 누르세요",false);
}
function runWaypoints(){
  if(!S.pointMode||S.paused||S.mode!=="build")return;
  rebuildWaypointPreview();
  S.roadProfile=buildRoadProfile();
  if(!S.roadProfile){showToast("길을 다시 확인해 주세요");return;}
  S.bridgeReady=true;
  startTest();
}

function segmentYAtX(a,b,x){
  var dx=b.x-a.x;
  if(Math.abs(dx)<0.001){
    if(Math.abs(x-a.x)<=SAMPLE_STEP)return Math.min(a.y,b.y);
    return null;
  }
  var t=(x-a.x)/dx;
  if(t<0||t>1)return null;
  return a.y+(b.y-a.y)*t;
}

function smoothProfile(profile){
  if(profile.length<3)return profile;
  var out=profile.slice();
  for(var pass=0;pass<2;pass++){
    var next=out.slice();
    for(var i=1;i<out.length-1;i++){
      next[i]=out[i-1]*.2+out[i]*.6+out[i+1]*.2;
    }
    out=next;
  }
  return out;
}

function buildRoadProfile(){
  var b=banks(),pts=S.points,count=Math.ceil((b.rightX-b.leftX)/SAMPLE_STEP)+1;
  if(pts.length<2||pts[0].x>b.leftX+1||pts[pts.length-1].x<b.rightX-1)return null;
  var profile=new Array(count),j=0;
  for(var i=0;i<count;i++){
    var x=Math.min(b.rightX,b.leftX+i*SAMPLE_STEP);
    while(j<pts.length-2&&pts[j+1].x<x)j++;
    var a=pts[j],c=pts[j+1],dx=c.x-a.x;
    if(dx<=0)return null;
    var t=clamp((x-a.x)/dx,0,1);
    profile[i]=a.y+(c.y-a.y)*t;
  }
  // Small high-frequency finger tremors are smoothed once. The canvas draws
  // this exact same profile during car simulation, preventing visual mismatch.
  profile=smoothProfile(profile);
  profile[0]=b.leftY;
  profile[profile.length-1]=b.rightY;
  return profile;
}

function finishStroke(){
  if(!S.drawing)return;
  S.drawing=false;
  S.activePointerId=null;
  S.pointer=null;
  var b=banks(),last=S.points[S.points.length-1];
  if(S.points.length<2||!last||last.x<b.rightX-110){
    S.points=[];
    S.roadProfile=null;
    S.bridgeReady=false;
    showToast("오른쪽 끝 근처까지 그려 주세요");
    return;
  }
  // A generous arrival zone and automatic bank connection make tablet play
  // possible without needing to hit a tiny 12px dot precisely.
  appendPoint({x:b.rightX,y:b.rightY},true);
  S.roadProfile=buildRoadProfile();
  if(!S.roadProfile){
    S.bridgeReady=false;
    showToast("길이 끊어졌어요. 다시 그려 주세요");
    return;
  }
  S.bridgeReady=true;
  showHint("좋아! 자동차가 출발합니다.",false);
  clearTimeout(S.autoTimer);
  S.autoTimer=setTimeout(function(){
    if(S.mode==="build"&&S.bridgeReady&&!S.drawing)startTest();
  },380);
}

function clearBridge(){
  if(S.paused)return;
  clearTimeout(S.autoTimer);
  stopEngine(.04);
  S.mode="build";
  S.points=[];
  S.roadProfile=null;
  S.bridgeReady=false;
  S.drawing=false;
  S.activePointerId=null;
  S.pointer=null;
  S.waypoints=[];
  S.drawLength=0;
  S.smoke=[];
  S.crashFlash=0;
  S.failure=null;
  el.result.classList.add("hidden");
  parkVehicle();
  showHint(level().tip,false);
  updateControls();
}

function roadYAt(x){
  var b=banks();
  if(x<=b.leftX)return b.leftY;
  if(x>=b.rightX)return b.rightY;
  if(!S.roadProfile)return null;
  var pos=(x-b.leftX)/SAMPLE_STEP;
  var i=Math.floor(pos);
  var t=pos-i;
  var a=S.roadProfile[clamp(i,0,S.roadProfile.length-1)];
  var c=S.roadProfile[clamp(i+1,0,S.roadProfile.length-1)];
  if(a==null||c==null)return null;
  return a+(c-a)*t;
}

function roadAngleAt(x){
  var y1=roadYAt(x-8),y2=roadYAt(x+8);
  if(y1==null||y2==null)return 0;
  return Math.atan2(y2-y1,16);
}

function resolvedObstacles(){
  var b=banks(),gap=b.rightX-b.leftX,L=level(),out=[];
  for(var i=0;i<L.obstacles.length;i++){
    var o=L.obstacles[i],x=b.leftX+gap*o.at;
    if(o.type==="up"){
      out.push({type:o.type,x:x-o.w/2,y:o.top,w:o.w,h:H-o.top,label:o.label||""});
    }else{
      out.push({type:o.type,x:x-o.w/2,y:0,w:o.w,h:o.bottom,label:o.label||""});
    }
  }
  return out;
}

function carHitsObstacle(v){
  var obs=resolvedObstacles();
  var left=v.x-29,right=v.x+32,top=v.y-34,bottom=v.y+17;
  for(var i=0;i<obs.length;i++){
    var o=obs[i];
    if(right>o.x&&left<o.x+o.w&&bottom>o.y&&top<o.y+o.h)return true;
  }
  return false;
}

function startTest(){
  if(S.paused||S.mode!=="build"||!S.bridgeReady||!S.roadProfile)return;
  var b=banks(),v=VEHICLES[level().vehicle];
  S.mode="run";
  S.failure=null;
  S.progressStep=-1;
  updateControls();
  S.vehicle={
    x:b.leftX-58,
    y:b.leftY-29,
    angle:0,
    speed:v.speed,
    fall:false,
    vy:0,
    wobble:0
  };
  S.smoke=[];
  startEngine();
  showHint("내가 그린 길을 달리는 중! · 0%",false);
  try{window.KidscadeGame?.start?.({level:S.level+1})}catch(_){}
}

function fail(msg,impact){
  if(S.mode!=="run")return;
  stopEngine(.06);
  if(impact){
    crashSound();
    S.crashFlash=1;
  }
  S.failure={x:S.vehicle.x,y:clamp(S.vehicle.y,70,banks().waterY-10),message:msg};
  S.mode="build";
  S.smoke=[];
  parkVehicle();
  updateControls();
  showToast(msg);
  showHint(msg+" · 표시된 위치를 확인하세요",false);
  try{window.KidscadeGame?.sound?.("wrong")}catch(_){}
}

function succeed(){
  if(S.mode!=="run")return;
  stopEngine(.16);
  S.mode="end";
  updateControls();
  showHint("도착! 안전하게 건넜어요.",false);
  var b=banks(),L=level();
  var direct=Math.hypot(b.rightX-b.leftX,b.rightY-b.leftY);
  var efficiency=S.drawLength/Math.max(1,direct);
  var relative=efficiency/Math.max(1,L.par||1);
  var stars=relative<1.09?3:relative<1.24?2:1;
  el.resultIcon.textContent="✓";
  document.getElementById("resultStage").textContent="다리야 버텨줘! · "+(S.level+1)+" / "+LEVELS.length+" 단계";
  el.resultTitle.textContent=(S.level+1)+"단계 성공!";
  document.getElementById("resultRating").textContent="획득 별 "+stars+" / 3";
  el.resultText.textContent=VEHICLES[L.vehicle].label+"가 무사히 도착했어요. "+(stars===3?"효율적인 경로를 완성했어요!":"더 짧은 경로로 별 3개에 도전하세요.");
  var resultViewToken=window.KidscadeResultAwards?.begin(el.resultText);
  window.KidscadeRank?.submit(el.resultText,{stage:S.level+1,stars});
  el.stars.textContent="★".repeat(stars)+"☆".repeat(3-stars);
  el.cont.textContent=S.level===LEVELS.length-1?"처음부터":"다음 단계";
  el.result.classList.remove("hidden");
  try{
    window.KidscadeGame?.result?.({scope:"stage",status:"completed",resultViewToken,outcome:"clear",stage:S.level+1,stars,endsSession:false});
    window.KidscadeGame?.milestone?.("bridge_crossing",{stage:S.level+1,uniqueKey:String(S.level+1),resultViewToken});
    window.KidscadeGame?.score?.((S.level+1)*100+stars*10);
    window.KidscadeGame?.sound?.("correct");
  }catch(_){}
}

function addSmoke(x,y){
  if(S.smoke.length>18)S.smoke.shift();
  S.smoke.push({x:x,y:y,r:5+Math.random()*4,life:1});
}

function updateRun(dt){
  if(S.crashFlash>0)S.crashFlash=Math.max(0,S.crashFlash-dt*4.5);
  if(S.mode!=="run"||S.paused||!S.vehicle)return;
  var b=banks(),v=S.vehicle;

  if(v.fall){
    v.vy+=760*dt;
    v.y+=v.vy*dt;
    v.angle+=2.1*dt;
    updateEngine(1);
    if(v.y>H+80)fail("길이 너무 아래로 내려갔어요",true);
    return;
  }

  v.x+=v.speed*dt;
  var progress=Math.floor(clamp((v.x-b.leftX)/(b.rightX-b.leftX),0,1)*10);
  if(progress!==S.progressStep){
    S.progressStep=progress;
    showHint("내가 그린 길을 달리는 중! · "+(progress*10)+"%",false);
  }
  var y=roadYAt(v.x);
  if(y==null){
    v.fall=true;
    v.vy=0;
    return;
  }

  if(v.x>=b.leftX&&v.x<=b.rightX&&y>b.waterY-18){
    v.fall=true;
    v.vy=35;
    return;
  }

  var targetAngle=roadAngleAt(v.x);
  v.angle+=(targetAngle-v.angle)*Math.min(1,dt*12);
  v.wobble+=dt*8;
  v.y=y-28+Math.sin(v.wobble)*1.2;
  updateEngine(v.angle);

  if(carHitsObstacle(v)){
    fail("쿵! 장애물을 피해 길을 다시 그려 보세요",true);
    return;
  }

  if(Math.random()<dt*7&&v.x>b.leftX-25)addSmoke(v.x-35,v.y+5);

  for(var i=S.smoke.length-1;i>=0;i--){
    var s=S.smoke[i];
    s.x-=20*dt;
    s.y-=18*dt;
    s.r+=8*dt;
    s.life-=dt*1.35;
    if(s.life<=0)S.smoke.splice(i,1);
  }

  if(v.x>b.rightX+90)succeed();
}

function drawCloud(x,y,s){
  ctx.fillStyle="rgba(255,255,255,.82)";
  ctx.beginPath();
  ctx.arc(x,y,26*s,0,TAU);
  ctx.arc(x+28*s,y-8*s,21*s,0,TAU);
  ctx.arc(x+55*s,y,25*s,0,TAU);
  ctx.fill();
}

function drawEndpoint(x,y,active){
  ctx.save();
  ctx.strokeStyle=active?"rgba(255,216,72,.98)":"rgba(255,255,255,.92)";
  ctx.fillStyle=active?"rgba(255,216,72,.26)":"rgba(255,255,255,.18)";
  ctx.lineWidth=4;
  ctx.beginPath();
  ctx.arc(x,y,12,0,TAU);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawHazardStripe(x,y,w,flip){
  ctx.save();
  ctx.beginPath();
  ctx.rect(x,y,w,14);
  ctx.clip();
  ctx.fillStyle="#f5c542";
  ctx.fillRect(x,y,w,14);
  ctx.strokeStyle="#34363b";
  ctx.lineWidth=10;
  for(var xx=x-20;xx<x+w+25;xx+=28){
    ctx.beginPath();
    ctx.moveTo(xx,flip?y+14:y);
    ctx.lineTo(xx+18,flip?y:y+14);
    ctx.stroke();
  }
  ctx.restore();
}

function drawObstacles(){
  var obs=resolvedObstacles();
  for(var i=0;i<obs.length;i++){
    var o=obs[i];
    var grad=ctx.createLinearGradient(o.x,o.y,o.x+o.w,o.y);
    grad.addColorStop(0,"#58636e");
    grad.addColorStop(.5,"#39434d");
    grad.addColorStop(1,"#636f79");
    ctx.fillStyle=grad;
    ctx.fillRect(o.x,o.y,o.w,o.h);

    ctx.strokeStyle="rgba(255,255,255,.13)";
    ctx.lineWidth=3;
    ctx.strokeRect(o.x+2,o.y+2,o.w-4,o.h-4);

    if(o.type==="up"){
      drawHazardStripe(o.x,o.y,o.w,false);
    }else{
      drawHazardStripe(o.x,o.y+o.h-14,o.w,true);
      ctx.strokeStyle="#252d35";
      ctx.lineWidth=6;
      ctx.beginPath();
      ctx.moveTo(o.x+o.w*.25,0);
      ctx.lineTo(o.x+o.w*.25,Math.max(0,o.h-2));
      ctx.moveTo(o.x+o.w*.75,0);
      ctx.lineTo(o.x+o.w*.75,Math.max(0,o.h-2));
      ctx.stroke();
    }
  }
}


var SCENES=[
  {name:"초록 들판",sky:"#82c7e5",horizon:"#e4f0ca",far:"#a0c6a2",near:"#729f80",ground:"#526c46",soil:"#85694e",water:"#438fa8",kind:"field"},
  {name:"공사 현장",sky:"#a4c6d4",horizon:"#eee0bd",far:"#b3b3a2",near:"#8e9b93",ground:"#927b4a",soil:"#796451",water:"#4c8897",kind:"works"},
  {name:"도시 외곽",sky:"#88b7d2",horizon:"#dae6e7",far:"#a1b7c3",near:"#718d9c",ground:"#677980",soil:"#586d76",water:"#477d99",kind:"city"},
  {name:"높은 산맥",sky:"#739fc7",horizon:"#deebee",far:"#a5b8c8",near:"#748c9d",ground:"#6c8b69",soil:"#68747b",water:"#45869b",kind:"mountain"},
  {name:"푸른 해안",sky:"#7dc7dd",horizon:"#ededd7",far:"#9ac5c5",near:"#65a4a8",ground:"#d1b67b",soil:"#ad9369",water:"#367f9b",kind:"coast"},
  {name:"붉은 사막",sky:"#e9ab75",horizon:"#fbe2b0",far:"#d4a180",near:"#b77d62",ground:"#c4a26a",soil:"#a26b4e",water:"#477e88",kind:"desert"},
  {name:"폭풍의 협곡",sky:"#526c91",horizon:"#a4bdca",far:"#8399ab",near:"#637c8e",ground:"#687b7c",soil:"#4e626c",water:"#416b87",kind:"storm"}
];
function sceneTheme(){return SCENES[S.level<8?0:S.level<16?1:S.level<20?2:S.level<24?3:S.level<28?4:S.level<32?5:6]}
function scenePolygon(points,color){
  ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);
  for(var i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);
  ctx.closePath();ctx.fill();
}
function drawLandscape(t){
  if(t.kind==="city"||t.kind==="works"){
    for(var i=0;i<19;i++){
      var x=i*67,w=49+(i%3)*5,h=48+(i*37%120),y=400-h;
      ctx.fillStyle=i%2?t.far:t.near;ctx.fillRect(x,y,w,h);
      ctx.fillStyle="rgba(242,249,237,.35)";
      for(var yy=y+12;yy<390;yy+=18){ctx.fillRect(x+9,yy,8,8);ctx.fillRect(x+29,yy,8,8);}
    }
    if(t.kind==="works"){
      ctx.strokeStyle=t.near;ctx.lineWidth=7;ctx.beginPath();
      ctx.moveTo(140,400);ctx.lineTo(140,180);ctx.lineTo(375,180);
      ctx.moveTo(140,180);ctx.lineTo(100,218);ctx.lineTo(250,180);
      ctx.moveTo(340,180);ctx.lineTo(340,250);ctx.stroke();
    }
  }else{
    scenePolygon([[0,370],[0,290],[115,232],[220,314],[355,190],[465,292],[610,222],[720,315],[885,177],[1030,291],[1200,218],[1200,420],[0,420]],t.far);
    scenePolygon([[0,420],[0,348],[150,291],[280,361],[420,302],[560,372],[760,286],[900,366],[1040,292],[1200,344],[1200,450]],t.near);
    if(t.kind==="mountain"){
      scenePolygon([[300,244],[355,190],[403,239],[370,225],[352,240],[338,224]],"#eef4f2");
      scenePolygon([[829,233],[885,177],[934,232],[903,213],[885,228],[870,213]],"#eef4f2");
    }
    if(t.kind==="field"||t.kind==="mountain"){
      for(var j=0;j<12;j++){
        var tx=j*106+24,ty=375+(j%3)*9;
        scenePolygon([[tx-16,ty],[tx,ty-48],[tx+16,ty]],t.ground);
        ctx.fillStyle=t.soil;ctx.fillRect(tx-3,ty,6,12);
      }
    }
  }
}
function drawBank(x,y,w,t){
  ctx.fillStyle=t.soil;ctx.fillRect(x,y,w,H-y);
  ctx.save();ctx.beginPath();ctx.rect(x,y,w,H-y);ctx.clip();
  ctx.strokeStyle="rgba(35,49,57,.20)";ctx.lineWidth=2;
  for(var row=y+58;row<H;row+=51){
    ctx.beginPath();ctx.moveTo(x,row);
    for(var px=x;px<x+w+36;px+=36)ctx.lineTo(px,row+((px/36|0)%3-1)*7);
    ctx.stroke();
  }
  ctx.fillStyle=t.ground;ctx.fillRect(x,y,w,32);
  ctx.fillStyle="#35464d";ctx.fillRect(x,y,w,17);
  ctx.fillStyle="#eef0d5";ctx.fillRect(x,y+3,w,3);
  ctx.restore();
}
function drawBackground(){
  var b=banks(),t=sceneTheme();
  var sky=ctx.createLinearGradient(0,0,0,H);
  sky.addColorStop(0,t.sky);sky.addColorStop(.74,t.horizon);
  ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
  if(t.kind!=="storm"){ctx.fillStyle="rgba(255,244,199,.76)";ctx.beginPath();ctx.arc(995,150,48,0,TAU);ctx.fill();}
  drawCloud(95,105,1);drawCloud(380,145,.72);drawCloud(930,112,.88);
  drawLandscape(t);
  ctx.fillStyle=t.water;ctx.fillRect(b.leftX,b.waterY,b.rightX-b.leftX,H-b.waterY);
  ctx.fillStyle="rgba(255,255,255,.55)";ctx.fillRect(b.leftX,b.waterY,b.rightX-b.leftX,3);
  ctx.strokeStyle="rgba(235,250,251,.34)";ctx.lineWidth=2;
  for(var y=b.waterY+15;y<H;y+=20){
    ctx.beginPath();ctx.moveTo(b.leftX+8,y);
    for(var x=b.leftX+8;x<b.rightX-10;x+=38)ctx.quadraticCurveTo(x+12,y-5,x+25,y);
    ctx.stroke();
  }
  drawBank(0,b.leftY,b.leftX,t);drawBank(b.rightX,b.rightY,W-b.rightX,t);
  ctx.fillStyle="#34464e";ctx.fillRect(b.rightX+58,b.rightY-95,5,95);
  for(var r=0;r<3;r++)for(var c=0;c<4;c++){
    ctx.fillStyle=(r+c)%2?"#26363e":"#fff9ed";
    ctx.fillRect(b.rightX+63+c*11,b.rightY-95+r*11,11,11);
  }
  if(S.mode==="build"){drawEndpoint(b.leftX,b.leftY,S.drawing);drawEndpoint(b.rightX,b.rightY,S.drawing);}
}
function drawFailure(){
  if(!S.failure||S.mode!=="build")return;
  var p=S.failure;
  ctx.save();ctx.translate(p.x,p.y);
  ctx.strokeStyle="#fff";ctx.fillStyle="#b54235";ctx.lineWidth=4;
  ctx.beginPath();ctx.arc(0,0,17,0,TAU);ctx.fill();ctx.stroke();
  ctx.strokeStyle="#fff";ctx.lineWidth=4;ctx.lineCap="round";
  ctx.beginPath();ctx.moveTo(-6,-6);ctx.lineTo(6,6);ctx.moveTo(6,-6);ctx.lineTo(-6,6);ctx.stroke();
  ctx.restore();
}

function drawBridge(){
  var pts=S.points;
  if(pts.length<2)return;
  ctx.lineCap="round";
  ctx.lineJoin="round";
  function trace(offset){
    ctx.beginPath();
    if(S.roadProfile){
      var b=banks();
      ctx.moveTo(b.leftX,S.roadProfile[0]+offset);
      for(var i=1;i<S.roadProfile.length;i++)
        ctx.lineTo(Math.min(b.rightX,b.leftX+i*SAMPLE_STEP),S.roadProfile[i]+offset);
    }else{
      ctx.moveTo(pts[0].x,pts[0].y+offset);
      for(var j=1;j<pts.length;j++)ctx.lineTo(pts[j].x,pts[j].y+offset);
    }
  }
  ctx.strokeStyle="rgba(8,20,30,.24)";
  ctx.lineWidth=24;trace(5);ctx.stroke();
  ctx.strokeStyle="#f0d7a1";ctx.lineWidth=19;trace(0);ctx.stroke();
  ctx.strokeStyle=S.bridgeReady?"#35464d":"#4d6269";
  ctx.lineWidth=14;trace(0);ctx.stroke();
  ctx.strokeStyle="#f2d47c";ctx.lineWidth=2;
  ctx.setLineDash([13,11]);trace(0);ctx.stroke();ctx.setLineDash([]);
  if(S.pointMode&&S.mode==="build"){
    for(var k=0;k<S.waypoints.length;k++)drawEndpoint(S.waypoints[k].x,S.waypoints[k].y,true);
  }
}

function drawSmoke(){
  for(var i=0;i<S.smoke.length;i++){
    var s=S.smoke[i];
    ctx.fillStyle="rgba(255,255,255,"+(s.life*.75)+")";
    ctx.beginPath();
    ctx.arc(s.x,s.y,s.r,0,TAU);
    ctx.fill();
  }
}

function drawWheel(x,y,r){
  ctx.fillStyle="#20242b";
  ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();
  ctx.fillStyle="#f5f7f9";
  ctx.beginPath();ctx.arc(x,y,Math.max(3,r*.48),0,TAU);ctx.fill();
  ctx.save();ctx.translate(x,y);
  ctx.rotate((S.vehicle.x-banks().leftX+58)/r);
  ctx.strokeStyle="#65747b";ctx.lineWidth=1.4;
  for(var spoke=0;spoke<3;spoke++){ctx.rotate(TAU/3);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(r*.43,0);ctx.stroke();}
  ctx.restore();
}

function drawCar(){
  var v=S.vehicle;
  if(!v)return;
  var kind=level().vehicle;

  ctx.save();
  ctx.translate(v.x,v.y);
  ctx.rotate(clamp(v.angle,-1.15,1.15));
  ctx.fillStyle="rgba(24,38,43,.22)";
  ctx.beginPath();ctx.roundRect(-39,18,78,7,4);ctx.fill();

  if(kind==="bus"){
    ctx.fillStyle="#f5bd18";
    ctx.beginPath();ctx.roundRect(-38,-26,76,38,7);ctx.fill();
    ctx.fillStyle="#b9e4f5";
    for(var bx=-28;bx<=18;bx+=16)ctx.fillRect(bx,-20,12,12);
    ctx.fillStyle="#2f343a";ctx.fillRect(-35,1,70,5);
    drawWheel(-24,12,10);drawWheel(24,12,10);
    ctx.fillStyle="#fff7b3";ctx.beginPath();ctx.arc(37,-3,4,0,TAU);ctx.fill();
  }else if(kind==="ambulance"){
    ctx.fillStyle="#f5f7f9";
    ctx.beginPath();ctx.roundRect(-36,-20,72,32,7);ctx.fill();
    ctx.fillStyle="#d94b45";ctx.fillRect(-34,-5,68,6);
    ctx.fillRect(-7,-18,6,18);ctx.fillRect(-13,-12,18,6);
    ctx.fillStyle="#b9e4f5";ctx.fillRect(12,-15,16,10);
    ctx.fillStyle="#58a8ff";ctx.fillRect(-8,-26,8,6);
    ctx.fillStyle="#e34b4b";ctx.fillRect(2,-26,8,6);
    drawWheel(-23,12,10);drawWheel(23,12,10);
  }else if(kind==="firetruck"){
    ctx.fillStyle="#d8453d";
    ctx.beginPath();ctx.roundRect(-39,-20,78,32,6);ctx.fill();
    ctx.fillStyle="#f0f3f6";ctx.fillRect(-30,-29,54,6);
    ctx.strokeStyle="#f0f3f6";ctx.lineWidth=3;
    for(var lx=-24;lx<20;lx+=10){ctx.beginPath();ctx.moveTo(lx,-29);ctx.lineTo(lx+6,-20);ctx.stroke();}
    ctx.fillStyle="#b9e4f5";ctx.fillRect(19,-15,13,10);
    ctx.fillStyle="#ffd24d";ctx.fillRect(-4,-27,8,5);
    drawWheel(-25,12,10);drawWheel(25,12,10);
  }else if(kind==="truck"){
    ctx.fillStyle="#4f89c9";
    ctx.beginPath();ctx.roundRect(5,-20,34,32,6);ctx.fill();
    ctx.fillStyle="#b9e4f5";ctx.fillRect(15,-15,16,10);
    ctx.fillStyle="#c9d3dc";ctx.fillRect(-40,-27,44,39);
    ctx.strokeStyle="rgba(50,60,70,.45)";ctx.lineWidth=2;
    ctx.strokeRect(-38,-25,40,35);
    drawWheel(-25,12,10);drawWheel(24,12,10);
    ctx.fillStyle="#fff7b3";ctx.beginPath();ctx.arc(38,-3,4,0,TAU);ctx.fill();
  }else{
    ctx.fillStyle="#f8cf08";
    ctx.beginPath();ctx.roundRect(-34,-15,68,27,8);ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-20,-15);ctx.lineTo(-6,-31);ctx.quadraticCurveTo(0,-36,14,-33);ctx.lineTo(27,-15);ctx.closePath();ctx.fill();
    ctx.fillStyle="#a7def5";
    ctx.beginPath();ctx.moveTo(-13,-16);ctx.lineTo(-4,-28);ctx.lineTo(3,-29);ctx.lineTo(3,-16);ctx.closePath();ctx.fill();
    ctx.beginPath();ctx.moveTo(7,-29);ctx.lineTo(14,-28);ctx.lineTo(22,-16);ctx.lineTo(7,-16);ctx.closePath();ctx.fill();
    drawWheel(-20,12,10);drawWheel(21,12,10);
    ctx.fillStyle="#fff7b3";ctx.beginPath();ctx.arc(33,-4,4,0,TAU);ctx.fill();
  }

  if(kind==="sedan"||kind==="truck"||kind==="bus"){
    ctx.strokeStyle="rgba(255,255,255,.48)";ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(-30,-9);ctx.lineTo(-11,-9);ctx.stroke();
  }
  ctx.restore();
}
function drawMarker(){
  if(!S.drawing||!S.pointer)return;
  var p=S.pointer;
  ctx.save();
  ctx.translate(p.x,p.y);
  ctx.rotate(S.pointerAngle+.22);
  ctx.fillStyle="#1769ff";
  ctx.beginPath();
  ctx.roundRect(18,-9,78,18,8);
  ctx.fill();
  ctx.fillStyle="#eef5ff";
  ctx.fillRect(7,-9,23,18);
  ctx.fillStyle="#22262d";
  ctx.beginPath();
  ctx.moveTo(7,-9);
  ctx.lineTo(-5,0);
  ctx.lineTo(7,9);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function render(){
  ctx.clearRect(0,0,W,H);
  drawBackground();
  drawBridge();
  drawObstacles();
  drawSmoke();
  drawCar();
  drawFailure();
  drawMarker();
  if(S.crashFlash>0){
    ctx.fillStyle="rgba(255,226,80,"+(S.crashFlash*.32)+")";
    ctx.fillRect(0,0,W,H);
  }
}

function fitCanvas(){
  var wrap=canvas.parentElement;
  var r=wrap.getBoundingClientRect();
  // Wide landscape tablets get a bigger road. Only sky and deep water at
  // the top/bottom are clipped; the playable bridge stays in view.
  var wide=r.width/Math.max(1,r.height)>1.95;
  var scale=Math.max(.001,Math.min(r.width/W,r.height/(wide?520:H)));
  canvas.style.width=Math.max(1,Math.floor(W*scale))+"px";
  canvas.style.height=Math.max(1,Math.floor(H*scale))+"px";
}

function tick(now){
  var dt=Math.min(.04,Math.max(0,(now-S.last)/1000));
  S.last=now;
  if(!S.paused)updateRun(dt);
  render();
  requestAnimationFrame(tick);
}

function changeLevel(delta){
  if(S.mode==="run"||S.paused)return;
  S.level=(S.level+delta+LEVELS.length)%LEVELS.length;
  resetLevel();
}

canvas.addEventListener("pointerdown",function(e){
  if(S.paused||S.mode!=="build")return;
  if(S.drawing)return; // ignore any second finger
  if(e.cancelable)e.preventDefault();
  ensureAudio();
  if(S.pointMode){
    addWaypoint(pointFromEvent(e));
    return;
  }
  startStroke(pointFromEvent(e));
  if(S.drawing){
    S.activePointerId=e.pointerId;
    if(canvas.setPointerCapture)canvas.setPointerCapture(e.pointerId);
  }
});
canvas.addEventListener("pointermove",function(e){
  if(!S.drawing||S.paused||e.pointerId!==S.activePointerId)return;
  if(e.cancelable)e.preventDefault();
  extendStroke(pointFromEvent(e));
});
canvas.addEventListener("pointerup",function(e){
  if(!S.drawing||e.pointerId!==S.activePointerId)return;
  if(e.cancelable)e.preventDefault();
  extendStroke(pointFromEvent(e));
  finishStroke();
});
["pointercancel","lostpointercapture"].forEach(function(type){
  canvas.addEventListener(type,function(e){
    if(S.drawing&&e.pointerId===S.activePointerId)abortStroke();
  });
});
window.addEventListener("blur",abortStroke);
document.addEventListener("visibilitychange",function(){if(document.hidden)abortStroke()});

el.modeBtn.addEventListener("click",function(){
  if(S.paused||S.mode==="run")return;
  S.pointMode=!S.pointMode;
  clearBridge();
  showHint(S.pointMode?"점을 왼쪽부터 찍고 '출발!'을 누르세요":"왼쪽부터 오른쪽으로 한번에 그리세요",false);
});
el.undoBtn.addEventListener("click",function(){
  if(!S.pointMode||S.paused||S.mode!=="build")return;
  S.waypoints.pop();
  rebuildWaypointPreview();
});
el.goBtn.addEventListener("click",function(){ensureAudio();runWaypoints()});

el.reset.addEventListener("click",function(){ensureAudio();clearBridge()});
el.retry.addEventListener("click",function(){
  ensureAudio();
  el.result.classList.add("hidden");
  clearBridge();
});
el.cont.addEventListener("click",function(){
  ensureAudio();
  S.level=(S.level+1)%LEVELS.length;
  resetLevel();
});
el.stageSelect.addEventListener("change",function(){
  var target=Number(el.stageSelect.value);
  if(S.mode==="run"||S.paused||!Number.isInteger(target)||target<0||target>=LEVELS.length){el.stageSelect.value=String(S.level);return;}
  if(target===S.level)return;
  S.level=target;
  resetLevel();
});
el.prev.addEventListener("click",function(){ensureAudio();changeLevel(-1)});
el.next.addEventListener("click",function(){ensureAudio();changeLevel(1)});
el.help.addEventListener("click",function(){ensureAudio();el.tutorial.classList.remove("hidden")});
el.tutorialClose.addEventListener("click",function(){ensureAudio();el.tutorial.classList.add("hidden")});
window.addEventListener("resize",fitCanvas);

try{
  window.KidscadeGame?.registerPauseHandlers?.({
    pause:function(){
      if(S.drawing)abortStroke();
      clearTimeout(S.autoTimer);
      stopEngine(.04);
      S.paused=true;
      updateControls();
    },
    resume:function(){
      S.paused=false;
      updateControls();
      S.last=performance.now();
      if(S.mode==="run")startEngine();
    }
  });
}catch(_){}

resetLevel();
fitCanvas();
requestAnimationFrame(tick);
})();