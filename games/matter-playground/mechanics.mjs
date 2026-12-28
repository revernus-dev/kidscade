import factory from './vendor/Box2D.js';
import {LINK_LIMIT,makeLink,validateLinks,worldPoint,gearRadius,wrapAngle} from './links.mjs';

const X=16,Y=10,LIMIT=2200,BODY_LIMIT=75;
const clamp=(a,l,h)=>Math.max(l,Math.min(a,h));
const finite=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;

export async function makeWorkshop(canvas,engineOptions={}) {
  const b=await factory({locateFile:f=>new URL('./vendor/'+f,import.meta.url).href,...engineOptions});
  const ctx=canvas.getContext('2d');
  let world, tank, ground, things=[], links=[], pending=null, grab=null;
  const vec=new b.b2Vec2();
  const vector=(x,y)=>{vec.Set(x,y);return vec;};
  function forget(obj) {
    if(obj) delete b.getCache(b.getClass(obj))[b.getPointer(obj)];
  }
  function block({key,x,y,a=0,w=.42,h=.42,vx=0,vy=0,av=0}) {
    if(things.length>=BODY_LIMIT && key!=='edge') return;
    const def=new b.b2BodyDef(), shape=new b.b2PolygonShape();
    def.position.Set(x,y);def.angle=a;
    def.type=['wall','edge'].includes(key)?b.b2_staticBody:b.b2_dynamicBody;
    const body=world.CreateBody(def);
    let pivot=null;
    const fixture=(halfW,halfH)=>{
      shape.SetAsBox(halfW,halfH);
      const f=body.CreateFixture(shape,key==='float'?.23:2.1);
      f.SetFriction(.38);forget(f);
    };
    if(gearRadius(key)){
      if(key==='wheel'){fixture(w,h);fixture(h,w);}
      else{
        const circle=new b.b2CircleShape();circle.m_radius=gearRadius(key);
        const f=body.CreateFixture(circle,1.5);f.SetFriction(.38);forget(f);b.destroy(circle);
      }
      const pin=new b.b2RevoluteJointDef();
      pin.Initialize(ground,body,vector(x,y));
      if(key==='motor'){pin.enableMotor=true;pin.motorSpeed=1.5;pin.maxMotorTorque=18;}
      pivot=world.CreateJoint(pin);b.destroy(pin);
    }else fixture(w,h);
    if(def.type===b.b2_dynamicBody){
      body.SetLinearVelocity(vector(vx,vy));body.SetAngularVelocity(av);
    }
    forget(def.position);b.destroy(def);b.destroy(shape);
    const pos=body.GetPosition();
    if(key==='edge')forget(pos);else things.push({key,w,h,body,pos,pivot});
    if(key==='edge')forget(body); // world owns it
  }
  function release(){
    if(!grab)return;
    world.DestroyJoint(grab.joint);
    forget(grab.joint);forget(grab.base);grab=null;
  }
  function reset(){
    release();
    if(world){
      // Gear joints depend on the wheel pivots; remove all explicit joints first.
      for(let i=links.length-1;i>=0;i--)removeLink(i);
      for(const t of things){forget(t.pos);forget(t.pivot);forget(t.body);}
      forget(ground);forget(tank);b.destroy(world);
    }
    things=[];links=[];pending=null;
    world=new b.b2World(vector(0,10));
    const def=new b.b2BodyDef();ground=world.CreateBody(def);b.destroy(def);
    const psd=new b.b2ParticleSystemDef();
    psd.radius=.093;psd.dampingStrength=.35;psd.maxCount=LIMIT;
    tank=world.CreateParticleSystem(psd);tank.SetMaxParticleCount(LIMIT);b.destroy(psd);
    for(const [x,y,w,h] of [[.05,5,.12,5],[15.95,5,.12,5],[8,9.95,8,.12],[8,.05,8,.12]]) block({key:'edge',x,y,w,h});
  }
  function sprinkle(x,y){
    const d=new b.b2ParticleDef();
    const before=tank.GetParticleCount();
    for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
      if(tank.GetParticleCount()>=LIMIT)break;
      d.position.Set(clamp(x+i*.16,.23,15.77),clamp(y+j*.16,.23,9.77));tank.CreateParticle(d);
    }
    forget(d.position);b.destroy(d);
    return tank.GetParticleCount()>before;
  }
  function acceptWater(x,y,n){
    if(n!==9||LIMIT-tank.GetParticleCount()<n)return false;
    x=clamp(x,.39,15.61);y=clamp(y,.39,9.61);
    const d=new b.b2ParticleDef(),created=[];
    for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
      d.position.Set(clamp(x+i*.16,.23,15.77),clamp(y+j*.16,.23,9.77));
      const index=tank.CreateParticle(d);
      if(index>=0)created.push(index);
    }
    forget(d.position);b.destroy(d);
    if(created.length===n)return true;
    for(const i of created)tank.DestroyParticle(i,false);
    return false;
  }
  // LiquidFun marks removed particles as zombies until the next world step.
  // Ordinary water has zero flags; skip elastic/spring groups and zombies.
  function moveWater(x,y,n,accept){
    if(n!==9)return false;
    const pos=tank.GetPositionBuffer(),offset=b.getPointer(pos)/4,hits=[];
    const count=tank.GetParticleCount();
    for(let i=0;i<count;i++){
      if(tank.GetParticleFlags(i)!==0)continue;
      const j=offset+i*2,dx=b.HEAPF32[j]-x,dy=b.HEAPF32[j+1]-y;
      const d=dx*dx+dy*dy;
      if(d<=.85*.85)hits.push([i,d]);
    }
    forget(pos);
    if(hits.length<n)return false;
    hits.sort((a,c)=>a[1]-c[1]);
    if(!accept())return false;
    for(const [i] of hits.slice(0,n))tank.DestroyParticle(i,false);
    return true;
  }
  function gel(x,y,positions=null){
    if(tank.GetParticleCount()>LIMIT-(positions?positions.length/2:95))return;
    const sh=new b.b2CircleShape(),d=new b.b2ParticleGroupDef();
    sh.m_radius=.65;
    d.flags=b.b2_elasticParticle|b.b2_springParticle;
    d.strength=.88;
    let ptr=0;
    if(positions){
      ptr=b._malloc(positions.length*4);
      b.HEAPF32.set(positions,ptr/4);d.positionData=b.wrapPointer(ptr,b.b2Vec2);d.particleCount=positions.length/2;
    }else{
      d.shape=sh;d.position.Set(clamp(x,.8,15.2),clamp(y,.8,9.2));
    }
    forget(tank.CreateParticleGroup(d));
    if(ptr){forget(d.positionData);b._free(ptr);}
    forget(d.position);b.destroy(d);b.destroy(sh);
  }
  function hit(x,y,movable=false){
    for(let i=things.length-1;i>=0;i--){
      const t=things[i];
      if(movable&&t.key==='wall')continue;
      const dx=x-t.pos.x,dy=y-t.pos.y,a=t.body.GetAngle(),c=Math.cos(a),s=Math.sin(a);
      const lx=Math.abs(dx*c+dy*s),ly=Math.abs(-dx*s+dy*c);
      if(t.key!=='wheel'&&gearRadius(t.key)){if(Math.hypot(dx,dy)<=gearRadius(t.key)+.12)return i;continue;}
      if((lx<=t.w+.12&&ly<=t.h+.12)||(t.key==='wheel'&&lx<=t.h+.12&&ly<=t.w+.12))return i;
    }
    return -1;
  }
  const bodyGeometry=t=>[t.key,t.pos.x,t.pos.y,t.body.GetAngle()];
  function attach(spec){
    const A=things[spec.a],B=things[spec.b];
    if(!A||!B||links.length>=LINK_LIMIT)return false;
    if(links.some(l=>(l.A===A&&l.B===B)||(l.A===B&&l.B===A)))return false;
    if(spec.type==='gear'){
      if(!A.pivot||!B.pivot)return false;
      try{validateLinks([...links.map(l=>({...l.spec,a:things.indexOf(l.A),b:things.indexOf(l.B)})),spec],things.map(bodyGeometry));}
      catch{return false;}
      const def=new b.b2GearJointDef();
      def.bodyA=A.body;def.bodyB=B.body;def.joint1=A.pivot;def.joint2=B.pivot;def.ratio=spec.ratio;
      const joint=world.CreateJoint(def);b.destroy(def);
      A.body.SetAwake(true);B.body.SetAwake(true);links.push({A,B,spec,joint});return true;
    }
    const def=spec.type==='hinge'?new b.b2RevoluteJointDef():spec.type==='slider'?new b.b2PrismaticJointDef():new b.b2DistanceJointDef();
    def.bodyA=A.body;def.bodyB=B.body;def.collideConnected=false;
    def.localAnchorA.Set(spec.ax,spec.ay);def.localAnchorB.Set(spec.bx,spec.by);
    if(spec.type==='hinge')def.referenceAngle=spec.angle;
    else if(spec.type==='slider'){
      def.localAxisA.Set(spec.ux,spec.uy);def.referenceAngle=spec.angle;
      def.enableLimit=true;def.lowerTranslation=-1.5;def.upperTranslation=1.5;
      forget(def.localAxisA);
    }else{
      def.length=spec.length;
      def.minLength=spec.type==='rod'?spec.length:.05;
      def.maxLength=spec.type==='rod'?spec.length:25;
      def.stiffness=spec.type==='spring'?20:0;
      def.damping=spec.type==='spring'?3:0;
    }
    const joint=world.CreateJoint(def);
    forget(def.localAnchorA);forget(def.localAnchorB);b.destroy(def);
    A.body.SetAwake(true);B.body.SetAwake(true);
    links.push({A,B,spec,joint});return true;
  }
  function removeLink(i){
    const [l]=links.splice(i,1);
    world.DestroyJoint(l.joint);forget(l.joint);
  }
  function selectLink(tool,x,y){
    const t=things[hit(x,y)];
    if(!t){pending=null;return '연결할 블록이나 받침대를 눌러 주세요.';}
    if(!pending||pending.tool!==tool){pending={tool,t};return '첫 번째 부품 선택! 연결할 다른 부품을 눌러 주세요.';}
    if(pending.t===t){pending=null;return '연결 선택을 취소했어요.';}
    if(tool==='unlink'){
      const i=links.findIndex(l=>(l.A===pending.t&&l.B===t)||(l.B===pending.t&&l.A===t));pending=null;
      if(i<0)return '두 부품 사이에 연결이 없어요.';
      removeLink(i);return '부품은 남겨 두고 연결만 지웠어요.';
    }
    const spec=makeLink(tool,things.indexOf(pending.t),things.indexOf(t),things.map(bodyGeometry));
    pending=null;
    return spec&&attach(spec)?'두 부품을 연결했어요. 움직여 보세요.':'연결할 수 없어요. 다른 부품을 골라 주세요.';
  }
  function action(tool,x,y,x0=x,y0=y){
    x=clamp(x,.24,15.76);y=clamp(y,.24,9.76);
    if(['hinge','spring','rod','slider','gear','unlink'].includes(tool))return selectLink(tool,x,y);
    pending=null;
    if(tool==='water')return sprinkle(x,y);
    if(tool==='gel')return gel(x,y);
    if(tool==='wheel')return block({key:tool,x,y,w:1.12,h:.12});
    if(gearRadius(tool))return block({key:tool,x,y,w:gearRadius(tool),h:gearRadius(tool)});
    if(tool==='float'||tool==='weight')return block({key:tool,x,y});
    if(tool==='wall'){
      const dx=x-x0,dy=y-y0,len=Math.hypot(dx,dy);
      return block({key:'wall',x:(x+x0)/2,y:(y+y0)/2,a:Math.atan2(dy,dx),w:Math.max(.25,len/2),h:.13});
    }
    if(tool==='grab'){
      const t=things[hit(x,y,true)];
      if(t){
        const def=new b.b2MouseJointDef();
        def.bodyA=ground;def.bodyB=t.body;def.target.Set(x,y);
        def.maxForce=90*t.body.GetMass();def.stiffness=32*t.body.GetMass();def.damping=5*t.body.GetMass();
        const base=world.CreateJoint(def),joint=b.castObject(base,b.b2MouseJoint);
        forget(def.target);b.destroy(def);grab={base,joint};
      }
    }
    if(tool==='erase'){
      const index=hit(x,y);
      if(index>=0){
        const t=things[index];
        for(let i=links.length-1;i>=0;i--)if(links[i].A===t||links[i].B===t)removeLink(i);
        things.splice(index,1);
        forget(t.pos);forget(t.pivot);world.DestroyBody(t.body);forget(t.body);
      }else{
        const pos=tank.GetPositionBuffer(),offset=b.getPointer(pos)/4;
        for(let i=0;i<tank.GetParticleCount();i++){
          const j=offset+i*2;
          if(Math.hypot(b.HEAPF32[j]-x,b.HEAPF32[j+1]-y)<.5)tank.DestroyParticle(i,false);
        }
        forget(pos);
      }
    }
  }
  function draw(ghost){
    const u=canvas.width/X;
    ctx.setTransform(u,0,0,u,0,0);ctx.clearRect(0,0,X,Y);
    const pos=tank.GetPositionBuffer(),offset=b.getPointer(pos)/4;
    for(let k=0;k<2;k++){
      ctx.fillStyle=k?'#b99cff':'#389ef2cc';
      ctx.beginPath();
      for(let i=0;i<tank.GetParticleCount();i++){
        const flags=tank.GetParticleFlags(i);
        if((flags&b.b2_zombieParticle)||Number(!!(flags&b.b2_elasticParticle))!==k)continue;
        const j=offset+i*2,x=b.HEAPF32[j],y=b.HEAPF32[j+1];
        ctx.moveTo(x+.12,y);ctx.arc(x,y,.12,0,Math.PI*2);
      }
      ctx.fill();
    }
    forget(pos);
    for(const {key,w,h,body,pos:p} of things){
      ctx.save();ctx.translate(p.x,p.y);ctx.rotate(body.GetAngle());
      if(key!=='wheel'&&gearRadius(key)){
        const r=gearRadius(key),n=key==='gearLarge'?16:8;
        ctx.fillStyle=key==='motor'?'#78d6a9':'#b1c5d8';
        ctx.beginPath();for(let i=0;i<n*4;i++){
          const a=i*Math.PI*2/(n*4),rr=r*(i%4===1||i%4===2?1:.84);
          if(i===0)ctx.moveTo(Math.cos(a)*rr,Math.sin(a)*rr);else ctx.lineTo(Math.cos(a)*rr,Math.sin(a)*rr);
        }ctx.closePath();ctx.fill();ctx.strokeStyle='#e9faff';ctx.lineWidth=.03;ctx.stroke();
        ctx.beginPath();ctx.arc(0,0,r*.26,0,Math.PI*2);ctx.fillStyle='#23394a';ctx.fill();
        ctx.fillStyle='#23394a';ctx.fillRect(r*.3,-.055,r*.45,.11);ctx.restore();continue;
      }
      ctx.fillStyle={wall:'#728da1',float:'#f7ce8d',weight:'#87d9b5',wheel:'#ec9e63'}[key];
      ctx.fillRect(-w,-h,w*2,h*2);ctx.strokeStyle='#e9faff';ctx.lineWidth=.025;ctx.strokeRect(-w,-h,w*2,h*2);
      if(key==='wheel'){
        ctx.fillRect(-h,-w,h*2,w*2);ctx.strokeRect(-h,-w,h*2,w*2);
        ctx.beginPath();ctx.arc(0,0,.16,0,2*Math.PI);ctx.fillStyle='#e9faff';ctx.fill();
      }
      ctx.restore();
    }
    for(const {A,B,spec} of links){
      const [ax,ay]=worldPoint(spec.ax,spec.ay,bodyGeometry(A)),[bx,by]=worldPoint(spec.bx,spec.by,bodyGeometry(B));
      ctx.strokeStyle=spec.type==='spring'?'#d5a5ff':spec.type==='rod'?'#b6e9f5':spec.type==='slider'?'#84d9ae':spec.type==='gear'?'#b1c5d8':'#f9cf79';ctx.lineWidth=.09;
      ctx.beginPath();
      if(spec.type==='hinge'||spec.type==='gear'||spec.type==='slider'){
        ctx.moveTo(A.pos.x,A.pos.y);if(spec.type==='hinge')ctx.lineTo(ax,ay);ctx.lineTo(B.pos.x,B.pos.y);
      }else{
        ctx.moveTo(ax,ay);
        if(spec.type==='spring'){
          const dx=bx-ax,dy=by-ay,len=Math.max(.01,Math.hypot(dx,dy));
          for(let i=1;i<12;i++){const v=i%2?.13:-.13;ctx.lineTo(ax+dx*i/12-dy/len*v,ay+dy*i/12+dx/len*v);}
        }
        ctx.lineTo(bx,by);
      }
      ctx.stroke();
      if(spec.type==='hinge'){ctx.beginPath();ctx.arc(ax,ay,.13,0,Math.PI*2);ctx.fillStyle='#f9cf79';ctx.fill();}
    }
    if(pending){
      ctx.beginPath();ctx.arc(pending.t.pos.x,pending.t.pos.y,.55,0,Math.PI*2);ctx.strokeStyle='#fff2a3';ctx.lineWidth=.08;ctx.stroke();
    }
    if(ghost){
      ctx.beginPath();ctx.moveTo(ghost[0],ghost[1]);ctx.lineTo(ghost[2],ghost[3]);ctx.strokeStyle='#cedeffb0';ctx.lineWidth=.15;ctx.stroke();
    }
  }
  function example(key){
    reset();
    if(key==='wave'){
      for(const data of [[2.2,8,2.2,3.5],[13.8,8,13.8,3.5],[2.2,8,13.8,8]])action('wall',...data);
      const seed=new b.b2ParticleDef();
      for(let j=0;j<22;j++)for(let i=0;i<72;i++){
        seed.position.Set(2.42+i*.157+(j%2)*.035,7.7-j*.157);tank.CreateParticle(seed);
      }
      forget(seed.position);b.destroy(seed);
      block({key:'float',x:7,y:2.1});block({key:'weight',x:9,y:2.1});
    }else if(key==='bridge-wheel'){
      block({key:'wheel',x:8,y:5.6,w:1.12,h:.12});
      action('wall',9.8,8.4,13,7.9);
    }else if(key==='wheel'){
      block({key:'wheel',x:8,y:6,w:1.12,h:.12});
      action('wall',7.8,3.2,3,2.2);
      action('wall',9.7,8.4,13,7.9);
      for(let y=1;y<4;y+=.49)for(let x=8.45;x<9.15;x+=.28)sprinkle(x,y);
    }else if(key==='gears'){
      block({key:'motor',x:4,y:4,w:.65,h:.65});block({key:'gearLarge',x:6.1,y:4,w:1.3,h:1.3});
      block({key:'gearSmall',x:8.2,y:4,w:.65,h:.65});
      for(const [a,b] of [[0,1],[1,2]])attach(makeLink('gear',a,b,things.map(bodyGeometry)));
      block({key:'wall',x:12,y:2,w:.65,h:.22});block({key:'weight',x:12,y:4});
      attach(makeLink('slider',3,4,things.map(bodyGeometry)));
    }else if(key==='joints'){
      block({key:'wall',x:4,y:2,w:.65,h:.22});block({key:'weight',x:5.8,y:4});
      block({key:'wall',x:8,y:2,w:.65,h:.22});block({key:'weight',x:8,y:4});
      block({key:'wall',x:12,y:2,w:.65,h:.22});block({key:'float',x:12,y:4});
      for(const [type,a,b] of [['hinge',0,1],['spring',2,3],['rod',4,5]])attach(makeLink(type,a,b,things.map(bodyGeometry)));
    }else if(key==='slide'){
      action('wall',8,5,2,3);action('wall',8,7.8,14.5,6);
      gel(3,2.3);block({key:'weight',x:5,y:2});block({key:'float',x:12,y:3});
    }
  }
  function snapshot(){
    const bodies=things.map(({key,w,h,body,pos})=>{
      const v=body.GetLinearVelocity();
      const values=[key,pos.x,pos.y,wrapAngle(body.GetAngle()),w,h,v.x,v.y,body.GetAngularVelocity()];forget(v);
      return values;
    });
    const particles=[],groups=[],pos=tank.GetPositionBuffer(),offset=b.getPointer(pos)/4;
    const n=tank.GetParticleCount();
    for(let i=0;i<n;i++){
      if(tank.GetParticleFlags(i)!==0)continue;
      particles.push(b.HEAPF32[offset+2*i],b.HEAPF32[offset+2*i+1]);
    }
    for(let g=tank.GetParticleGroupList();b.getPointer(g);){
      const c=g.GetParticleCount(),start=offset+g.GetBufferIndex()*2,next=g.GetNext();
      const live=[];
      for(let i=0;i<c;i++){
        if(tank.GetParticleFlags(g.GetBufferIndex()+i)&b.b2_zombieParticle)continue;
        live.push(b.HEAPF32[start+i*2],b.HEAPF32[start+i*2+1]);
      }
      if(live.length)groups.push(live);
      forget(g);g=next;
    }
    forget(pos);return {bodies,particles,groups,links:links.map(({A,B,spec})=>{const a=things.indexOf(A),b=things.indexOf(B);return {...spec,a,b,angle:spec.type==='slider'?bodies[b][3]-bodies[a][3]:wrapAngle(spec.angle)};})};
  }
  function validate(data) {
    const {bodies,particles,groups}=data||{};
    const positions=a=>Array.isArray(a)&&a.length%2===0&&a.length<=LIMIT*2&&a.every(n=>finite(n,-2,18));
    if(!Array.isArray(bodies)||bodies.length>BODY_LIMIT || !bodies.every(a=>Array.isArray(a)&&a.length===9&&['wall','weight','float','wheel','gearSmall','gearLarge','motor'].includes(a[0])&&a.slice(1).every((v,i)=>i===3||i===4?finite(v,.05,12):finite(v,-150,150)))||
       !positions(particles)||!Array.isArray(groups)||groups.length>LIMIT||!groups.every(positions)||particles.length+groups.reduce((n,g)=>n+g.length,0)>LIMIT*2)throw Error('invalid workshop');
    return {bodies,particles,groups,links:validateLinks(data?.links,bodies)};
  }
  function restore(data){
    const {bodies,particles,groups,links:restoredLinks}=validate(data);
    reset();
    for(const [key,x,y,a,w,h,vx,vy,av] of bodies)block({key,x,y,a,w,h,vx,vy,av});
    for(const spec of restoredLinks)attach(spec);
    const d=new b.b2ParticleDef();
    for(let i=0;i<particles.length;i+=2){d.position.Set(particles[i],particles[i+1]);tank.CreateParticle(d);}
    forget(d.position);b.destroy(d);
    for(const g of groups)if(g.length)gel(0,0,g);
  }
  reset();
  return {
    reset,action,draw,example,release,snapshot,restore,validate,acceptWater,moveWater,
    cancelLink(){pending=null;},
    wheelSpeed(){let speed=0;for(const t of things)if(t.key==='wheel')speed=Math.max(speed,Math.abs(t.body.GetAngularVelocity()));return speed;},
    waterRoom(){return LIMIT-tank.GetParticleCount();},
    move(x,y){if(grab)grab.joint.SetTarget(vector(x,y));},
    advance(n=1){for(let i=0;i<n;i++)world.Step(1/60,6,2,2);},
    info(){return {particles:tank.GetParticleCount(),bodies:things.length,groups:tank.GetParticleGroupCount(),links:links.length};}
  };
}
