(function(){
  'use strict';
  // length, beam, mast stations (fraction of length)
  const designs={
    coastal:[13,5,[-.08]],swift:[16,4.3,[-.22,.13]],
    haedong:[17,6,[-.21,.12]],grand:[21,7,[-.29,-.015,.22]]
  };
  function beamAt(u){
    return Math.pow(Math.max(0,1-u*u),.56)*(1+.12*u);
  }
  // Fit the endpoints with a margin for rigging and controls.
  function framing(dx,dz,yaw,aspect){
    const x=Math.abs(dx*Math.cos(yaw)-dz*Math.sin(yaw))/2;
    const z=Math.abs(dx*Math.sin(yaw)+dz*Math.cos(yaw))/2;
    return Math.max(39,z*.8+Math.max((x+9)/(.33*aspect),(z*.59+8)/.25));
  }
  if(typeof module!=='undefined'&&module.exports){module.exports={designs,beamAt,framing};return}
  const B=window.__byeokrandoBridge,T=window.THREE;
  if(!B?.fleetView||!T)return;
  const sea=B.sea,cache=new Map();
  function make(type='coastal',enemy=false){
    if(!designs[type])return null;
    const key=enemy?'pirate':type;
    if(cache.has(key))return cache.get(key).clone();
    const [L,W,masts]=designs[type],g=new T.Group();
    const wood=0x743822,dark=0x381d19,gold=0xf2ad48,trim=enemy?0xa92c1b:0x11615e;
    const pos=[],colors=[],v=(...a)=>new T.Vector3(...a);
    // Bake static fittings into one coloured mesh shared by each ship class.
    function quad(a,b,c,d,hex){
      const normal=v(...b).sub(v(...a)).cross(v(...d).sub(v(...a))).normalize();
      const light=.62+.30*Math.abs(normal.y)+.12*Math.abs(normal.x);
      const col=new T.Color(hex).multiplyScalar(light);
      for(const p of [a,b,c,a,c,d]){pos.push(...p);colors.push(col.r,col.g,col.b)}
    }
    function box(x,y,z,w,h,l,color){
      const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[x+i*w/2,y+h/2,z+j*l/2]);
      const low=corners.map(([a,b,c])=>[a,b-h,c]);
      quad(...corners,color);quad(...low,color);
      for(let i=0;i<4;i++){const j=(i+1)%4;quad(low[i],low[j],corners[j],corners[i],color)}
    }
    function rod(a,b,r,color){
      const dir=v(...b).sub(v(...a)).normalize();
      const n=dir.clone().cross(Math.abs(dir.y)>.9?v(1,0,0):v(0,1,0)).normalize().multiplyScalar(r);
      const m=dir.clone().cross(n);
      const edge=(p,i)=>v(...p).addScaledVector(n,Math.cos(i*Math.PI/2)).addScaledVector(m,Math.sin(i*Math.PI/2)).toArray();
      for(let i=0;i<4;i++)quad(edge(a,i),edge(a,i+1),edge(b,i+1),edge(b,i),color);
    }
    const bands=[[-2,.28,dark],[-.65,.76,0x542623],[.05,.92,wood],[.48,.97,0x94502c],[.86,1,dark],[1,1,trim],[1.36,1,gold],[1.48,1,wood]];
    const hull=(u,k,side)=>[side*beamAt(u)*W*.5*bands[k][1],bands[k][0]+Math.pow(u,4)*1.1,u*L*.5];
    for(let i=0;i<18;i++){
      const a=i/9-1,b=(i+1)/9-1;
      for(const side of [-1,1]){
        const at=(u,k)=>hull(u,k,side);
        for(let k=0;k<7;k++)quad(at(a,k),at(b,k),at(b,k+1),at(a,k+1),bands[k][2]);
        const top=u=>{const p=at(u,7);p[1]+=.55;return p};
        rod(top(a),top(b),.085,wood);
        if(i%2===0)rod(at(a,7),top(a),.08,gold);
      }
      quad(hull(a,7,-1),hull(b,7,-1),hull(b,7,1),hull(a,7,1),i%2?0xcf8b4b:0xbf7842);
    }
    const stern=L*.32;
    for(let level=0;level<(type==='grand'?2:1);level++){
      const y=1.58+level*1.58,w=W*(.62-level*.13);
      box(0,y+.72,stern,w,1.44,2.1,wood);
      for(let i=-1;i<=1;i++)box(i*w*.28,y+.83,stern+1.06,w*.21,.65,.08,0xffbf58);
      for(const side of [-1,1]){
        const roof=(u,j)=>[side*u*w*.69,y+2.02-.64*u+.29*u**4,stern+j*1.48];
        for(let i=0;i<5;i++)quad(roof(i/5,-1),roof(i/5,1),roof((i+1)/5,1),roof((i+1)/5,-1),i===4?trim:0x203541);
        rod(roof(1,-1),roof(1,1),.08,gold);
      }
    }
    for(const sign of [-1,1]){
      for(let i=0;i<3;i++)box(sign*W*.28,1.87,-L*.23+i*.83,.7,.74,.75,i%2?0xaf5025:0xe4a858);
      const x=sign*W*.32;
      box(x,2,.55,.47,.93,.43,enemy?dark:trim);
      box(x,2.65,.55,.38,.38,.38,0xe6a362);
      box(x,2.9,.55,.58,.13,.58,dark);
    }
    masts.forEach((station,i)=>{
      const z=station*L,H=(type==='swift'?12:10)+(type==='grand'?3:0)-(masts.length>1&&i===0?1.5:0);
      const width=W*(type==='swift'?1.65:1.37);
      rod([0,1.4,z],[0,H+1,z],.155,dark);
      for(const sign of [-1,1])rod([0,H,z],[sign*W*.41,1.7,z+1.4],.04,dark);
      function cloth(u,t){
        const x=u*width*.5*(1-.29*t);
        return [x,3.3+t*(H-3.3)+u*.53*t+.28*u*u,z-x*.34-1.5*(1-u*u)*Math.sin(t*2.6+.3)];
      }
      for(let j=0;j<6;j++){
        const a=j/6,b=(j+1)/6;
        for(let k=0;k<8;k++){
          const u=k/4-1,r=u+.25;
          quad(cloth(u,a),cloth(r,a),cloth(r,b),cloth(u,b),enemy?(j%2?0x8b2015:0xb2311c):j===0?trim:j%2?0xffdf9a:0xffedbc);
          rod(cloth(u,a),cloth(r,a),.057,wood);
        }
      }
      rod(cloth(-1,1),cloth(1,1),.085,dark);
      const pennant=new T.Mesh(new T.PlaneGeometry(2.8,.79,8,1),new T.MeshBasicMaterial({color:enemy?0x29121a:0xde3b1d,side:T.DoubleSide}));
      pennant.position.set(1.4,H+.55,z);pennant.name='flag';g.add(pennant);
    });
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geo.computeVertexNormals();
    g.add(new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})));
    cache.set(key,g);return g.clone();
  }
  const $=id=>document.getElementById(id),actions=$('sailActions');
  const style=document.createElement('style');
  style.textContent=`
  body.atSea :is(#locationTitle,#rankBadge,#goalStrip,#shipPanel,#objective,#navHUD,#courseGuide,#datePill,#topbar .hideSmall,#topbar .brand){display:none!important}
  body.atSea #topbar{display:flex;gap:6px;padding:4px 10px;height:52px;background:#102731ed;border-bottom:1px solid #ceab68}
  body.atSea #topbar .topBtn{min-height:40px;padding:5px 10px;font-size:13px;white-space:nowrap}
  body.atSea #topbar .topBtn:not(#mapBtn,#seaMenu){display:none}
  #seaMenu,#passage{display:none}
  body.atSea #seaMenu,body.atSea #passage{display:block}
  body.atSea.menuOpen #topbar .topBtn{display:block}
  body.atSea.menuOpen #topbar{flex-wrap:wrap;height:auto}
  body.atSea.menuOpen #passage{display:none}
  #passage{color:#ffe1a7;font:bold 15px system-ui;white-space:nowrap}
  #passage span{color:#d0f4eb;font-size:13px;margin-left:18px}
  body.atSea #combatHUD{top:65px;background:#102731ee;border:1px solid #dba968;border-radius:12px;padding:9px 14px;width:min(390px,94vw)}
  body.atSea #combatHUD.danger{background:#55211dec}
  body.atSea #combatHint{display:none}
  body.atSea .combatTop{font-size:13px}
  body.atSea #sailActions{bottom:22px;width:96vw;max-width:1150px;gap:6px;flex-wrap:nowrap;pointer-events:none}
  body.atSea #sailActions button{pointer-events:auto;background:#102731ec;border:1px solid #dfc38b;border-radius:14px;width:65px;height:57px;font-size:14px}
  body.atSea #sailActions button.held{background:#ae4524}
  body.atSea #sailActions button:nth-child(5){margin-left:auto}
  body.atSea #sailActions button:nth-child(6){background:#94351d}
  @media(pointer:coarse){body.atSea #sailActions small{display:none}}
  @media(max-width:750px){
    body.atSea #sailActions{display:grid!important;grid-template-columns:repeat(2,52px) 1fr repeat(2,52px);gap:5px}
    body.atSea #sailActions button{height:46px;width:52px;font-size:13px}
    #sailActions button:nth-child(3),#sailActions button:nth-child(7){grid-column:1}
    #sailActions button:nth-child(3),#sailActions button:nth-child(4){grid-row:2}
    #sailActions button:nth-child(5),#sailActions button:nth-child(7){grid-column:4}
    #sailActions button:nth-child(6),#sailActions button:nth-child(8){grid-column:5}
    body.atSea #topbar .pill{display:none}
    #passage{font-size:13px}#passage span{display:block;font-size:12px;margin:1px 0}
    body.atSea #topbar{padding:4px}
  }
  @media(max-height:490px){
    body.atSea #combatHUD{top:54px;padding:4px 10px;width:300px}
    body.atSea #sailActions{bottom:6px}
    body.atSea #volleyHint{font-size:12px!important}
  }`;
  document.head.append(style);
  const menu=document.createElement('button'),info=document.createElement('div');
  menu.id='seaMenu';menu.className='topBtn';menu.textContent='메뉴';
  info.id='passage';
  $('topbar').prepend(info);$('topbar').append(menu);
  function expand(open){
    document.body.classList.toggle('menuOpen',open);
    menu.textContent=open?'닫기':'메뉴';
    menu.setAttribute('aria-expanded',open);
  }
  menu.onclick=()=>expand(!document.body.classList.contains('menuOpen'));
  $('topbar').addEventListener('click',e=>{if(e.target!==menu)expand(false)});
  new MutationObserver(()=>{
    const active=actions.style.display==='flex';
    document.body.classList.toggle('atSea',active);
    if(!active)expand(false);
  }).observe(actions,{attributes:true,attributeFilter:['style']});
  let last,lastEnemy,lastPortrait,range=40,angle=.57,prev='';
  const focus=new T.Vector3(),target=new T.Vector3();
  function animate(ship,t){
    for(const flag of ship.children){
      if(flag.name!=='flag')continue;
      const attr=flag.geometry.attributes.position;
      for(let i=0;i<attr.count;i++){
        const u=(attr.getX(i)+1.4)/2.8;
        attr.setZ(i,u*.32*Math.sin(t*5-u*7));
      }
      attr.needsUpdate=true;
    }
  }
  function view(s,dt,t){
    const own=sea.ship(),enemy=sea.enemy(),camera=B.getCamera(),p=own.position;
    own.rotation.y=-s.heading;
    animate(own,t);
    if(enemy){
      enemy.rotation.y=Math.atan2(enemy.position.x-p.x,enemy.position.z-p.z);
      animate(enemy,t);
    }
    const mix=1-Math.exp(-dt*4),portrait=camera.aspect<.9;
    const dx=enemy?enemy.position.x-p.x:0,dz=enemy?enemy.position.z-p.z:0;
    const yaw=.62-s.heading;
    const desired=enemy&&portrait?Math.atan2(-dx,-dz)+.12:yaw;
    target.copy(p);
    if(enemy)target.lerp(enemy.position,.5);
    else{target.x+=Math.sin(s.heading)*3;target.z-=Math.cos(s.heading)*3}
    target.y+=3.6;
    if(last!==s){
      last=s;focus.copy(target);angle=desired;range=40;
      // High overhead shots otherwise pass through the low cloud meshes.
      for(const child of sea.group().children){
        if(child.geometry?.type==='SphereGeometry'&&child.position.y>=42&&child.material.transparent)child.visible=false;
      }
    }
    if(lastEnemy!==enemy||lastPortrait!==portrait){
      lastEnemy=enemy;lastPortrait=portrait;
      if(enemy){focus.copy(target);angle=desired}
    }
    angle+=Math.atan2(Math.sin(desired-angle),Math.cos(desired-angle))*mix;
    focus.lerp(target,mix);
    let fit=enemy?framing(dx,dz,angle,camera.aspect):Math.max(36,18/camera.aspect);
    if(enemy){
      // Include the predicted strike even when turning across a narrow screen.
      const lead=s.volley||{x:p.x+Math.sin(s.heading)*s.speed*1.85,z:p.z-Math.cos(s.heading)*s.speed*1.85};
      const lx=lead.x-focus.x,lz=lead.z-focus.z;
      const side=Math.abs(lx*Math.cos(angle)-lz*Math.sin(angle));
      const depth=lx*Math.sin(angle)+lz*Math.cos(angle);
      fit=Math.max(fit,.78*depth+Math.max((side+4)/(.36*camera.aspect),(.63*Math.abs(depth)+6)/.26));
    }
    range=fit>range?fit:range+(fit-range)*mix;
    const tilt=enemy ? .68 : .47;
    camera.position.set(Math.sin(angle)*Math.cos(tilt),Math.sin(tilt),Math.cos(angle)*Math.cos(tilt)).multiplyScalar(range).add(focus);
    camera.lookAt(focus);
    const turn=Math.atan2(-Math.sin(s.heading),Math.cos(s.heading));
    const arrow=B.getState().settings.guide?(Math.abs(turn)<.31?' ↑':turn>0?' ↱':' ↰'):'';
    if($('eventCard').style.display==='block'&&$('eventTitle').textContent==='해적선 접근'){
      $('eventText').textContent='붉은 돛이 해적선이에요. 불화살로 공격하고, 주황색 원이 나타나면 방향을 꺾어 피하세요.';
    }
    const label=B.getPorts()[s.destination].name+' '+Math.round(s.progress*100)+'%'+arrow+' · '+$('speedText').textContent+
      '<span>선체 '+$('hullVal').textContent+'　돛 '+$('sailVal').textContent+'</span>';
    if(label!==prev){info.innerHTML=label;prev=label}
  }
  B.fleetView.install(make,view);
})();
