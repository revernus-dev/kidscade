'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../games/high_air_traffic_control/simulation-core.js');

function active(seed=12, map='practice') {return C.create(map,seed);}
function stepUntilDone(s, limit=7000) {
  for(let i=0;i<limit&&s.phase==='running';i++)C.step(s,1/30);
  return s;
}

test('아홉 관제구역에 유효한 공항과 진입 항로가 있다', () => {
  assert.equal(Object.keys(C.MAPS).length,9);
  assert.equal(C.GATES.length,4);
  for(const name of Object.keys(C.MAPS)) {
    const s=active(37,name);
    assert.equal(s.phase,'running');
    assert.ok(s.airports.length>=1);
    assert.ok(s.planes.length>=1);
    assert.ok(s.map.duration>60);
  }
});
test('터치 목표점은 안전한 지도 영역으로 제한된다', () => {
  const s=active(),p=s.planes[0];
  assert.equal(C.route(s,p.id,-1000,9999),true);
  assert.deepEqual(p.waypoint,{x:34,y:C.HEIGHT-34});
  assert.equal(C.route(s,p.id,Infinity,1),false);
  assert.equal(C.route(s,99999,50,60),false);
  assert.equal(C.direct(s,p.id),true);
  assert.equal(p.waypoint,null);
});
test('고도 명령은 즉시 순간이동하지 않고 점진적으로 적용된다', () => {
  const s=active(),p=s.planes[0];
  p.altitude=2;p.targetAltitude=2;
  assert.equal(C.altitude(s,p.id,1),true);
  C.step(s,1/30);
  assert.ok(p.altitude<2&&p.altitude>1);
  for(let i=0;i<90;i++)C.step(s,1/30);
  assert.ok(p.altitude<1.2);
});
test('공항과 올바른 고도를 통과하면 착륙해 기록된다', () => {
  const s=active(),p=s.planes[0],a=s.airports[0];
  p.isExit=false;p.destId=a.id;p.altitude=1;p.targetAltitude=1;
  C.direct(s,p.id);
  p.x=a.x-5;p.y=a.y-5;
  C.step(s,1/30);
  assert.equal(s.delivered,1);
  assert.ok(s.score>=100);
  assert.ok(a.busyUntil>s.elapsed);
  assert.equal(C.findPlane(s,p.id),null);
});
test('활주로가 사용 중이면 자동 대기 후 재진입한다', () => {
  const s=active(),p=s.planes[0],a=s.airports[0];
  p.isExit=false;p.destId=a.id;p.altitude=1;p.targetAltitude=1;
  C.direct(s,p.id);
  p.x=a.x-4;p.y=a.y-4;a.busyUntil=90;
  C.step(s,1/30);
  assert.equal(p.holding,true);
  assert.equal(s.delivered,0);
  a.busyUntil=0;
  C.step(s,1/30);
  assert.equal(s.delivered,1);
});
test('높은 고도에서는 착륙하지 않으며 낮은 고도 지시가 필요하다', () => {
  const s=active(),p=s.planes[0],a=s.airports[0];
  p.isExit=false;p.destId=a.id;p.altitude=2;p.targetAltitude=2;
  C.direct(s,p.id);
  p.x=a.x-7;p.y=a.y-7;
  C.step(s,1/30);
  assert.equal(s.delivered,0);
  assert.ok(C.findPlane(s,p.id));
  assert.equal(p.holding,true);
});
test('동일 고도의 접근에는 경고, 서로 다른 고도에는 경고가 없다', () => {
  const a=active(23),p=a.planes[0],q={...p,id:9999,callSign:'TEST-99',trail:[],warnedZone:{}};
  p.x=100;p.y=100;p.heading=0;p.safeFrom=0;
  q.x=149;q.y=100;q.heading=0;q.safeFrom=0;
  a.planes.push(q);
  C.step(a,1/30);
  assert.equal(a.warnings,1);
  assert.equal(a.incidents,0);
  const b=active(23),p2=b.planes[0],q2={...p2,id:9999,callSign:'TEST-99',trail:[],warnedZone:{}};
  p2.x=100;p2.y=100;p2.heading=0;p2.safeFrom=0;p2.altitude=1;p2.targetAltitude=1;
  q2.x=149;q2.y=100;q2.heading=0;q2.safeFrom=0;q2.altitude=2;q2.targetAltitude=2;
  b.planes.push(q2);
  C.step(b,1/30);
  assert.equal(b.warnings,0);
});
test('위험한 근접은 자동 관제가 개입하고 심각 상황이 반복되면 근무를 종료한다', () => {
  const s=active(11),p=s.planes[0];
  p.x=100;p.y=100;p.safeFrom=0;p.altitude=1;p.targetAltitude=1;
  s.incidents=2;
  s.planes.push({...p,id:999,callSign:'TEST-999',x:101,y:101,safeFrom:0,trail:[],warnedZone:{}});
  C.step(s,1/30);
  assert.equal(s.incidents,3);
  assert.equal(s.phase,'failed');
  assert.ok(s.messages.some(m=>m.text.includes('자동 관제')));
});
test('근무 완료에 필요한 기본 실적을 점검한다', () => {
  const ok=active(30);
  ok.delivered=ok.map.required;
  for(let id=1;id<=ok.map.requiredCommands;id++)ok.managedIds.push(id);
  ok.controlled=ok.map.requiredCommands;
  ok.elapsed=ok.duration-.01;C.step(ok,.05);
  assert.equal(ok.phase,'completed');
  const passive=active(30);passive.delivered=passive.map.required;passive.elapsed=passive.duration-.01;C.step(passive,.05);
  assert.equal(passive.phase,'failed');
  assert.match(passive.endReason,/직접 안내/);
  const no=active(30);
  no.elapsed=no.duration-.01;C.step(no,.05);
  assert.equal(no.phase,'failed');
});
test('여러 시드에서 무조작 전체 근무를 안정적으로 시뮬레이션한다', () => {
  for(const map of Object.keys(C.MAPS)){
    for(let seed=1;seed<=8;seed++){
      const s=stepUntilDone(active(seed*137,map));
      assert.ok(['completed','failed'].includes(s.phase));
      assert.ok(s.elapsed<=s.duration);
      assert.ok(Number.isFinite(s.score)&&s.score>=0);
      assert.ok(s.warnings>=s.incidents);
      assert.ok(s.planes.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.heading)));
    }
  }
});
test('서로 다른 비행기를 실제로 조종해야 근무 실적으로 인정된다', () => {
  const s=active(8),p=s.planes[0];
  assert.equal(s.controlled,0);
  C.route(s,p.id,p.x+100,p.y+90);
  assert.equal(s.controlled,1);
  C.route(s,p.id,p.x+140,p.y+110);
  assert.equal(s.controlled,1);
  C.altitude(s,p.id,p.targetAltitude===1?2:1);
  assert.equal(s.controlled,1);
  C.spawn(s);const second=s.planes.find(x=>x.id!==p.id);
  assert.ok(second);
  C.hold(s,second.id);
  assert.equal(s.controlled,2);
  assert.equal(s.issuedInstructions,4);
});
test('관제 도중 빈 경유점과 누락된 항공기는 잘못된 지시를 기록하지 않는다', () => {
  const s=active(9),p=s.planes[0];
  const before=s.controlled;
  assert.equal(C.route(s,p.id,p.x,p.y),true);
  assert.equal(s.controlled,before);
  assert.equal(C.route(s,876123,50,50),false);
  assert.equal(C.altitude(s,p.id,3),false);
  assert.equal(s.controlled,before);
});

test('목적지 미연결 상태에서는 공항에 닿아도 착륙하지 않는다',()=>{
  const s=active(),p=s.planes[0],a=s.airports[0];
  p.x=a.x-4;p.y=a.y;
  C.altitude(s,p.id,2);C.altitude(s,p.id,1);
  C.step(s,1/30);
  assert.equal(s.controlled,0);
  assert.equal(s.delivered,0);
  assert.equal(p.holding,true);
  C.direct(s,p.id);C.step(s,1/30);
  assert.equal(s.delivered,1);
});
test('손으로 그린 우회 경로를 따라가고 같은 목적지에 도착한다',()=>{
  const s=active(),p=s.planes[0];
  s.nextSpawn=999;
  assert.equal(C.drawRoute(s,p.id,[null]),false);
  assert.equal(C.drawRoute(s,p.id,[{x:145,y:320},{x:210,y:235},{x:350,y:222},s.airports[0]]),true);
  assert.equal(p.path.length,3);
  let minY=p.y;
  for(let n=0;n<750&&!s.delivered;n++){C.step(s,1/30);minY=Math.min(minY,p.y)}
  assert.ok(minY<250);assert.equal(s.delivered,1);
});
test('접근 예고는 실제 상태를 변경하지 않고 고도 분리 후 사라진다',()=>{
  const s=active();
  for(let n=0;n<710;n++){
    for(const p of s.planes)if(!p.cleared)C.direct(s,p.id);
    C.step(s,1/30);
  }
  const before=JSON.stringify(s);
  assert.ok(C.forecast(s).risks.length);
  assert.equal(JSON.stringify(s),before);
  C.altitude(s,s.planes[1].id,2);
  assert.equal(C.forecast(s).risks.length,0);
  for(let n=0;n<190;n++)C.step(s,1/30);
  assert.equal(s.incidents,0);
});
test('이륙 중 활주로 대기 및 응급기 시간 보너스',()=>{
  const s=active(),p=s.planes[0],a=s.airports[0];
  p.x=a.x-4;p.y=a.y;p.deadline=28;a.departAt=0;
  C.direct(s,p.id);C.step(s,1/30);
  assert.equal(p.holding,true);assert.equal(a.busyUntil,s.elapsed+6);
  a.busyUntil=0;C.step(s,1/30);
  assert.equal(s.priority,1);assert.equal(s.score,240);
});

test('아홉 구역의 모든 활주로에 구역별 안내대로 실제로 착륙한다',()=>{
  for(const [key,m] of Object.entries(C.MAPS)){
    for(const runway of m.airports){
      const s=C.create(key,71),p=s.planes[0],a=s.airports.find(v=>v.id===runway.id);
      s.nextSpawn=999;
      for(const r of s.airports)r.departAt=999;
      const e=C.entry(s,a);
      assert.ok(e.x>0 && e.x<C.WIDTH && e.y>0 && e.y<C.HEIGHT);
      Object.assign(p,{isExit:false,destId:a.id,x:e.x-24*Math.cos(e.angle),
        y:e.y-24*Math.sin(e.angle),heading:e.angle,altitude:1,targetAltitude:1});
      if(m.level>=3)C.route(s,p.id,e.x,e.y);else C.direct(s,p.id);
      for(let n=0;n<360 && !s.delivered;n++)C.step(s,1/30);
      assert.equal(a.arrivals,1,key+' '+a.id);
      assert.equal(s.goArounds,0);
    }
  }
});

test('절벽 공항은 반대쪽 직행을 복행 처리하며 초록 원에서 재진입할 수 있다',()=>{
  const s=C.create('cliff',51),p=s.planes[0],a=s.airports[0];
  Object.assign(p,{isExit:false,destId:a.id,x:a.x,y:a.y-100,heading:Math.PI/2});
  C.direct(s,p.id);C.step(s,1/30);
  assert.equal(s.goArounds,1);assert.equal(p.cleared,false);
  const q=C.entry(s,a);
  C.route(s,p.id,q.x,q.y);
  for(let i=0;i<650&&!s.delivered;i++)C.step(s,1/30);
  assert.equal(s.delivered,1);
});

test('산악 저고도 진입을 차단하고 높이면 통과한다',()=>{
  const s=C.create('mountain',51),p=s.planes[0];
  Object.assign(p,{x:272,y:252,heading:0,altitude:1,targetAltitude:1});
  C.route(s,p.id,460,252);
  for(let n=0;n<45;n++)C.step(s,1/30);
  assert.ok(p.blocked && p.x<274);
  C.altitude(s,p.id,2);
  for(let n=0;n<165;n++)C.step(s,1/30);
  assert.ok(!p.blocked && p.x>368);
});

test('해협은 45초에 진입 방향이 바뀌며 예보는 원본을 바꾸지 않는다',()=>{
  const s=C.create('strait',81),a=s.airports[0];
  const q=C.entry(s,a);
  s.elapsed=44;const before=JSON.stringify(s);
  C.forecast(s);assert.equal(JSON.stringify(s),before);
  s.elapsed=46;assert.ok(C.distance(q,C.entry(s,a))>325);
  assert.equal(C.wind(s).x,7);
});

test('설원은 10초 간격, 허브는 이륙할 때 두 활주로 모두 대기',()=>{
  for(const map of ['snow','hub']){
    const s=C.create(map,12);s.airports[0].departAt=0;
    C.step(s,1/30);
    assert.ok(s.airports.every(a=>a.busyUntil===s.elapsed+(map==='snow'?10:6)));
  }
});

test('별과 임무는 안전 결과 및 실제 공항별 착륙 수를 반영한다',()=>{
  const s=C.create('hub',38);s.phase='completed';
  s.airports[0].arrivals=4;assert.equal(C.report(s).stars,2);
  s.airports[1].arrivals=2;assert.equal(C.report(s).stars,3);
  s.incidents=1;assert.equal(C.report(s).stars,2);
  s.phase='failed';assert.equal(C.report(s).stars,0);
});

test('화산재는 고도를 높여도 막히며 구름이 이동하면 다시 비행한다',()=>{
  const s=C.create('volcano',19),p=s.planes[0];
  Object.assign(p,{x:231,y:290,altitude:2,targetAltitude:2,heading:0});
  C.route(s,p.id,490,290);
  for(let i=0;i<30;i++)C.step(s,1/30);
  assert.ok(p.blocked && p.currentSpeed===0);
  for(let i=0;i<200;i++)C.step(s,1/30);
  assert.ok(!p.blocked && p.x>253);
});

test('측풍을 반영한 점선은 실제 이동과 일치한다',()=>{
  const s=C.create('strait',18),p=s.planes[0];
  Object.assign(p,{x:160,y:250,heading:0});
  C.route(s,p.id,490,250);
  const track=C.forecast(s).tracks.get(p.id);
  for(let i=0;i<27;i++)C.step(s,1/30);
  assert.ok(p.y<250 && C.distance(p,track[3])<3);
});
