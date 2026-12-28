export const limit=1200;
export function createLab(b,positions=[[4,5.6],[11.7,6.3]],drive=0,beltX=11,beltY=6){
  if(!Number.isFinite(beltX)||beltX<10.4||beltX>12||
     !Number.isFinite(beltY)||beltY<3||beltY>8)throw new RangeError('belt position');
  const v=new b.b2Vec2(0,10);
  const world=new b.b2World(v);
  const bd=new b.b2BodyDef();
  const ground=world.CreateBody(bd);
  const shape=new b.b2PolygonShape();
  function box(body,w,h,density){
    shape.SetAsBox(w,h);
    body.CreateFixture(shape,density).SetFriction(.65);
  }
  for(const [x,y,w,h] of [[0,5,.25,5],[16,5,.25,5],[8,10,8,.25],[8,0,8,.25]]){
    bd.position.Set(x,y);
    box(world.CreateBody(bd),w,h,0);
  }
  const pins=new Map();
  function machine(x,y,w,wheel){
    bd.type=b.b2_dynamicBody;
    bd.position.Set(x,y);
    bd.angularDamping=wheel?.55:1.8;
    const body=world.CreateBody(bd);
    box(body,w,.11,1);
    if(wheel)box(body,.11,w,1);
    anchor(body,x,y,wheel);
    return body;
  }
  function anchor(body,x,y,wheel){
    const pin=new b.b2RevoluteJointDef();
    const v=new b.b2Vec2(x,y);
    pin.Initialize(ground,body,v);
    if(!wheel){
      pin.enableLimit=true;
      pin.lowerAngle=-.4;
      pin.upperAngle=.4;
    }
    pins.set(body,world.CreateJoint(pin));
    b.destroy(pin);
    b.destroy(v);
  }
  const wheel=machine(...positions[0],1.9,true);
  const plank=drive?null:machine(...positions[1],2.7,false);
  const rollers=[];
  if(drive){
    const circle=new b.b2CircleShape();
    circle.m_radius=.305;
    {
      const x=beltX-2.72,y=beltY;
      bd.position.Set(x,y);
      bd.angularDamping=.15;
      const roller=world.CreateBody(bd);
      roller.CreateFixture(circle,.6).SetSensor(true);

      anchor(roller,x,y,true);
      const gear=new b.b2GearJointDef();
      gear.bodyA=wheel;
      gear.bodyB=roller;
      gear.joint1=pins.get(wheel);
      gear.joint2=pins.get(roller);
      gear.ratio=1/drive;
      world.CreateJoint(gear);
      b.destroy(gear);
      rollers.push(roller);
    }
    b.destroy(circle);
    bd.type=b.b2_staticBody;
    bd.position.Set(beltX,beltY);
    box(world.CreateBody(bd),3.06,.34,0);
    bd.position.Set(6.7,6);
    box(world.CreateBody(bd),.1,3.75,0);
  }
  const spec=new b.b2ParticleSystemDef();
  spec.radius=.085;
  spec.dampingStrength=.35;
  spec.maxCount=limit;
  spec.destroyByAge=false;
  const tank=world.CreateParticleSystem(spec);
  for(const obj of [v,bd,shape,spec])b.destroy(obj);
  const drop=new b.b2ParticleDef();
  const blocks=[];
  function overlapsBlock(x,y,w,h){
    return blocks.some(({body})=>{
      const p=body.GetPosition();
      return Math.abs(p.x-x)<w+.54&&Math.abs(p.y-y)<h+.54;
    });
  }
  function dropBlock(x,heavy){
    if(drive||blocks.length>=6||!Number.isFinite(x)||x<.9||x>15.1)return false;
    if(overlapsBlock(x,.8,.54,.54))return false;
    let occupied=false;
    particles((px,py)=>{if(Math.abs(px-x)<.55&&py<1.23)occupied=true;});
    if(occupied)return false;
    for(const body of [wheel,plank]){
      const p=body.GetPosition();
      if(Math.abs(x-p.x)<(body===wheel?2.5:3.3)&&p.y<(body===wheel?3.3:2.6))return false;
    }
    const def=new b.b2BodyDef();
    def.type=b.b2_dynamicBody;
    def.position.Set(x,.8);
    const body=world.CreateBody(def);
    const block=new b.b2PolygonShape();
    block.SetAsBox(.44,.26);
    body.CreateFixture(block,heavy?2.5:.35).SetFriction(.55);
    blocks.push({body,heavy});
    b.destroy(block);
    b.destroy(def);
    return true;
  }
  function push(body,dir){
    if(drive||![-1,1].includes(dir)||(body!==wheel&&body!==plank))return false;
    const speed=body.GetAngularVelocity();
    const delta=Math.max(-4,Math.min(4,speed+dir*2.5))-speed;
    body.ApplyAngularImpulse(body.GetInertia()*delta,true);
    return true;
  }
  // Particles are append-only until this world is discarded.
  const kinds=[],temperatures=new Float32Array(limit);
  let heated=false,heater=false,cooler=false,evaporated=0,condensed=0,dissolved=0;
  const heads=new Int32Array(128*52),links=new Int32Array(limit);
  let freezer=false,ice=0,mud=0;
  function climate(hot,cold,freeze=false){
    freezer=!drive&&!!freeze&&!hot;
    heater=!drive&&!!hot;
    cooler=!drive&&!!cold;
  }
  const moisture=new Uint16Array(limit),growth=new Uint16Array(limit);
  let sunlight=true,hasLife=false,solidified=0;
  function setSun(on){sunlight=!!on&&!drive;}
  function grow(i){
    if(moisture[i]===0)return;
    moisture[i]--;
    if(temperatures[i]<8||temperatures[i]>38)return;
    if(kinds[i]==='seed'){
      if(++growth[i]>=60){
        kinds[i]='sprout';
        tank.SetParticleFlags(i,b.b2_wallParticle);
      }
    }else if(sunlight&&++growth[i]>=240)kinds[i]='plant';
  }
  function thermal(){
    const n=tank.GetParticleCount();
    if(!n||drive)return;
    const p=b.getPointer(tank.GetPositionBuffer())/4;
    const v=b.getPointer(tank.GetVelocityBuffer())/4;
    const f=b.HEAPF32;
    heated=heater;
    heads.fill(0);
    for(let i=0;i<n;i++){
      const x=f[p+i*2],y=f[p+i*2+1];
      if(temperatures[i]>22){
        const excess=temperatures[i]-22;
        // Slower heat loss in vapour lets the plume reach the cooling plate.
        const loss=kinds[i]==="steam" ? .0001 : .0025;
        temperatures[i]=excess<.05?22:temperatures[i]-excess*loss;
      }
      const ix=Math.max(1,Math.min(126,Math.floor(x*5))),iy=Math.max(1,Math.min(50,Math.floor(y*5)));
      const key=iy*128+ix;
      if(freezer&&y>8.55)temperatures[i]=Math.max(-12,temperatures[i]-1.2);
      if(heater&&y>8.55&&temperatures[i]<110)temperatures[i]=Math.min(110,temperatures[i]+1.8);
      if(cooler&&y<1.65&&temperatures[i]>15)temperatures[i]=Math.max(15,temperatures[i]-1.8);
      for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
        for(let k=heads[key+dx+128*dy];k;k=links[k-1]){
          const j=k-1;
          if((x-f[p+j*2])**2+(y-f[p+j*2+1])**2>.04)continue;
          const transfer=(temperatures[i]-temperatures[j])*.04;
          temperatures[i]-=transfer;
          temperatures[j]+=transfer;
          const wet=kinds[i]==='water'?j:kinds[j]==='water'?i:-1;
          if(wet>=0&&kinds[wet]==='soil'){
            kinds[wet]='mud';
            tank.SetParticleFlags(wet,b.b2_viscousParticle|b.b2_tensileParticle);
            mud++;
          }
          if(wet>=0&&kinds[wet]==='oil'){
            // Local buoyancy approximation only where the two liquids touch.
            const o=v+2*wet+1,w=v+2*(wet===i?j:i)+1;
            const impulse=Math.min(.14,Math.max(0,(1.5+f[o]-f[w])*.08));
            f[o]-=impulse;
            f[w]+=impulse;
          }
          if(hasLife){
            if(kinds[j]==='mud'||kinds[j]==='water')moisture[i]=180;
            if(kinds[i]==='mud'||kinds[i]==='water')moisture[j]=180;
          }
          const salt=kinds[i]==='salt'?i:j;
          if(kinds[salt]==='salt'&&kinds[salt===i?j:i]==='water'){
            kinds[salt]='solute';
            tank.SetParticleFlags(salt,0);
            dissolved++;
          }
        }
      }
      links[i]=heads[key];
      heads[key]=i+1;
      if(temperatures[i]!==22)heated=true;
    }
    for(let i=0;i<n;i++){
      if(kinds[i]==='seed'||kinds[i]==='sprout')grow(i);
      if(kinds[i]==='lava'&&temperatures[i]<800){
        kinds[i]='rock';
        tank.SetParticleFlags(i,b.b2_powderParticle);
        solidified++;
      }
      if(kinds[i]==='water'&&temperatures[i]<=0){
        kinds[i]='ice';
        tank.SetParticleFlags(i,b.b2_wallParticle);
        ice++;
      }else if(kinds[i]==='ice'&&temperatures[i]>0){
        kinds[i]='water';
        tank.SetParticleFlags(i,0);
        ice--;
      }else if(kinds[i]==='water'&&temperatures[i]>=100){
        kinds[i]='steam';
        evaporated++;
      }else if(kinds[i]==='steam'&&temperatures[i]<98){
        kinds[i]='water';
        condensed++;
      }
      if(kinds[i]==='steam'){
        const vy=v+2*i+1;
        f[vy]=Math.max(-3.2,f[vy]-.34);
      }
    }
  }
  function stats(){return {sunlight,solidified,heater,cooler,freezer,ice,mud,evaporated,condensed,dissolved};}
  function pour(x,sand){
    const kind=sand===true?'sand':sand===false?'water':sand;
    if(!['water','sand','honey','salt','oil','soil','lava','rock','seed'].includes(kind)||
       (drive&&kind!=='water'&&kind!=='sand'))return false;
    if(!Number.isFinite(x)||tank.GetParticleCount()+3>limit)return false;
    x=Math.max(.65,Math.min(15.35,x));
    if(overlapsBlock(x,.65,.27,.1))return false;
    if(kind==='seed')hasLife=true;
    drop.flags=kind==='lava'?b.b2_viscousParticle:kind==='honey'?b.b2_viscousParticle|b.b2_tensileParticle:
      kind==='oil'?b.b2_tensileParticle:kind==='water'?0:b.b2_powderParticle;
    for(let i=-1;i<=1;i++){
      drop.position.Set(x+i*.17,.65);
      const index=tank.GetParticleCount();
      tank.CreateParticle(drop);
      kinds[index]=kind;
      temperatures[index]=kind==='lava'?1150:22;
    }
    return true;
  }
  function particles(visit){
    const n=tank.GetParticleCount();
    if(!n)return;
    const p=b.getPointer(tank.GetPositionBuffer())/4;
    for(let i=0;i<n;i++)visit(b.HEAPF32[p+i*2],b.HEAPF32[p+i*2+1],kinds[i]==='sand',kinds[i],temperatures[i]);
  }
  function placementError(body,x,y){
    if(drive)return "공장에서는 장치 위치가 고정돼요.";
    const rotor=body===wheel;
    if(!rotor&&body!==plank)return '장치를 선택해 주세요.';
    const rx=rotor?2:2.8,ry=rotor?2:1.25;
    if(!Number.isFinite(x)||!Number.isFinite(y)||x<rx+.3||x>15.7-rx||
        y<ry+1.2||y>9.7-ry)return '벽과 물을 붓는 곳에서 조금 더 떨어뜨려 주세요.';
    const other=(rotor?plank:wheel).GetPosition();
    if(Math.abs(x-other.x)<4.8&&Math.abs(y-other.y)<3.25)
      return '두 장치가 부딪힐 수 있어요. 조금 더 멀리 놓아 주세요.';
    let blocked=overlapsBlock(x,y,rx,ry);
    particles((px,py)=>{
      if(Math.abs(px-x)<rx+.1&&Math.abs(py-y)<ry+.1)blocked=true;
    });
    return blocked?'재료가 있어요. 빈 곳을 골라 주세요.':'';
  }
  function moveMachine(body,x,y){
    if(placementError(body,x,y))return false;
    world.DestroyJoint(pins.get(body));
    const point=new b.b2Vec2(x,y);
    body.SetTransform(point,0);
    point.Set(0,0);
    body.SetLinearVelocity(point);
    body.SetAngularVelocity(0);
    body.SetAwake(true);
    b.destroy(point);
    anchor(body,x,y,body===wheel);
    return true;
  }
  // External water supply. A short hold prevents chatter between contacts.
  let automatic=false,open=false,hold=0,cooldown=0,water=0,detected=0;
  function setAutomatic(enabled){
    automatic=!!drive&&!!enabled;
    open=false;
    hold=cooldown=detected=0;
  }
  function valve(){
    detected=0;
    particles((x,y,sand)=>{
      if(sand&&Math.abs(x-beltX)<=3.06&&y>=beltY-.7&&y<=beltY-.33)detected++;
    });
    hold=detected?12:Math.max(0,hold-1);
    open=hold>0&&tank.GetParticleCount()+3<=limit&&water<450;
    if(open&&cooldown===0&&pour(2.7,false)){
      water+=3;
      cooldown=5;
    }
    if(cooldown)cooldown--;
    if(water>=450||tank.GetParticleCount()+3>limit)open=false;
  }
  function step(){
    if(automatic)valve();
    if(!drive&&(hasLife||kinds.includes("lava")||heated||heater||cooler||freezer||kinds.includes("oil")||kinds.includes("soil")||evaporated!==condensed||kinds.includes("salt")))thermal();
    if(drive&&tank.GetParticleCount()){
      // Approximate surface friction, with opposite angular impulse on the drum.
      const drum=rollers[0], speed=.34*drum.GetAngularVelocity();
      const pos=b.getPointer(tank.GetPositionBuffer())/4;
      const vel=b.getPointer(tank.GetVelocityBuffer())/4;
      const f=b.HEAPF32;
      let impulse=0;
      for(let i=0;i<tank.GetParticleCount()*2;i+=2){
        const x=f[pos+i],y=f[pos+i+1];
        if(Math.abs(x-beltX)>3.06||y<beltY-.52||y>beltY-.33)continue;
        const dv=Math.max(-.11,Math.min(.11,(speed-f[vel+i])*.45));
        f[vel+i]+=dv;
        impulse+=dv*(.17*.75)**2;
      }
      if(impulse)drum.ApplyAngularImpulse(-.34*impulse,true);
    }
    world.Step(1/60,6,2,2);
  }
  return {wheel,plank,rollers,climate,setSun,stats,push,blocks,dropBlock,setAutomatic,sensor:()=>({automatic,open,water,detected}),placementError,moveMachine,pour,particles,count:()=>tank.GetParticleCount(),
    step,
    dispose(){b.destroy(drop);b.destroy(world);}
  };
}
