/* Independent fictional survival mode; no campaign state or external dependencies. */
function createSurvivalEngine(){
  const W=2000,H=1400, LIMIT=90, MAX_SHOTS=450;
  const items=Object.freeze({
    rapid:{name:"현자총통",family:"연사",type:"gun",cost:3,damage:12,interval:.46,range:345,color:"#ffe6a0",count:1},
    heavy:{name:"천자총통",family:"중포",type:"gun",cost:4,damage:53,interval:1.9,range:470,color:"#ffae65",count:1,splash:56},
    scatter:{name:"황자총통",family:"연사",type:"gun",cost:3,damage:9,interval:.92,range:260,color:"#d8f5ff",count:4},
    fire:{name:"화공 화포",family:"화공",type:"gun",cost:4,damage:15,interval:1.1,range:380,color:"#ff7652",count:1,burn:10},
    arrow:{name:"신기전",family:"화공",type:"gun",cost:3,damage:17,interval:1.15,range:420,color:"#f4da76",count:3},
    balanced:{name:"지자총통",family:"중포",type:"gun",cost:3,damage:27,interval:.95,range:390,color:"#f4fbcd",count:1},
    armor:{name:"강화 선체",family:"지원",type:"support",cost:4},
    oars:{name:"숙련 격군",family:"지원",type:"support",cost:3},
    crew:{name:"숙련 포수",family:"지원",type:"support",cost:4},
    repair:{name:"수리 도구",family:"지원",type:"support",cost:3}
  });
  const enemyTypes={
    scout:{name:"고바야",hp:35,speed:125,r:12,damage:9,coin:1,color:"#e99b65"},
    raider:{name:"세키부네",hp:72,speed:96,r:18,damage:14,coin:2,color:"#d17b76"},
    flagship:{name:"아타케부네",hp:165,speed:62,r:25,damage:22,coin:4,color:"#bc8fc7"},
    boss:{name:"적 지휘선",hp:365,speed:64,r:39,damage:25,coin:12,color:"#d15468"}
  };
  const cap=(v,a,b)=>Math.max(a,Math.min(b,v)), angle=(x,y)=>Math.atan2(y,x), wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)), dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const slotType=i=>i<6?"gun":"support", slotSide=i=>i<3?-1:1;
  const tierFactor=t=>[0,1,1.75,3,5][t];
  const price=(id,t=1)=>items[id].cost*2**(t-1);
  const sellValue=x=>Math.max(1,Math.floor(price(x.id,x.tier)*.6));
  function rand(s){let x=s.seed>>>0;x^=x<<13;x^=x>>>17;x^=x<<5;s.seed=x>>>0||1;return s.seed/4294967296;}
  function piece(id,tier=1){return {id,tier,cd:0};}
  function stats(s){
    let armor=0,oars=0,crew=0,repair=0,counts={연사:0,중포:0,화공:0};
    for(const x of s.slots){if(!x)continue;const f=items[x.id].family;
      if(f!=="지원")counts[f]++;
      else if(x.id==="armor")armor+=tierFactor(x.tier);
      else if(x.id==="oars")oars+=tierFactor(x.tier);
      else if(x.id==="crew")crew+=tierFactor(x.tier);
      else if(x.id==="repair")repair+=tierFactor(x.tier);
    }
    return {maxHp:s.ship==="turtle"?220+armor*35:180+armor*35,speed:(s.ship==="turtle"?165:205)*(1+Math.min(.65,oars*.12)),reload:1+Math.min(.85,crew*.12),heal:repair*8,counts,
      rapid:counts.연사>=4?1.35:counts.연사>=2?1.18:1,heavy:counts.중포>=4?1.55:counts.중포>=2?1.22:1,fire:counts.화공>=4?1.75:counts.화공>=2?1.3:1};
  }
  function refresh(s){s.hp=Math.min(s.hp,stats(s).maxHp);}
  function offers(s){const guns=Object.keys(items).filter(k=>items[k].type==="gun"),support=Object.keys(items).filter(k=>items[k].type==="support");
    return [guns[Math.floor(rand(s)*guns.length)],guns[Math.floor(rand(s)*guns.length)],guns[Math.floor(rand(s)*guns.length)],support[Math.floor(rand(s)*support.length)],support[Math.floor(rand(s)*support.length)]];
  }
  function create(seed=1,ship="panokseon"){
    const s={seed:seed>>>0||1,ship:ship==="turtle"?"turtle":"panokseon",mode:"shop",wave:1,cleared:0,coins:9,score:0,kills:0,hp:0,x:W/2,y:H/2,a:0,slots:Array(8).fill(null),offers:[],rerolls:0,seconds:0,time:0,spawn:0,bossSpawned:false,enemies:[],shots:[],effects:[],id:0,invuln:0,notice:""};
    s.slots[1]=piece("balanced");s.slots[4]=piece("balanced");s.hp=stats(s).maxHp;s.offers=offers(s);return s;
  }
  function buy(s,offer,i){
    if(s.mode!=="shop"||!Number.isInteger(offer)||!Number.isInteger(i)||i<0||i>=8)return false;
    const id=s.offers[offer],p=s.slots[i];if(!id||items[id].type!==slotType(i)||s.coins<price(id))return false;
    if(p&&(p.id!==id||p.tier!==1))return false;
    const before=stats(s).maxHp;s.coins-=price(id);s.slots[i]=piece(id,p?2:1);s.offers[offer]=null;s.hp+=Math.max(0,stats(s).maxHp-before);refresh(s);return true;
  }
  function move(s,from,to){
    if(s.mode!=="shop"||![from,to].every(i=>Number.isInteger(i)&&i>=0&&i<8)||from===to||slotType(from)!==slotType(to)||!s.slots[from])return false;
    const a=s.slots[from],b=s.slots[to];
    if(b&&a.id===b.id&&a.tier===b.tier&&a.tier<4){s.slots[to]=piece(a.id,a.tier+1);s.slots[from]=null;}
    else{ s.slots[to]=a;s.slots[from]=b; }
    refresh(s);return true;
  }
  function sell(s,i){if(s.mode!=="shop"||!Number.isInteger(i)||!s.slots[i])return false;
    s.coins+=sellValue(s.slots[i]);s.slots[i]=null;refresh(s);return true;}
  function rerollCost(s){return Math.min(6,2+s.rerolls);}
  function reroll(s){const c=rerollCost(s);if(s.mode!=="shop"||s.coins<c)return false;s.coins-=c;s.rerolls++;s.offers=offers(s);return true;}
  function heal(s){if(s.mode!=="shop"||s.coins<2||s.hp>=stats(s).maxHp)return false;s.coins-=2;s.hp=Math.min(stats(s).maxHp,s.hp+45);return true;}
  function duration(s){return 40+Math.min(10,Math.floor((s.wave-1)/3)*2);}
  function start(s){if(s.mode!=="shop"||!s.slots.slice(0,6).some(Boolean))return false;
    s.mode="playing";s.time=0;s.spawn=.2;s.bossSpawned=false;s.enemies=[];s.shots=[];s.effects=[];s.x=W/2;s.y=H/2;s.a=0;s.invuln=0;
    for(const p of s.slots)if(p)p.cd=0;
    return true;
  }
  function pause(s){if(s.mode==="playing"){s.mode="paused";return true;}return false;}
  function resume(s){if(s.mode==="paused"){s.mode="playing";return true;}return false;}
  function spawnEnemy(s,type){
    if(s.enemies.length>=LIMIT)return false;
    const a=rand(s)*Math.PI*2,d=620+rand(s)*160, t=enemyTypes[type], scale=1+Math.min(5,(s.wave-1)*.13);
    const hp=Math.round(t.hp*scale*(type==="boss"?1+Math.min(1,(s.wave-1)*.05):1));
    s.enemies.push({id:++s.id,type,x:cap(s.x+Math.cos(a)*d,24,W-24),y:cap(s.y+Math.sin(a)*d,24,H-24),a:0,hp,maxHp:hp,attack:1+rand(s),burn:0,burnDps:0,hit:0});
    return true;
  }
  function effect(s,x,y,type,color,amount=0){if(s.effects.length<220)s.effects.push({x,y,type,color,amount,age:0,life:type==="number"?.7:.42});}
  function hurt(s,e,n,burn=0){if(e.hp<=0)return;const damage=Math.min(e.hp,n);e.hp-=n;e.hit=.12;
    if(burn){e.burn=Math.max(e.burn,2.5);e.burnDps=Math.max(e.burnDps,burn);}
    if(damage>=3)effect(s,e.x,e.y-8,"number","#fff0b0",Math.round(damage));
    if(e.hp<=0){s.kills++;s.score+=enemyTypes[e.type].coin*10;s.coins+=enemyTypes[e.type].coin;effect(s,e.x,e.y,"sink",enemyTypes[e.type].color);}
  }
  function hitPlayer(s,n){if(s.invuln>0)return;s.hp=Math.max(0,s.hp-n*(s.ship==="turtle"?.82:1));s.invuln=.35;effect(s,s.x,s.y,"hit","#ff8d79");if(s.hp<=0){s.mode="defeat";s.shots=[];}}
  function fire(s,dt,st){
    for(let i=0;i<6;i++){const p=s.slots[i];if(!p)continue;p.cd=Math.max(0,p.cd-dt);if(p.cd>0)continue;
      const w=items[p.id],side=slotSide(i),axis=s.a+side*Math.PI/2;
      let target=null,best=w.range*(1+.07*(p.tier-1));
      for(const e of s.enemies){if(e.hp<=0)continue;const d=dist(s,e),a=angle(e.x-s.x,e.y-s.y);
        if(d<best&&Math.abs(wrap(a-axis))<1.12){target=e;best=d;}}
      if(!target)continue;
      const dir=angle(target.x-s.x,target.y-s.y),family=w.family,damage=w.damage*tierFactor(p.tier)*(family==="중포"?st.heavy:family==="화공"?1+(st.fire-1)*.5:1),burn=(w.burn||0)*tierFactor(p.tier)*st.fire;
      p.cd=w.interval/st.reload/(family==="연사"?st.rapid:1);
      for(let k=0;k<w.count&&s.shots.length<MAX_SHOTS;k++){
        const spread=(k-(w.count-1)/2)*(p.id==="scatter"?.16:.065),a=dir+spread;
        s.shots.push({team:"player",x:s.x+Math.cos(axis)*22,y:s.y+Math.sin(axis)*22,vx:Math.cos(a)*520,vy:Math.sin(a)*520,life:(w.range*(1+.07*(p.tier-1))+80)/520,damage,burn,splash:w.splash||0,color:w.color,r:p.id==="heavy"?5:3});
      }
      effect(s,s.x+Math.cos(axis)*22,s.y+Math.sin(axis)*22,"muzzle",w.color);
    }
  }
  function finish(s){s.cleared=s.wave;s.coins+=4+Math.min(8,s.wave);s.score+=s.wave*25;s.hp=Math.min(stats(s).maxHp,s.hp+35+stats(s).heal);s.wave++;s.mode="shop";s.rerolls=0;s.offers=offers(s);s.enemies=[];s.shots=[];s.effects=[];}
  function step(s,dt,input={}){
    if(s.mode!=="playing"||!Number.isFinite(dt)||dt<=0)return;
    dt=Math.min(.05,dt);const st=stats(s);
    s.time+=dt;s.seconds+=dt;s.invuln=Math.max(0,s.invuln-dt);
    let dx=Number.isFinite(input.x)?input.x:0,dy=Number.isFinite(input.y)?input.y:0;const mag=Math.hypot(dx,dy);
    if(mag>.05){const desired=angle(dx,dy);s.a+=cap(wrap(desired-s.a),-3.8*dt,3.8*dt);const speed=st.speed*Math.min(1,mag);s.x=cap(s.x+Math.cos(s.a)*speed*dt,25,W-25);s.y=cap(s.y+Math.sin(s.a)*speed*dt,25,H-25);}
    const bossWave=s.wave%3===0, limit=duration(s);
    if(bossWave&&!s.bossSpawned&&s.time>=limit*.62){s.bossSpawned=spawnEnemy(s,"boss");}
    s.spawn-=dt;
    if(s.time<limit&&s.spawn<=0){const count=1+Math.min(4,Math.floor((s.wave-1)/2));for(let i=0;i<count;i++){const v=rand(s);spawnEnemy(s,s.wave>=4&&v<.18?"flagship":s.wave>=2&&v<.42?"raider":"scout");}
      s.spawn=Math.max(.65,2.15-s.wave*.095);}
    for(const e of s.enemies){if(e.hp<=0)continue;const t=enemyTypes[e.type];e.hit=Math.max(0,e.hit-dt);
      if(e.burn>0){const tick=Math.min(dt,e.burn);e.burn-=tick;hurt(s,e,e.burnDps*tick);if(e.hp<=0)continue;}
      const d=dist(e,s),a=angle(s.x-e.x,s.y-e.y),r=t.r+20;e.a=a;
      if(d>r){e.x+=Math.cos(a)*t.speed*dt;e.y+=Math.sin(a)*t.speed*dt;}
      if(d<r+5)hitPlayer(s,t.damage);
      e.attack-=dt;
      if(d<365&&d>r+10&&e.attack<=0&&s.shots.length<MAX_SHOTS){
        e.attack=e.type==="boss"?1.25:2.9;const n=e.type==="boss"?5:e.type==="flagship"?3:1;
        for(let j=0;j<n&&s.shots.length<MAX_SHOTS;j++){const dir=a+(j-(n-1)/2)*.16;
          s.shots.push({team:"enemy",x:e.x,y:e.y,vx:Math.cos(dir)*240,vy:Math.sin(dir)*240,life:2,damage:t.damage*.65,color:"#ff777e",r:4});}
      }
      if(s.mode!=="playing")return;
    }
    fire(s,dt,st);
    for(const p of s.shots){p.life-=dt;if(p.life<=0)continue;
      const ox=p.x,oy=p.y;p.x+=p.vx*dt;p.y+=p.vy*dt;
      const collision=(o,r)=>{const vx=p.x-ox,vy=p.y-oy,f=cap(((o.x-ox)*vx+(o.y-oy)*vy)/(vx*vx+vy*vy||1),0,1);return Math.hypot(o.x-ox-vx*f,o.y-oy-vy*f)<r+p.r;};
      if(p.team==="enemy"){if(collision(s,20)){hitPlayer(s,p.damage);p.life=0;}}
      else{for(const e of s.enemies){if(e.hp<=0||!collision(e,enemyTypes[e.type].r))continue;hurt(s,e,p.damage,p.burn);p.life=0;effect(s,e.x,e.y,"hit",p.color);
        if(p.splash)for(const other of s.enemies)if(other!==e&&other.hp>0&&dist(e,other)<p.splash)hurt(s,other,p.damage*.4);break;}}
      if(s.mode!=="playing")return;
    }
    s.shots=s.shots.filter(p=>p.life>0);s.enemies=s.enemies.filter(e=>e.hp>0);
    for(const e of s.effects)e.age+=dt;s.effects=s.effects.filter(e=>e.age<e.life);
    if(s.time>=limit&&(!bossWave||(s.bossSpawned&&!s.enemies.some(e=>e.type==="boss"))))finish(s);
  }
  return {W,H,LIMIT,MAX_SHOTS,items,enemyTypes,slotType,price,sellValue,stats,create,buy,move,sell,rerollCost,reroll,heal,duration,start,pause,resume,spawnEnemy,step};
}
export const survival = createSurvivalEngine();
