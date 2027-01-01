(function(){
  'use strict';
  const delay=1.85, radius=4;
  function aim(s,p){
    const travel=s.speed*delay;
    s.volley={x:p.x+Math.sin(s.heading)*travel,z:p.z-Math.cos(s.heading)*travel,left:delay};
  }
  function advance(s,p,dt,alive){
    if(!alive){delete s.volley;return}
    const v=s.volley;
    if(!v || (v.left-=dt)>0)return;
    delete s.volley;
    return Math.hypot(p.x-v.x,p.z-v.z)<=radius?'hit':'avoid';
  }
  if(typeof module!=='undefined'&&module.exports){module.exports={aim,advance};return}
  const B=window.__byeokrandoBridge;
  if(!B?.sea)return;
  const sea=B.sea, hud=document.getElementById('combatHUD');
  const warning=document.createElement('div');
  warning.id='volleyHint';
  warning.style.cssText='text-align:center;color:#ffdc92;font:bold 14px system-ui;margin-top:4px';
  hud.append(warning);
  const css=document.createElement('style');
  css.textContent=`#combatHUD{box-sizing:border-box;pointer-events:none}
    #combatHUD.danger{border-color:#ff9257;background:#461e13f2}
    @media(max-height:480px){#combatHUD{top:58px;width:310px}#combatHint{display:none}}
    @media(max-width:520px){#combatHUD{width:94vw}}`;
  document.head.append(css);

  // One reusable point buffer. Leave foam in world space as the ship turns.
  const count=240, xyz=new Float32Array(count*3), age=new Float32Array(count);
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.BufferAttribute(xyz,3));
  const foam=new THREE.Points(geometry,new THREE.PointsMaterial({
    color:0xc3fff9,transparent:true,opacity:.66,size:.32,depthWrite:false
  }));
  foam.frustumCulled=false;
  const ring=new THREE.Mesh(new THREE.RingGeometry(radius-.32,radius,64),
    new THREE.MeshBasicMaterial({color:0xff632c,transparent:true,opacity:.94,side:THREE.DoubleSide,depthWrite:false}));
  ring.rotation.x=-Math.PI/2;
  let trip,cursor,budget;
  function wake(s,p,dt,t){
    budget+=dt*Math.min(100,s.speed*8);
    const sin=Math.sin(s.heading),cos=Math.cos(s.heading);
    while(budget>=1){
      budget--;
      const i=cursor++%count, side=(i%2?1:-1)*(1.3+Math.random()*1.3);
      xyz[3*i]=p.x-5*sin+side*cos;
      xyz[3*i+2]=p.z+5*cos+side*sin;
      age[i]=1.4+Math.random();
    }
    for(let i=0;i<count;i++){
      const j=i*3;
      xyz[j+1]=(age[i]-=dt)>0?sea.wave(xyz[j],xyz[j+2],t)+.26:-40;
    }
    geometry.attributes.position.needsUpdate=true;
  }
  function frame(s,dt,t,attack){
    if(trip!==s){
      trip=s;cursor=budget=0;age.fill(0);
      // The ocean plane follows the camera. Anchor its waves to world coordinates.
      const material=sea.water().material;
      material.vertexShader=`
        uniform float time;
        varying float h;
        varying vec2 seaPos;
        void main(){
          vec4 world=modelMatrix*vec4(position,1.);
          seaPos=world.xz;
          h=sin(world.x*.058+time*1.6)*.55+sin(world.z*.039+time*.95)*.72
            +sin((world.x+world.z)*.023+time*.64)*.32;
          world.y+=h;
          gl_Position=projectionMatrix*viewMatrix*world;
        }`;
      material.fragmentShader=`
        uniform float time;
        varying float h;
        varying vec2 seaPos;
        void main(){
          float ripple=sin(seaPos.y*2.1+sin(seaPos.x*.77+time)+time*1.8);
          float gleam=smoothstep(.78,1.4,h)*smoothstep(.15,.95,ripple);
          vec3 sea=mix(vec3(.018,.135,.21),vec3(.09,.51,.56),smoothstep(-1.5,1.6,h));
          gl_FragColor=vec4(sea+vec3(.35,.39,.36)*gleam,1.);
        }`;
      material.needsUpdate=true;
      sea.group().add(foam,ring);
    }
    const p=sea.ship().position,enemy=sea.enemy();
    wake(s,p,dt,t);
    const result=advance(s,p,dt,!!enemy);
    if(result==='hit')attack();
    if(result==='avoid')B.exchange.toast('화살을 피했어요!');
    ring.visible=!!s.volley;
    hud.classList.toggle('danger',!!s.volley);
    if(!enemy)return;
    const v=s.volley;
    if(v){
      ring.position.set(v.x,sea.wave(v.x,v.z,t)+.65,v.z);
      ring.material.opacity=.75+.23*Math.cos(v.left*14);
      warning.textContent='화살 '+v.left.toFixed(1)+'초 · 좌우로 꺾거나 속도를 바꿔요';
    }else{
      const dx=enemy.position.x-p.x,dz=enemy.position.z-p.z;
      const side=dx*Math.cos(s.heading)+dz*Math.sin(s.heading);
      const bearing=Math.abs(side)>4?(side>0?'오른쪽':'왼쪽'):(dx*Math.sin(s.heading)-dz*Math.cos(s.heading)>0?'앞쪽':'뒤쪽');
      warning.textContent=bearing+' '+Math.round(Math.hypot(dx,dz))+'m · '+(s.enemyAI==='ram'?'충각 돌진! 옆으로 피하세요':performance.now()-s.lastShot<650?'재장전 중':'불화살 준비');
    }
  }
  sea.install(aim,frame);
})();
