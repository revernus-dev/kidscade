'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const E=require(path.join(root,'games','high_fraction_smith','fraction-engine.js'));
const P=require(path.join(root,'games','high_fraction_smith','puzzle-generator.js'));
const O=require(path.join(root,'games','high_fraction_smith','order-generator.js'));
const F=require(path.join(root,'games','high_fraction_smith','forge-minigame.js'));
const S=require(path.join(root,'games','high_fraction_smith','progress-store.js'));

test('Fraction Smith keeps decimal arithmetic exact',()=>{
  assert.deepEqual(E.parse('0.75'),{n:3,d:4});
  assert.deepEqual(E.add('1/2','1/4'),{n:3,d:4});
  assert.equal(E.eq('3/4','0.75'),true);
  assert.deepEqual(E.div('1','4'),{n:1,d:4});
  assert.equal(E.toDecimal('1/8'),'0.125');
});

test('Fraction Smith generated orders are solvable and have a shortest-strike record',()=>{
  for(const mode of ['practice','rush','master']){
    for(let i=0;i<12;i++){
      const q=P.create(mode);
      assert.ok(q.materials.length>=4);
      assert.ok(q.bestStrikes>=1&&q.bestStrikes<=4);
      assert.equal(P.shortestStrikes(q.materials.map(x=>x.value),q.target,4),q.bestStrikes);
    }
  }
});

test('Master orders really require three operations even with extra materials',()=>{
  for(let i=0;i<100;i++){
    const q=P.create('master');
    assert.equal(q.bestStrikes,3);
    assert.equal(q.recipe.length,3);
    assert.equal(P.shortRouteExists(q.materials.map(m=>m.value),q.target),false);
  }
  const worst=P.create('master',()=>0);
  assert.equal(worst.bestStrikes,3);
  assert.equal(P.shortRouteExists(worst.materials.map(m=>m.value),worst.target),false);
  assert.ok(E.nice(worst.target,{maxAbs:8,maxDen:40}));
  assert.equal(worst.materials.length,7);
});

test('Commission descriptions tie the math goal to an item and a customer',()=>{
  for(let i=0;i<4;i++){
    const order=O.create(i);
    assert.ok(order.customer.name);
    assert.ok(order.item.material);
    assert.ok(order.item.request);
    assert.ok(order.item.icon);
  }
  assert.equal(O.create(0).item.id,'sword');
  assert.equal(O.create(1).item.id,'axe');
  assert.equal(O.create(2).item.id,'shield');
});

test('New commissions and customers unlock at their intended milestones',()=>{
  assert.equal(O.ITEMS.length,40);
  assert.equal(O.CUSTOMERS.length,14);
  assert.equal(O.unlockedItems(0).length,3);
  assert.equal(O.unlockedItems(2).length,5);
  assert.equal(O.unlockedItems(4).length,7);
  assert.equal(O.unlockedItems(12).length,15);
  assert.equal(O.unlockedItems(40).length,40);
  assert.equal(O.create(2,'practice',2).item.id,'spear');
  assert.equal(O.create(4,'practice',4).item.id,'helmet');
  assert.equal(O.create(12,'practice',12).item.id,'crown');
  assert.equal(O.create(0,'master',3).item.id,'shield');
  assert.equal(O.create(1,'master',3).item.id,'spear');
  assert.ok(O.ITEMS.every(item=>O.CUSTOMERS[item.customer]?.name));
  assert.ok(O.ITEMS.every(item=>['blade','tool','guard','royal','precision'].includes(item.family)&&item.reaction));
});

test('Crafting needs four bellows pumps, three hammer strikes and a quench',()=>{
  const session=F.create();
  for(let i=0;i<4;i++)F.act(session);
  assert.equal(session.stage,'hammer');
  for(let i=0;i<3;i++)F.act(session,.75);
  assert.equal(session.stage,'quench');
  F.act(session);
  assert.equal(session.done,true);
  assert.equal(session.quality,100);
  F.act(session);
  assert.equal(session.quality,100);
  const novice=F.create();
  for(let i=0;i<4;i++)F.act(novice);
  for(let i=0;i<3;i++)F.act(novice,0);
  F.act(novice);
  assert.ok(novice.quality<100&&novice.quality>=60);
});

test('Furnace upgrades reduce the pumps, while hammer upgrades widen the accuracy window',()=>{
  const levelOne=F.create({furnaceLevel:1,hammerLevel:1});
  for(let i=0;i<2;i++)F.act(levelOne);
  assert.equal(levelOne.stage,'heat');
  F.act(levelOne);
  assert.equal(levelOne.stage,'hammer');
  const basic=F.create(),improved=F.create({hammerLevel:2,furnaceLevel:2});
  assert.equal(improved.requiredPumps,2);
  for(let i=0;i<4;i++)F.act(basic);
  for(let i=0;i<2;i++)F.act(improved);
  for(let i=0;i<3;i++){F.act(basic,.5);F.act(improved,.5)}
  F.act(basic);F.act(improved);
  assert.ok(improved.quality>basic.quality);
  assert.equal(F.create({furnaceLevel:99,hammerLevel:99}).requiredPumps,2);
  assert.equal(F.create({furnaceLevel:-1,hammerLevel:-1}).requiredPumps,4);
});

test('Hammer judges each hit and finished work earns clear quality ranks',()=>{
  assert.equal(F.hitFeedback(.75,.30).grade,'perfect');
  assert.equal(F.hitFeedback(.85,.30).grade,'good');
  assert.equal(F.hitFeedback(.1,.30).grade,'miss');
  assert.equal(F.hitFeedback(.92,.30).grade,'miss');
  assert.equal(F.hitFeedback(.92,.46).grade,'good');
  assert.equal(F.qualityRank(100).id,'masterpiece');
  assert.equal(F.qualityRank(85).goldBonus,10);
  assert.equal(F.qualityRank(60).goldBonus,0);
  const work=F.create();for(let i=0;i<4;i++)F.act(work);
  F.act(work,.75);F.act(work,.85);F.act(work,.1);
  assert.deepEqual(work.hitGrades,['perfect','good','miss']);
  F.act(work);
  assert.equal(work.done,true);
  assert.ok(work.quality<100&&work.quality>60);
});

test('Progress persistence is resilient when storage is unavailable',()=>{
  const initial=S.load();
  assert.equal(initial.gold,0);
  const after=S.reward(initial,'sword',65);
  assert.equal(after.gold,65);
  assert.equal(after.crafted,1);
  assert.equal(after.collection.sword,1);
});

test('Progress migrates existing saves and purchases cannot overspend or exceed max level',()=>{
  const prior=globalThis.localStorage;
  const saved=new Map();
  globalThis.localStorage={getItem:key=>saved.get(key)||null,setItem:(key,value)=>saved.set(key,value)};
  try{
    saved.set(S.KEY,JSON.stringify({gold:500,crafted:5,collection:{sword:2,axe:1}}));
    const migrated=S.load();
    assert.equal(migrated.upgrades.furnace,0);
    assert.equal(migrated.collection.sword,2);
    assert.equal(migrated.collection.helmet,0);
    const first=S.purchase(migrated,'furnace');
    assert.equal(first.ok,true);assert.equal(first.cost,80);
    assert.equal(first.progress.gold,420);
    assert.equal(S.load().upgrades.furnace,1);
    const second=S.purchase(first.progress,'furnace');
    assert.equal(second.ok,true);
    assert.equal(second.progress.gold,240);
    const max=S.purchase(second.progress,'furnace');
    assert.equal(max.ok,false);assert.equal(max.reason,'max');
    assert.equal(max.progress.gold,240);
    const costly=S.purchase(second.progress,'counter');
    assert.equal(costly.ok,true);
    const insufficient=S.purchase(costly.progress,'counter');
    assert.equal(insufficient.ok,false);assert.equal(insufficient.reason,'gold');
    assert.equal(S.upgradeCost(costly.progress,'counter'),250);
    assert.equal(S.purchase(costly.progress,'nonexistent').ok,false);
  }finally{if(prior===undefined)delete globalThis.localStorage;else globalThis.localStorage=prior}
});

test('Fraction Smith uses Kidscade avatar, audio and particle assets',()=>{
  const dir=path.join(root,'games','high_fraction_smith');
  const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');
  const js=fs.readFileSync(path.join(dir,'game.js'),'utf8');
  const avatar=fs.readFileSync(path.join(dir,'fraction-smith-avatar.js'),'utf8');
  assert.doesNotThrow(()=>new Function(js));
  assert.doesNotThrow(()=>new Function(avatar));
  assert.match(html,/fraction-smith-avatar\.js/);
  assert.match(avatar,/kidscade-avatar-studio-preview/);
  assert.match(avatar,/renderPreviewFrame/);
  assert.match(js,/impact-heavy-01\.mp3/);
  assert.match(js,/kenney-particle-pack\/spark-0/);
  assert.match(html,/id="craftModal"/);
  assert.match(html,/id="shopModal"/);
  assert.match(html,/id="craftGrade"/);
  assert.match(html,/id="hammerHits"/);
  assert.match(html,/id="chainFill"/);
  assert.match(html,/id="restartBtn"/);
  assert.match(js,/function restartOrder/);
  assert.match(js,/function beginCraft/);
  assert.match(html,/forge-minigame\.js/);
});

test('Fraction Smith is registered in the game catalog',()=>{
  const catalog=JSON.parse(fs.readFileSync(path.join(root,'data','games.json'),'utf8'));
  const game=catalog.games.find(x=>x.id==='high_fraction_smith');
  assert.ok(game);
  assert.equal(game.subject,'math');
  assert.equal(game.genre,'puzzle');
  assert.ok(game.input.includes('touch'));
});

test('Fraction Smith forge scene has immersive workshop layers and strike lighting',()=>{
  const dir=path.join(root,'games','high_fraction_smith');
  const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');
  const css=fs.readFileSync(path.join(dir,'style.css'),'utf8');
  const js=fs.readFileSync(path.join(dir,'game.js'),'utf8');
  assert.match(html,/class="furnace"/);
  assert.match(html,/class="anvil-stump"/);
  assert.match(html,/class="wall-rack"/);
  assert.match(css,/\.forge-wall/);
  assert.match(css,/body\[data-heat="5"\] \.furnace-mouth/);
  for(const family of ['blade','guard','tool','royal'])assert.match(css,new RegExp('data-family="'+family+'"'));
  assert.match(js,/classList\.add\('forge-hit'\)/);
});


test('Workshop v3 keeps tools and material drawer in the working surface',()=>{
  const dir=path.join(root,'games','high_fraction_smith');
  const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');
  const css=fs.readFileSync(path.join(dir,'workshop-v3.css'),'utf8');
  const js=fs.readFileSync(path.join(dir,'game.js'),'utf8');
  const start=html.indexOf('class="bench-controls"');
  const end=html.indexOf('id="craftModal"',start);
  assert.ok(start>0&&end>start);
  assert.match(html.slice(start,end),/class="tool-rack"/);
  assert.match(html.slice(start,end),/id="materialTray"/);
  assert.match(html,/workshop-v3\.css/);
  assert.match(css,/data-phase="craft"\] \.bench-controls/);
  assert.match(css,/workshop-interior\.svg/);
  assert.ok(fs.existsSync(path.join(dir,'workshop-interior.svg')));
  assert.match(js,/render\(\);showResult\(p,op\);el\.equation\.textContent/);
  assert.match(js,/목표 달성!/);
  assert.doesNotThrow(()=>new Function(js));
});

test('Workshop artwork uses distinct gradient IDs for each rendered product',()=>{
  const V=require(path.join(root,'games','high_fraction_smith','workshop-art.js'));
  const first=V.model('sword',2),second=V.model('shield',2);
  const id=first.match(/<linearGradient id="([^"]+)"/)[1];
  assert.ok(first.includes('url(#'+id+')'));
  assert.ok(!second.includes('id="'+id+'"'));
  for(const item of O.ITEMS)assert.match(V.model(item.id,2),/class="item-art"/);
});


test('Workshop families differ in forge timing while rush remains unchanged',()=>{
  const families=['blade','tool','guard','royal','precision'];
  const profiles=families.map(family=>F.profileFor(family));
  assert.equal(new Set(profiles.map(p=>p.period)).size,5);
  for(const family of families){
    for(const part of [0,1]){
      const p=F.profileFor(family,part,'practice');
      const session=F.create({basePumps:p.pumps,hammerCount:p.hits,center:p.center,period:p.period,window:p.window});
      for(let i=0;i<session.requiredPumps;i++)F.act(session);
      assert.equal(session.stage,'hammer');
      for(let i=0;i<session.requiredHits;i++)F.act(session,session.timingCenter);
      F.act(session);
      assert.equal(session.quality,100);
      assert.equal(session.done,true);
    }
    const rush=F.profileFor(family,0,'rush');
    assert.deepEqual([rush.pumps,rush.hits,rush.period,rush.center,rush.window],[3,2,1500,.75,.30]);
  }
});

test('Commission choice respects unlocks and does not change ranked rush',()=>{
  for(let count=0;count<=16;count++){
    const available=O.unlockedItems(count).map(x=>x.id);
    const choices=O.choices(count,count,'sword');
    assert.equal(new Set(choices.map(x=>x.id)).size,choices.length);
    assert.ok(choices.length<=3);
    for(const item of choices){
      assert.ok(available.includes(item.id));
      assert.equal(O.create(count,'practice',count,item.id).item.id,item.id);
    }
    assert.equal(O.create(count,'rush',count,'crown').item.id,O.create(count,'rush',count).item.id);
    assert.equal(O.create(count,'master',count,'crown').item.id,O.create(count,'master',count).item.id);
  }
  assert.notEqual(O.create(0,'practice',0,'crown').item.id,'crown');
});

test('Personal quality records migrate and retain a personal best',()=>{
  const prior=globalThis.localStorage;
  const memory=new Map();
  globalThis.localStorage={getItem:k=>memory.get(k)||null,setItem:(k,v)=>memory.set(k,v)};
  try{
    memory.set(S.KEY,JSON.stringify({gold:25,crafted:2,collection:{sword:2}}));
    const original=S.load();
    assert.equal(original.bestQuality.sword,0);
    const first=S.reward(original,'sword',10,96);
    const second=S.reward(first,'sword',10,80);
    assert.equal(second.bestQuality.sword,96);
    assert.equal(S.load().bestQuality.sword,96);
    assert.equal(second.collection.sword,4);
    assert.equal(second.gold,45);
  }finally{if(prior===undefined)delete globalThis.localStorage;else globalThis.localStorage=prior}
});


test('Metal transformation uses a shared scale and preserves exact cut lengths',()=>{
  const M=require(path.join(root,'games','high_fraction_smith','metal-workbench.js'));
  const sum=row=>row.segments.reduce((a,b)=>a+b.width,0);
  for(const value of ['3/4','7/3','8','1/5']){
    for(const parts of [2,3,4]){
      const cut=M.cut(E.parse(value),parts);
      if(!cut.ok)continue;
      const diagram=M.comparison('cut',cut.original,cut.left,cut.right);
      assert.equal(E.eq(E.add(cut.left,cut.right),cut.original),true);
      assert.ok(Math.abs(sum(diagram.rows[0])-sum(diagram.rows[1]))<1e-9);
    }
  }
  for(const [op,a,b] of [['+','1/2','1/4'],['-','3/4','1/4'],['×','3/4','2'],['÷','3/4','1/2'],['-','1','1']]){
    const result=E.apply(op,a,b);
    const diagram=M.comparison(op,a,b,result);
    assert.ok(Math.abs(sum(diagram.rows[1])-result.n/result.d/diagram.scale*100)<1e-9);
    assert.ok(diagram.rows.every(row=>sum(row)<=100+1e-9));
    assert.match(M.comparisonMarkup(op,a,b,result),/measure-track/);
  }
});

test('Workshop tier derives only from existing facility upgrades',()=>{
  for(let f=0;f<=2;f++)for(let h=0;h<=2;h++)for(let c=0;c<=2;c++){
    const upgrades={furnace:f,hammer:h,counter:c},data={upgrades,gold:123,crafted:8};
    const tier=S.workshopTier(data);
    assert.equal(tier.level,1+Math.floor((f+h+c)/2));
    assert.equal(tier.next,tier.level===4?null:tier.level*2);
    assert.deepEqual(data,{upgrades,gold:123,crafted:8});
  }
  assert.equal(S.workshopTier(null).level,1);
  assert.equal(S.workshopTier({upgrades:{furnace:99,hammer:-1,counter:2}}).level,3);
});


test('Expanded collection has 40 distinct products, models and two named components',()=>{
  const X=require(path.join(root,'games','high_fraction_smith','product-expansion.js'));
  const V=require(path.join(root,'games','high_fraction_smith','workshop-art.js'));
  assert.equal(new Set(O.ITEMS.map(item=>item.id)).size,40);
  assert.equal(new Set(X.products.map(item=>item.shape)).size,32);
  const categories={};
  for(const item of O.ITEMS){
    categories[item.category]=(categories[item.category]||0)+1;
    assert.equal(V.parts(item.id).length,2);
    assert.ok(V.parts(item.id).every(part=>part.name&&part.instruction));
    assert.match(V.model(item.id,1),/data-built="1"/);
    assert.match(V.model(item.id,2),/data-built="2"/);
  }
  assert.deepEqual(categories,{weapon:8,farm:6,armor:8,daily:8,royal:4,jewelry:6});
  const seen=new Set();
  for(let order=0;order<50;order++){
    for(const item of O.choices(order,40,'sword')){
      seen.add(item.id);
      assert.equal(O.create(order,'practice',40,item.id).item.id,item.id);
    }
  }
  assert.equal(seen.size,40);
});

test('Expanded products do not change rush and master commission selection',()=>{
  const legacy=O.ITEMS.slice(0,8);
  for(let crafted=0;crafted<=45;crafted++)for(let order=0;order<16;order++){
    for(const mode of ['rush','master']){
      const available=legacy.filter(item=>item.unlockAt<=crafted);
      const expected=available.find(item=>item.unlockAt>0&&item.unlockAt===crafted)||
        available[(order+(mode==='master'?2:0))%available.length];
      assert.equal(O.create(order,mode,crafted).item.id,expected.id);
    }
  }
});

test('New commission quality records persist with legacy data',()=>{
  const prior=globalThis.localStorage,memory=new Map();
  globalThis.localStorage={getItem:k=>memory.get(k)||null,setItem:(k,v)=>memory.set(k,v)};
  try{
    memory.set(S.KEY,JSON.stringify({gold:123,crafted:4,collection:{sword:4},bestQuality:{sword:93},upgrades:{hammer:1}}));
    let data=S.load();
    for(const item of O.ITEMS.slice(8))data=S.reward(data,item.id,1,88);
    const saved=S.load();
    assert.equal(saved.gold,155);
    assert.equal(saved.crafted,36);
    assert.equal(saved.collection.sword,4);
    assert.equal(saved.bestQuality.sword,93);
    assert.equal(saved.upgrades.hammer,1);
    for(const item of O.ITEMS.slice(8)){
      assert.equal(saved.collection[item.id],1);
      assert.equal(saved.bestQuality[item.id],88);
    }
  }finally{if(prior===undefined)delete globalThis.localStorage;else globalThis.localStorage=prior}
});

test('Browser-style script bootstrap initializes every tool and starts each game mode',()=>{
  const vm=require('node:vm');
  const dir=path.join(root,'games','high_fraction_smith');
  const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');
  const scripts=[...html.matchAll(/<script src="([^"]+)"/g)].map(m=>m[1]).filter(s=>!s.startsWith('../')).map(s=>s.split('?')[0]);
  for(const mode of ['practice','rush','master']){
    const nodes=new Map(),groups={};
    class Element {
      constructor(tag='div'){
        this.tagName=tag.toUpperCase();this.dataset={};this.style={setProperty(){}};
        this.listeners={};this.children=[];this.value='';this.textContent='';this._html='';
        this.classList={add(){},remove(){},toggle(){},contains(){return false}};
      }
      set innerHTML(v){this._html=v;this.children=[]}
      get innerHTML(){return this._html}
      addEventListener(n,fn){(this.listeners[n]??=[]).push(fn)}
      appendChild(n){this.children.push(n);return n}
      append(...n){n.forEach(x=>this.appendChild(x))}
      replaceChildren(...n){this.children=n}
      querySelector(s){if(s==='.tool-art')return this.art??=new Element();return null}
      closest(){return null}
      click(){for(const f of this.listeners.click||[])f({})}
    }
    for(const m of html.matchAll(/<([a-z][\w-]*)\b[^>]*\bid="([^"]+)"[^>]*>/gi))nodes.set('#'+m[2],new Element(m[1]));
    nodes.get('#collectionFilter').value='all';
    for(const [selector,key,regex] of [
      ['.tool','op',/<button[^>]+class="tool [^"]+"[^>]+data-op="([^"]+)"/g],
      ['.slot','slot',/<button[^>]+class="slot"[^>]+data-slot="([^"]+)"/g],
      ['[data-cut]','cut',/<button[^>]+data-cut="([^"]+)"/g],
      ['[data-mode]','mode',/<button[^>]+data-mode="([^"]+)"/g],
      ['[data-station]','station',/<button[^>]+data-station="([^"]+)"/g]
    ])groups[selector]=[...html.matchAll(regex)].map(m=>{const n=new Element('button');n.dataset[key]=m[1];return n});
    const document={body:new Element('body'),querySelector:s=>nodes.get(s)||groups[s]?.[0]||null,querySelectorAll:s=>groups[s]||[],createElement:t=>new Element(t)};
    const env={document,localStorage:{getItem(){return null},setItem(){}},location:{origin:'https://example.test'},performance:{now:()=>1000},requestAnimationFrame:()=>1,cancelAnimationFrame(){},setTimeout:()=>1,clearTimeout(){},setInterval:()=>1,clearInterval(){},addEventListener(){}};
    env.window=env;env.parent=env;
    vm.createContext(env);
    for(const script of scripts)vm.runInContext(fs.readFileSync(path.join(dir,script),'utf8'),env,{filename:script});
    assert.equal(groups['.tool'].length,4);
    for(const tool of groups['.tool']){
      assert.match(tool.art.innerHTML,/smith-tool-svg/);
      assert.ok(tool.listeners.click.length);
    }
    groups['[data-mode]'].find(n=>n.dataset.mode===mode).click();
    assert.equal(document.body.dataset.phase,'math');
    assert.equal(document.body.dataset.mode,mode);
    assert.ok(nodes.get('#materialTray').children.length>=4);
    assert.ok(nodes.get('#targetValue').textContent);
  }
});
