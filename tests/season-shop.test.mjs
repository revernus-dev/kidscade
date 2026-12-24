import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {shop,wornItem} from '../worker/season-shop.mjs';
import {handleGameRecordRequest} from '../worker/game-records.mjs';

const url='https://local.test/api/account/game-records/shop';
const now=Date.parse('2026-05-25T12:00:00+09:00');
function req(item,action='buy',season='2026-1',origin='https://local.test'){
  return new Request(url,{method:item?'POST':'GET',headers:{origin,'content-type':'application/json',
    cookie:'kc_session='+'a'.repeat(64),'x-kidscade-login':'a'},
    body:item?JSON.stringify({item,action,season,price:0,student:'b'}):undefined});
}
function setup(t){
  const db=new DatabaseSync(':memory:');
  t.after(()=>db.close());
  for(const m of ['0002_student_accounts','0022_season_bests','0023_season_shop','0023_season_shop'])
    db.exec(readFileSync('migrations/'+m+'.sql','utf8'));
  db.exec("INSERT INTO kidscade_classes VALUES('c','C','class','2026')");
  for(const id of ['a','b'])db.prepare("INSERT INTO student_accounts(id,login_id,class_id,pin_hash,created_at,updated_at) VALUES(?,?,'c','x','2026','2026')").run(id,id);
  db.prepare("INSERT INTO student_sessions VALUES(?,'a','2026','2099-01-01')").run(createHash('sha256').update('a'.repeat(64)).digest('hex'));
  const DB={prepare:sql=>({bind:(...args)=>({
    first:()=>db.prepare(sql).get(...args),all:()=>({results:db.prepare(sql).all(...args)}),
    run:()=>db.prepare(sql).run(...args)
  })})};
  const score=(n,season='2026-1')=>db.prepare("INSERT OR REPLACE INTO season_bests VALUES('a',?,'math_pi_memory','challenge_v1',?)").run(season,n);
  const send=async(item,action,time=now,season)=> (await shop(req(item,action,season),DB,'a',time)).json();
  return {DB,score,send,db};
}
test('replays, different item race and student isolation',async t=>{
  const {DB,score,send}=setup(t);
  score(20);
  await Promise.all([send('cape'),send('cape'),send('orbit')]);
  const state=await send();
  assert.equal(state.earned,300);
  assert.equal(state.items.filter(i=>i.owned).length,1);
  assert.ok([200,300].includes(state.spent));
  assert.equal((await (await shop(req(),DB,'b',now)).json()).spent,0);
  assert.equal((await send('crown')).ok,false);
});
test('30 days crosses season, permanent reward survives, expired item cannot be worn or double billed',async t=>{
  const {send,score}=setup(t);
  score(100);
  await send('cape');await send('orbit');await send('crown');
  assert.equal((await send('cape','wear')).items[0].worn,true);
  const next=now+8*86400000;
  const state=await send(null,null,next);
  assert.equal(state.balance,0);
  assert.equal(state.items[0].theme,1);
  assert.deepEqual(state.items.map(i=>i.owned),[true,false,true]);
  assert.equal((await send('orbit','wear',next,'2026-2')).ok,false);
  const expiry=now+30*86400000;
  assert.equal((await send('cape','wear',expiry,'2026-2')).ok,false);
  score(100,'2026-2');
  assert.equal((await send('cape','buy',expiry,'2026-2')).items[0].worn,false);
  assert.equal((await send('cape','buy',expiry+31*86400000,'2026-2')).ok,false);
  assert.equal((await send('crown','wear',expiry,'2026-2')).items[2].worn,true);
  assert.equal((await send('crown','remove',expiry,'2026-2')).items[2].worn,false);
});
test('disabled by default, session binding, origin, season and catalog enforced',async t=>{
  const {DB,score}=setup(t);
  const env={DB};
  assert.equal((await handleGameRecordRequest(req(),env)).status,404);
  env.KIDSCADE_SEASON_SHOP='1';
  const bad=req();bad.headers.set('x-kidscade-login','b');
  assert.equal((await handleGameRecordRequest(bad,env)).status,409);
  assert.equal((await handleGameRecordRequest(req(),env)).status,200);
  score(100);
  assert.equal((await shop(req('cape','buy','2026-1','https://other.test'),DB,'a',now)).status,403);
  assert.equal((await shop(req('cape','buy','2025-1'),DB,'a',now)).status,400);
  assert.equal((await shop(req('wardrobe_goal'),DB,'a',now)).status,400);
  await shop(req('crown'),DB,'a',now);
  await shop(req('crown','wear'),DB,'a',now);
  assert.equal((await wornItem(DB,'a')).item,'crown');
  assert.ok(!await wornItem(DB,'b'));
  const fast=req();
  fast.headers.set('x-kidscade-outfit','1');
  const snapshot=await (await shop(fast,DB,'a',now)).json();
  assert.equal(snapshot.items[0].id,'crown');
  assert.equal(snapshot.earned,undefined);
});

import vm from 'node:vm';
test('mock profile preview uses the V4 frame without rewriting avatar or wardrobe',async()=>{
  let last;
  const make=()=>({setAttribute(){},getContext(){return {};},style:{},children:[],isConnected:true,
    append(child){this.children.push(child);},replaceChildren(child){this.children=[child];}});
  const host=make();
  const context={document:{createElement:make},Image:class{style={}},
    window:{KidscadeStorage:{getRaw:key=>key==='avatarV4'?'010000000':null},
      KidscadeAvatarV4:{init:async()=>{},decode:code=>code,motionPose:()=>({}),render:(ctx,code,pose)=>{last={code,pose};}}}};
  vm.runInNewContext(readFileSync('app/platform/season-shop.js','utf8').replaceAll('export async','async'),context);
  for(const id of ['cape','crown','orbit']){
    await context.portrait(host,id,2);
    assert.equal(last.code,'010000000');
    assert.equal(last.pose.seasonGear.id,id);
    assert.equal(last.pose.seasonGear.theme,2);
  }
});

test('wardrobe clears decorations at expiry and on account change without polling',async()=>{
  for(const reason of ['expiry','switch']){
    let now=1000,callback,change,requests=0;
    const parent={KidscadeAccount:{account:{loginId:'A',role:'student'}},document:{
      addEventListener:(type,fn)=>{change=fn;}
    }};
    const window={parent,addEventListener(){}};
    vm.runInNewContext(readFileSync('app/features/avatar/season-gear.js','utf8'),{
      window,document:{getElementById:()=>null,dispatchEvent(){}},CustomEvent:class{},
      setTimeout:fn=>{callback=fn;},clearTimeout(){},Date:{now:()=>now},
      fetch:async()=>{requests++;return {ok:true,json:async()=>({ok:true,now,items:[
        {id:'cape',theme:1,worn:true,expires:2000}
      ]})};}
    });
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(window.KidscadeSeasonGear.id,'cape');
    if(reason==='expiry'){now=2000;callback();}
    else{parent.KidscadeAccount.account=null;change();}
    assert.equal(window.KidscadeSeasonGear,null);
    assert.equal(requests,1);
  }
});

test('RPG season shop filters, previews and sends only confirmed orders; recovery reads balance',async()=>{
  const requests=[],changes=[],renders=[];
  let accepts=false,failPost=false,holdPost=false,release,owned=false,worn=false;
  class El{
    constructor(tag){this.tag=tag;this.children=[];this.style={};this.dataset={};this.attrs={};this.connected=true;this._text='';this.disabled=false}
    get isConnected(){return this.connected&&(!this.parent||this.parent.isConnected)}
    get textContent(){return this._text+this.children.map(c=>c.textContent).join(' ')}
    set textContent(t){this.replaceChildren();this._text=String(t)}
    append(...kids){for(const k of kids){k.parent=this;this.children.push(k)}}
    replaceChildren(...kids){for(const k of this.children){k.connected=false}this.children=[];this._text='';this.append(...kids)}
    setAttribute(k,v){this.attrs[k]=v}
    getContext(){return {}}
    click(){if(!this.disabled)this.onclick?.()}
  }
  const host=new El('host'),profile={};
  let withScenes=false;
  const items=()=>[
    ...(withScenes?[{id:'scene-0',tile:0,name:'교실',owned:true,worn:true,price:0},{id:'scene-3',tile:3,name:'벚꽃',available:true,price:100,term:'이번 시즌 종료까지'}]:[]),
    {id:'cape',name:'별빛 망토',price:200,term:'구매 후 30일',theme:2,owned,worn,used:owned,available:!owned,expires:owned?1000+86400000*30:null},
    {id:'crown',name:'챔피언 왕관',price:0,term:'영구',theme:2,owned:false,worn:false,used:false,available:false,expires:null},
    {id:'orbit',name:'시즌 별자리',price:300,term:'이번 시즌 종료까지',theme:2,owned:false,worn:false,used:true,available:false,expires:null}
  ];
  const context={
    document:{createElement:t=>new El(t)},
    window:{KidscadeDialog:{confirm:async()=>accepts},KidscadeStorage:{getRaw:()=> '010000000'},KidscadeAvatarV4:{init:async()=>{},decode:v=>v,motionPose:()=>({}),render:(ctx,code,pose)=>renders.push({code,pose})}},
    fetch:async(url,opt)=>{
      const order=opt.body?JSON.parse(opt.body):null;requests.push({method:opt.method,order});
      if(order&&holdPost)await new Promise(r=>release=r);
      if(order&&failPost)throw Error('lost response');
      if(order?.action==='buy')owned=true;
      if(order?.action==='wear')worn=true;
      if(order?.action==='remove')worn=false;
      return {ok:true,json:async()=>({ok:true,title:'겨울 시즌',season:'2026-3',now:1000,balance:owned?300:500,spent:owned?200:0,earned:500,items:items()})};
    }
  };
  vm.runInNewContext(readFileSync('app/platform/season-shop.js','utf8').replaceAll('export async','async'),context);
  const flush=async()=>{for(let n=0;n<30;n++)await Promise.resolve()};
  const all=(el,fn)=>[...(fn(el)?[el]:[]),...el.children.flatMap(c=>all(c,fn))];
  const find=(tag,text)=>all(host,e=>e.tag===tag&&e.textContent===text)[0];
  const cards=()=>all(host,e=>e.className==='ss-card');
  await context.openShop(host,{},profile,data=>changes.push(data));await flush();
  assert.equal(requests.length,1);assert.equal(requests[0].method,'GET');assert.equal(cards().length,3);
  assert.ok(host.textContent.includes('500 SP')&&host.textContent.includes('기간 만료'));
  find('button','내 장식').click();assert.equal(cards().length,0);
  find('button','획득 가능').click();assert.equal(cards().length,1);
  cards()[0].click();await flush();
  assert.equal(renders.at(-1).pose.seasonGear.id,'cape');assert.equal(requests.length,1);
  find('button','200 SP 구매').click();await flush();assert.equal(requests.length,1);
  accepts=true;holdPost=true;const buy=find('button','200 SP 구매');buy.click();buy.click();await flush();
  assert.equal(requests.length,2);assert.equal(requests[1].order.action,'buy');
  holdPost=false;release();await flush();assert.equal(profile.outfit,null);assert.equal(cards().length,3);
  find('button','내 장식').click();assert.equal(cards().length,1);assert.ok(host.textContent.includes('30일 남음'));
  find('button','착용').click();await flush();assert.equal(profile.outfit.item,'cape');assert.equal(cards()[0].dataset.worn,'true');
  failPost=true;find('button','벗기').click();await flush();assert.ok(find('button','상점 다시 확인'));assert.equal(requests.at(-1).method,'POST');
  failPost=false;find('button','상점 다시 확인').click();await flush();assert.equal(requests.at(-1).method,'GET');assert.equal(profile.outfit.item,'cape');
  find('button','벗기').click();await flush();assert.equal(profile.outfit,null);assert.equal(renders.at(-1).pose.seasonGear,undefined);
  assert.equal(changes.length,5);
  withScenes=true;
  await context.openShop(host,{},profile);await flush();
  const before=requests.length;
  find('button','배경').click();assert.equal(cards().length,2);
  cards()[1].click();assert.ok(find('button','100 SP 구매'));
  find('button','장식').click();assert.equal(find('button','100 SP 구매'),undefined);
  cards()[0].click();await flush();
  const stage=()=>all(host,e=>e.className==='ss-stage')[0].children[0];
  assert.match(stage().style.background,/99\.36/);
  assert.equal(renders.at(-1).pose.seasonGear.id,'cape');
  find('button','현재 착용 보기').click();await flush();
  assert.doesNotMatch(stage().style.background,/99\.36/);
  assert.equal(renders.at(-1).pose.seasonGear,undefined);
  find('button','보유함').click();assert.equal(cards().length,2);
  assert.equal(requests.length,before);
});


test('rank profile mirrors authoritative tier thresholds and counted fields',async()=>{
  const src=readFileSync('app/platform/skill-profile.js','utf8');
  const helpers=src.slice(src.indexOf('const RANKS='),src.indexOf('const css='));
  const {rankView,RANKS}=new Function(helpers+';return {rankView,RANKS};')();
  const {overallSkills}=await import('../worker/skill-ranks.mjs');
  const ids=['high_classroom_war_3d','math_pi_memory','swipe_spelling','high_bridge_builder','high_seed_volleyball','high_seed_fc_manager'];
  for(const values of [[],[1000],[2500,10,14,25,200,300],[20000,100,20,120,500,700]]){
    const profile=overallSkills(values.map((best,i)=>({game_id:ids[i],best})));
    const model=rankView(profile);
    assert.equal(model.score,profile.score);
    assert.equal(model.count,profile.areas);
    assert.equal(model.areas.filter(a=>a.points!==null).length,profile.areas);
    for(const area of model.areas)assert.equal(area.points,profile.records.find(r=>r.area===area.name&&r.counted)?.points??null);
    if(profile.score===null)assert.equal(model.progress,profile.areas*20);
    else{
      assert.equal(model.rank[0],profile.tier);
      assert.equal(model.remaining,model.next?model.next[1]-profile.score:null);
    }
  }
  for(const [i,rank] of RANKS.entries()){
    const model=rankView({tier:rank[0],score:rank[1],areas:5,records:[]});
    assert.equal(model.progress,i===RANKS.length-1?100:0);
    assert.equal(model.next?.[0],RANKS[i+1]?.[0]);
  }
});


test('rank profile keeps actual data, previous hall and teacher controls separate',async()=>{
  const source=readFileSync('app/platform/skill-profile.js','utf8').replace(/^export /gm,'');
  const vm=await import('node:vm');
  const {overallSkills}=await import('../worker/skill-ranks.mjs');
  const rows=[{game_id:'high_classroom_war_3d',best:2500},{game_id:'math_pi_memory',best:10},{game_id:'swipe_spelling',best:14},{game_id:'high_bridge_builder',best:25},{game_id:'high_seed_volleyball',best:200},{game_id:'high_seed_fc_manager',best:300}];
  const profile=overallSkills(rows);
  function element(tag){
    return {tag,children:[],parent:null,style:{},dataset:{},attributes:{},textContent:'',open:false,
      get isConnected(){return tag==='body'||!!this.parent?.isConnected},
      append(...nodes){for(const n of nodes){n.remove();n.parent=this;this.children.push(n)}},
      replaceChildren(...nodes){for(const n of this.children)n.parent=null;this.children=[];this.textContent='';this.append(...nodes)},
      remove(){if(this.parent){this.parent.children=this.parent.children.filter(n=>n!==this);this.parent=null}},
      replaceWith(n){const p=this.parent;if(p){const i=p.children.indexOf(this);p.children[i]=n;n.parent=p;this.parent=null}},
      setAttribute(k,v){this.attributes[k]=v},showModal(){this.open=true},close(){this.open=false;this.onclose?.()}
    };
  }
  const all=n=>[n,...n.children.flatMap(all)];
  const body=element('body'),events=new Map();
  const doc={body,createElement:element,createElementNS:(_,tag)=>element(tag),querySelector:()=>body.children.find(n=>n.dataset.skillPanel),addEventListener:(k,v)=>events.set(k,v),removeEventListener:k=>events.delete(k)};
  const calls=[];let pendingHall;
  const current={...profile,id:'2026-4',title:'겨울 왕국',earned:1200,start:Date.parse('2026-12-01T00:00:00+09:00'),end:Date.parse('2027-03-01T00:00:00+09:00')};
  const previous={...overallSkills([]),id:'2026-3',title:'가을 챔피언',earned:0,start:Date.parse('2026-09-01T00:00:00+09:00'),end:current.start};
  const result=data=>({ok:true,json:async()=>data});
  const ctx={document:doc,fetch:async(url,opt)=>{calls.push({url,opt});if(url.endsWith('/hall'))return new Promise(resolve=>pendingHall=resolve);return result(url.endsWith('/competition')?{ok:true,enabled:opt.method==='GET'}:{ok:true,...profile,seasons:[current,previous],shop:false})}};
  vm.runInNewContext(source+';this.openSkills=openSkills;',ctx);
  await ctx.openSkills({role:'student',loginId:'fixture'});
  const text=()=>all(body).filter(n=>n.tag!=='style').map(n=>n.textContent).join(' ');
  const find=t=>all(body).find(n=>n.tag==='button'&&n.textContent===t);
  assert.match(text(),/골드/);assert.match(text(),/1,200 SP/);assert.match(text(),/현재 잔액과 달라요/);assert.equal(find('SP 상점'),undefined);
  assert.equal(all(body).filter(n=>n.className==='sk-area').length,5);
  find('지난 시즌').onclick();assert.match(text(),/배치 전/);
  const hall=find('지난 시즌 순위 보기').onclick();
  find('역대 기록').onclick();pendingHall(result({season:previous.id,top:[{nickname:'fixture name',score:999}]}));await hall;
  assert.ok(!text().includes('fixture name'));
  events.get('kidscade:account-changed')();assert.equal(body.children.length,0);
  await ctx.openSkills({role:'teacher',loginId:'teacher'});
  assert.match(text(),/공개 경쟁 켜짐/);assert.equal(find('지난 시즌'),undefined);
  find('학급 순위 끄기').onclick();await new Promise(resolve=>setImmediate(resolve));
  assert.equal(calls.at(-1).opt.method,'POST');
  assert.equal(calls.at(-1).opt.body,JSON.stringify({enabled:false}));
  assert.match(text(),/공개 경쟁 꺼짐/);
  find('×').onclick();assert.equal(body.children.length,0);
});

test('attendance is unique by student and KST day and resets each season',async t=>{
  const {db,DB,send}=setup(t);
  db.exec(readFileSync('migrations/0026_season_attendance.sql','utf8'));
  const claim=async(time,id='a')=>(await shop(req('cape','attendance'),DB,id,time)).json();
  const midnight=Date.parse('2026-05-26T00:00:00+09:00');
  const grants=await Promise.all([claim(midnight-1),claim(midnight-1)]);
  assert.equal(grants[0].delta+grants[1].delta,5);
  assert.equal((await claim(midnight,'b')).delta,5);
  assert.equal((await claim(midnight)).delta,5);
  assert.equal((await send()).balance,10);
  const june=Date.parse('2026-06-01T00:00:00+09:00');
  assert.equal((await send(null,null,june)).balance,0);
  assert.equal((await claim(june)).delta,5);
  assert.equal((await send(null,null,june)).balance,5);
});

test('attendance uses the authenticated account and rejects cross-origin posts',async t=>{
  const {db,DB}=setup(t);
  db.exec(readFileSync('migrations/0026_season_attendance.sql','utf8'));
  const env={DB,KIDSCADE_SEASON_SHOP:'1'};
  const bad=req('cape','attendance','2026-1','https://other.test');
  assert.equal((await handleGameRecordRequest(bad,env)).status,403);
  const response=await handleGameRecordRequest(req('cape','attendance'),env);
  assert.equal((await response.json()).delta,5);
  assert.equal(db.prepare('SELECT student_id FROM season_attendance').get().student_id,'a');
});

test('background slot survives outfit changes and checks SP, season and saved goals',async t=>{
  const {DB,db,score,send}=setup(t);
  db.exec(readFileSync('migrations/0028_season_background.sql','utf8'));
  const scene=(data,n)=>data.items.find(i=>i.tile===n);
  const initial=await send();
  assert.equal(initial.items.length,21);
  assert.equal(scene(initial,0).worn,true);
  assert.equal(scene(await send('scene-1','wear'),1).worn,true);
  assert.equal((await send('scene-2','wear')).ok,false);
  assert.equal((await send('scene-2')).ok,false);
  assert.equal((await send('scene-15','wear')).ok,false);
  assert.equal((await send('scene-15')).ok,false);
  score(100);
  await send('cape');
  await send('scene-2');
  assert.equal((await send('scene-2')).spent,300);
  await send('scene-2','wear');
  const both=await send('cape','wear');
  assert.equal(both.items[0].worn,true);
  assert.equal(scene(both,2).worn,true);
  const fast=req();fast.headers.set('x-kidscade-outfit','1');
  assert.equal((await (await shop(fast,DB,'b',now)).json()).items[0].tile,0);
  const next=await send(undefined,undefined,scene(both,2).expires);
  assert.equal(scene(next,0).worn,true);
  assert.equal(scene(next,2).owned,false);
  db.prepare("UPDATE student_accounts SET state_json=? WHERE id='a'").run(JSON.stringify({wardrobeGoals:['high_bridge_builder.distinct_crossings_20']}));
  assert.equal(scene(await send('scene-15','wear'),15).worn,true);
});

test('attendance milestones use distinct days, preserve historical points and reset',async t=>{
  const {db,DB}=setup(t);
  db.exec(readFileSync('migrations/0026_season_attendance.sql','utf8'));
  db.exec("INSERT INTO season_attendance VALUES('a','2026-4','2026-12-01',3)");
  const start=Date.parse('2026-12-01T00:00:00+09:00');
  const claim=async time=>(await shop(req('cape','attendance'),DB,'a',time)).json();
  for(let day=2;day<=31;day++){
    const time=start+2*(day-1)*86400000;
    assert.equal((await claim(time)).delta,5+({5:15,10:25,20:50,30:100}[day]||0));
    assert.equal((await claim(time)).delta,0);
  }
  assert.equal((await (await shop(req(),DB,'a',start+61*86400000)).json()).earned,343);
  assert.equal((await claim(Date.parse('2027-03-01T00:00:00+09:00'))).delta,5);
});

test('bronze starts at a positive best, silver includes it, prior seasons are unchanged',async t=>{
  const {score,send}=setup(t);
  const winter=Date.parse('2026-12-19T01:00:00Z');
  score(1);assert.equal((await send()).earned,0);
  for(const [n,sp] of [[0,0],[1,20],[4,20],[5,100],[100,1080]]){
    score(n,'2026-4');
    assert.equal((await send(null,null,winter)).earned,sp);
  }
});

test('challenge rewards have a per-game cap and cannot count tie-break time as a correct answer',async t=>{
  const {db,send}=setup(t);
  db.exec(readFileSync('migrations/0028_season_background.sql','utf8'));
  const time=Date.parse('2026-12-19T01:00:00Z');
  const order=(item,action)=>send(item,action,time,'2026-4');
  const put=(game,value)=>db.prepare("INSERT OR REPLACE INTO season_bests VALUES('a','2026-4',?,'season_run_v1',?)").run(game,value);
  put('world_flag_master',35999);
  assert.equal((await order()).earned,0);
  for(const [n,total] of [[1,20],[8,35],[20,50],[50,50]]){
    put('trash_runner',n);
    assert.equal((await order()).earned,total);
  }
  assert.equal((await order('scene-16','buy')).balance,0);
  assert.equal((await order('scene-16','buy')).spent,50);
  assert.equal((await order('scene-16','wear')).items.find(i=>i.worn&&i.tile!=null).tile,16);
  assert.equal((await order('scene-17','buy')).ok,false);
  put('korean_vocab',16*36001);
  put('tod_heaven_stairs',30);
  put('snake_math',8);
  assert.equal((await order('scene-17','buy')).balance,0);
  assert.equal((await order('scene-17','wear')).items.find(i=>i.worn&&i.tile!=null).tile,17);
  const next=await send(null,null,Date.parse('2027-03-01T00:00:00+09:00'));
  assert.equal(next.balance,0);
  assert.equal(next.items.find(i=>i.worn&&i.tile!=null).tile,0);
});
