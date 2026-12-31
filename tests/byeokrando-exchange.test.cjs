const test=require('node:test');
const assert=require('node:assert/strict');
const {trade,quote}=require('../games/high_byeokrando_voyage/exchange.js');
function setup(){
  const s={mode:'port',money:1200,cargo:{},warehouse:{},renown:0,day:0,place:'a',activeRumors:[]};
  const api={marketPrice:p=>p==='a'?130:350,cargoCount:()=>s.cargo.celadon||0,
    cargoCap:()=>12,roleSkill:()=>0,rankTradeBonus:()=>0,days:()=>5};
  return {s,api};
}
test('매입, 저장 복원, 입항 후 일괄 판매',()=>{
  const {s,api}=setup();
  trade(s,api,'b','celadon',5,'buy');
  assert.equal(s.money,550);
  const restored=JSON.parse(JSON.stringify(s));
  restored.place='b';
  const q=trade(restored,api,'a','celadon',5,'sell');
  assert.equal(q.profit,1100);
  assert.equal(restored.money,2300);
  assert.equal(restored.cargo.celadon,0);
  assert.equal(restored.renown,5);
});
test('자금 및 적재 공간 부족과 재고 초과는 부분 체결 없이 거절',()=>{
  const {s,api}=setup();
  const buy=()=>trade(s,api,'b','celadon',5,'buy');
  buy();
  assert.equal(buy(),null);
  s.money=10000;
  buy();
  assert.equal(buy(),null);
  assert.equal(s.money,9350);
  assert.equal(s.cargo.celadon,10);
  s.mode='sail';
  assert.equal(trade(s,api,'b','celadon',1,'sell'),null);
  s.mode='port';s.cargo.celadon=4;
  assert.equal(trade(s,api,'b','celadon',5,'sell'),null);
});
test('회계 담당과 지위 보너스가 있어도 같은 항구 반품은 원금만',()=>{
  const {s,api}=setup();api.roleSkill=()=>2;api.rankTradeBonus=()=>.04;
  trade(s,api,'b','celadon',5,'buy');
  s.cargo.celadon--;s.warehouse.celadon=1;
  trade(s,api,'b','celadon',1,'sell');
  s.cargo.celadon++;s.warehouse.celadon=0;
  for(let i=0;i<4;i++)trade(s,api,'b','celadon',1,'sell');
  assert.equal(s.money,1200);
  assert.equal(s.renown,0);
});
test('기존 저장분의 미상 원가, 소문 만료 및 의뢰 차감',()=>{
  const {s,api}=setup();
  s.activeRumors=[{port:'b',good:'celadon',until:5}];
  s.cargo.celadon=1;
  assert.equal(quote(s,api,'b','celadon',1).expires,true);
  assert.equal(trade(s,api,'b','celadon',1,'sell').profit,null);
  trade(s,api,'b','celadon',5,'buy');
  s.cargo.celadon-=2;s.place='b';
  assert.equal(trade(s,api,'a','celadon',1,'sell').profit,220);
});
