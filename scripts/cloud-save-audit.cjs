// Run from the repository root. Read only tracked game sources, never browser data.
const fs = require('node:fs');
const path = require('node:path');
const games = require('../data/games.json').games;
const files = require('node:child_process').execFileSync('git',['ls-files','-z'],{maxBuffer:8e6})
  .toString().split('\0').filter(f=>/\.(?:html?|m?js|ts)$/i.test(f) && !/\b(?:vendor|node_modules)\//.test(f));
const proposals = {
  high_classroom_war_3d:['B','score 최고값'],
  math_timing_lcd:['B','정확히 10초 누적 횟수 · 랭크 제외'],
  math_pi_memory:['B','연속 자릿수'],
  high_bridge_builder:['A','단계별 최고 별점'],
  high_seed_volleyball:['B','난이도별 승리 점수 차'],
  swipe_spelling:['B','첫 시도 정답률'],
  cube3d:['A','월드 · 경쟁 제외'],
  high_metro_planner:['A','노선과 도시'],
  high_melody_workshop:['A','작곡 데이터 · 경쟁 제외'],
  high_one_life:['A','인물과 진행 상태'],
  high_byeokrando_voyage:['A','교역 진행과 자산'],
  trivia_drift_survival:['A','표류 진행 상태'],
  job_bogle_bunsik:['A','가게 진행 상태'],
  matter_playground:['A','창작물만 · 경쟁 제외'],
  another_earth:['A','세계 저장본 · 경쟁 제외']
};
const seen = new Set();
console.log('# 게임별 저장 조사\n');
console.log('카탈로그와 게임 전용 폴더의 소스에 나타난 정적 신호다. 루트 및 공유 폴더는 진입 파일만 검사한다. 외부 스크립트, 공통 SDK 내부 저장, 동적 키는 누락될 수 있다. 파일 수 0은 수동 확인 대상이다.\n');
console.log('LS와 IDB는 localStorage와 IndexedDB 언급 횟수다. 쓰기는 setItem 호출 위치 수이며 실제 저장 빈도와 다르다. API는 /api/ 문자열 또는 기록 모듈 참조이며 계정 저장을 보장하지 않는다. 기존 game-records Worker 허용 대상은 교실전쟁과 10초 기록이다.\n');
console.log('A는 장기 저장 검토, B는 결과 검토다. 별도 제안이 없는 게임은 장르 기반 예비 분류다. 모든 게임의 음량·조작·캐시는 C로 기기에 둔다. 크기·빈도·계정 분리는 전 행 미측정이다. A는 양 기기 수정 충돌, B는 결과 재전송 중복을 우선 검증한다. 가입자 데이터 업로드 허용 목록으로 사용하지 않는다.\n');
console.log('공통은 KidscadeStorage, 결과는 KidscadeGame.result 참조 수다. 직접 저장소 접근이 0인 경우도 공통 모듈을 확인한다.\n');
console.log('## 시범 게임 확인 결과\n');
console.log('- 큐브 아키텍트는 cubeArchitectWorldSaveV4_survival과 creative 슬롯을 분리한다. 내부 형식은 version 15다. 수정 블록, 위치, 가방과 동물 등을 포함한다. 로컬 지연 저장마다 서버에 올리지 않고 종료 및 체크포인트에서 변경분을 확인한다.');
console.log('- 보글보글 분식집은 bunsikTycoonProgressV1을 공통 저장소로 읽고 쓴다. 같은 키를 사용하는 학생이 바뀔 때 이전 데이터의 소유자를 확인하기 전에는 자동 이관하지 않는다.');
console.log('- 다리야 버텨줘!는 stage와 stars를 결과로 보낸다. 단계별 최고 별점과 성공한 단계 집합을 우선 보존한다.\n');
console.log('## 전체 목록\n');
console.log('|ID|게임|파일 수|LS|IDB|쓰기|공통|결과|API|후보|보존 또는 점수 제안|\n|---|---|---:|---:|---:|---:|---:|---:|---:|---|---|');
for(const g of games){
  if(seen.has(g.id)) throw Error(g.id);
  seen.add(g.id);
  const entry=decodeURIComponent(g.href.split(/[?#]/)[0]).replace(/^\.?\//,'');
  const dir=path.dirname(entry)+'/';
  const privateDir=dir.startsWith('games/') && dir!=='games/' && games.filter(x=>x.href.startsWith(dir)).length===1;
  const sources=files.filter(f=>f===entry || (privateDir && f.startsWith(dir)));
  const src=sources.map(f=>fs.readFileSync(f,'utf8')).join('\n');
  const count=re=>(src.match(re)||[]).length;
  const long=['sandbox','management','rpg','simulation'].includes(g.genre);
  const [group,goal]=proposals[g.id] || [long?'A':'B',({
    quiz:'문항 수별 정답률',sports:'난이도별 성적',rhythm:'곡별 정확도',puzzle:'단계별 성공',strategy:'시나리오별 달성',action:'모드별 최고 기록'
  })[g.genre] || '진행 상태 확인'];
  console.log('|'+[g.id,g.title.replaceAll('|','&#124;'),sources.length,count(/\blocalStorage\b/g),
    count(/\bindexedDB\b/g),count(/\.setItem\s*\(/g),count(/KidscadeStorage/g),count(/KidscadeGame\??\.result/g),count(/\/api\/|KidscadeGameRecords/g),group,goal].join('|')+'|');
}
