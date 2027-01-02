const test=require('node:test');
const assert=require('node:assert/strict');
const game=import('../games/teacher-classroom-sim-prototype/quick-day.mjs');
test('담임 도전 구성과 최대 활동 시간',async()=>{
 const {plan,seconds}=await game;
 assert.deepEqual(['업무','순발력','선택','관찰','꾸미기'].map(k=>plan.filter(([kind])=>k===kind).length),[7,5,4,2,2]);
 assert.equal(plan.reduce((n,[k])=>n+seconds[k],0),240);
});
test('지표는 범위 안에서 유지하고 교사 체력과 강점을 결산에 반영',async()=>{
 const {adjust,ending}=await game;
 assert.deepEqual(adjust([98,1,2,3],[6,-5,0,2]),[100,0,2,5]);
 assert.equal(ending([88,90,85,20]),'오늘은 푹 쉬어요');
 assert.equal(ending([88,90,85,65]),'전설의 담임');
 assert.equal(ending([45,90,47,65]),'웃음 가득한 교실');
});
test('완주 선택 64가지에서 세 가지 강점과 균형 엔딩을 모두 얻을 수 있다',async()=>{
 const {plan,reward,adjust,ending}=await game;
 const counts={};
 for(let mask=0;mask<64;mask++){
  let stats=[50,50,50,65],bit=0;
  plan.forEach(([type],i)=>{
   const pick=['선택','꾸미기'].includes(type)?(mask>>bit++)&1:0;
   stats=adjust(stats,reward(i,pick));
  });
  const title=ending(stats);
  counts[title]=(counts[title]||0)+1;
 }
 for(const title of ['전설의 담임','배움이 넘치는 교실','웃음 가득한 교실','서로 돕는 교실']){
  assert.ok(counts[title]>=5&&counts[title]<32);
 }
});
test('동그라미와 양방향 빗금을 구분하고 점과 수평선은 무시한다',async()=>{
 const {penMark}=await import('../games/teacher-classroom-sim-prototype/quick-hands.mjs');
 const dot={x:0,y:0},end={x:50,y:50};
 assert.equal(penMark([dot]),null);
 assert.equal(penMark([dot,{x:60,y:1}]),null);
 assert.equal(penMark([dot,end]),'slash');
 assert.equal(penMark([end,dot]),'slash');
 assert.equal(penMark(Array.from({length:25},(_,i)=>({x:50*Math.cos(i*Math.PI/12),y:50*Math.sin(i*Math.PI/12)}))),'circle');
});

const props=import('../games/teacher-classroom-sim-prototype/quick-props.mjs');
test('15명 모두 다른 줄에서 같은 줄 짝 옆으로 이동한다',async()=>{
 const {seatPair}=await props;
 for(const order of [Array.from({length:15},(_,i)=>i),Array.from({length:15},(_,i)=>i*7%15)]){
  for(const id of order){
   const [target,friend]=seatPair(order,id);
   const row=x=>Math.floor(order.indexOf(x)/5);
   assert.notEqual(row(id),row(target));
   assert.equal(row(target),row(friend));
   assert.equal(Math.abs(order.indexOf(target)-order.indexOf(friend)),1);
  }
 }
});
test('식판의 세 칸은 독립적이고 각 0~3번만 담을 수 있다',async()=>{
 const {scoop}=await props;
 const plate=[0,2,3];
 assert.deepEqual(scoop(plate,0,-1),plate);
 assert.deepEqual(scoop(plate,2,1),plate);
 assert.deepEqual(scoop(plate,1,1),[0,3,3]);
 assert.deepEqual(scoop(plate,1,-1),[0,1,3]);
 assert.deepEqual(plate,[0,2,3]);
});

test('단일 교실 진입과 종례 성적 경계',async()=>{
 const {dayResult}=await game;
 const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'../games/teacher-classroom-sim-prototype/index.html'),'utf8');
 assert.match(html,/quick-day\.mjs/);
 assert.doesNotMatch(html,/8일|school-day-game|quick\.html/);
 assert.match(html,/data-game-id="job_teacher_classroom"/);
 assert.equal(dayResult(17).outcome,'fail');
 assert.equal(dayResult(18).outcome,'clear');
 assert.equal(dayResult(20).score,20);
 assert.equal(dayResult(18).activities,20);
 assert.equal(dayResult(18).scope,'shift');
});

test('20개 교실 활동의 음악과 종례 마침곡을 모두 연주할 수 있다',async()=>{
 const {plan}=await game;
 const {sceneFor,playBeat}=await import('../games/teacher-classroom-sim-prototype/classroom-music.mjs');
 assert.deepEqual(Object.keys(sceneFor).sort(),plan.map(([,title])=>title).sort());
 const scenes=new Set(Object.values(sceneFor));
 assert.equal(scenes.size,8);
 const notes=[];
 const ctx={
  createGain(){return {gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){}}},
  createOscillator(){return {frequency:{},connect(node){return node},start(t){notes.push([t,this.frequency.value])},stop(){}}}
 };
 for(const scene of [...scenes,'end']){
  notes.length=0;
  for(let i=0;i<16;i++)playBeat(ctx,{},scene,i,i*60/108/2);
  assert.ok(notes.length>0&&notes.every(([t,hz])=>Number.isFinite(t)&&hz>0),scene);
 }
});
test('시험 감독 중 두 번 이상 옆을 보는 학생은 한 명뿐이다',async()=>{
 const {examLook,seconds}=await game;
 const ids=Array.from({length:15},(_,i)=>(i+7)%15);
 const seen=new Set();
 for(let turn=0;turn<=Math.floor(seconds.관찰/.85);turn++){
  const looking=examLook(ids,turn);
  if(turn%2===0){assert.deepEqual(looking,[]);continue}
  assert.equal(looking.length,2);
  assert.equal(looking[0],ids[0]);
  assert.ok(ids.includes(looking[1])&&looking[1]!==ids[0]&&!seen.has(looking[1]));
  seen.add(looking[1]);
 }
});
test('졸음, 연필, 가방은 두 번 확인하고 출석과 알림장은 세 번 확인한다',async()=>{
 const {deskCount}=await game;
 assert.deepEqual([0,4,5,12,13,17,18].map(deskCount),[3,1,2,2,1,2,3]);
});
