import * as THREE from "../../assets/vendor/three-r160/three.module.js";

// Cached orthographic city: one batched mesh for all building roofs and walls.
// Coordinates match the 2D simulation (map x, minus map y, elevation).
export function createCityRenderer(canvas, onLost, position, vehiclePose) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:false, powerPreference:"low-power"});
  renderer.setPixelRatio(1);
  renderer.setClearColor(0x171e23);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xf3f0df, 0x525e65, 1.25));
  const sun = new THREE.DirectionalLight(0xffefd4, 1.4);
  sun.position.set(-500, 600, 1100); scene.add(sun);
  const camera = new THREE.OrthographicCamera(-500,500,500,-500,.1,8000);
  let city=null,ground=null,texture=null,key="",ranges=[],lastRisk=null,previousState=null,dynamicKey="",crowd=null,capacity=0;
  const riskColors=[null,0xcc9a71,0xd66d62,0xe64b50].map(x=>x===null?null:new THREE.Color(x));
  const box=new THREE.BoxGeometry(1,1,1),ball=new THREE.SphereGeometry(1,8,6);
  const materials=Object.fromEntries(Object.entries({yellow:0xf8c04b,white:0xfff5dc,black:0x283238,glass:0x5aafc1,blue:0x51b9df}).map(([k,color])=>[k,new THREE.MeshLambertMaterial({color})]));
  function part(parent,material,x,y,z,sx,sy,sz){
    const m=new THREE.Mesh(box,materials[material]);m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m;
  }
  function truckModel(){
    const group=new THREE.Group();
    part(group,"white",0,0,2.7,8,4,4.3);part(group,"yellow",4.2,0,2.1,3.6,4.1,3.5);
    part(group,"glass",5.2,0,3.3,1.8,3.8,.9);part(group,"blue",0,0,5.1,3.5,1,.5);
    for(const x of [-2.5,3.4])for(const y of [-2.1,2.1])part(group,"black",x,y,1,1.9,.9,1.9);
    return {group};
  }
  function helicopterModel(){
    const group=new THREE.Group();
    part(group,"yellow",0,0,0,10,4.2,4.2);part(group,"glass",4,0,.4,3.2,4,3.2);
    part(group,"yellow",-8,0,.3,10,1.2,1.3);part(group,"black",-12.2,0,1.5,1,1.2,3.5);
    for(const y of [-2.8,2.8]){part(group,"black",0,y,-2.9,10,.6,.6);part(group,"black",0,y,-1.8,.7,.7,2.2);}
    const rotor=new THREE.Group();rotor.position.z=3;group.add(rotor);
    part(rotor,"black",0,0,0,23,.85,.34);part(rotor,"black",0,0,0,.85,23,.34);
    return {group,rotor};
  }
  const vehicles=Array.from({length:4},()=>({truck:truckModel(),helicopter:helicopterModel()}));
  for(const slot of vehicles)for(const model of Object.values(slot)){model.group.visible=false;scene.add(model.group)}
  const smokeMaterial=new THREE.MeshBasicMaterial({color:0x383638,transparent:true,opacity:.36,depthWrite:false});
  const smoke=new THREE.InstancedMesh(ball,smokeMaterial,36);smoke.count=0;smoke.frustumCulled=false;scene.add(smoke);
  const dummy=new THREE.Object3D();
  function updateSmoke(state,risk){
    let n=0;
    for(const b of risk?.hot||[])for(let j=0;j<3;j++){
      const progress=(state.time*.27+j/3)%1;
      dummy.position.set(b.x+Math.sin(b.id+j)*progress*7,-b.y+progress*5,b.height+3+progress*23);
      dummy.scale.setScalar(2.5+progress*4);dummy.updateMatrix();smoke.setMatrixAt(n++,dummy.matrix);
    }
    smoke.count=n;smoke.instanceMatrix.needsUpdate=true;
  }
  const pointMaterial=new THREE.ShaderMaterial({
    uniforms:{size:{value:3}},
    vertexShader:"attribute float infection; varying float infected; uniform float size; void main(){ infected=infection; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); gl_PointSize=clamp(size*(1.0+infection*.55),2.0,16.0); }",
    fragmentShader:"varying float infected; void main(){ float d=length(gl_PointCoord-vec2(.5)); if(d>.5)discard; vec3 c=mix(vec3(1.0,.97,.89),vec3(.52,1.0,.43),infected); float a=1.0-smoothstep(.20+(.10*(1.0-infected)),.5,d); gl_FragColor=vec4(c,a); }",
    transparent:true,depthTest:true,depthWrite:false
  });
  function ensureCrowd(total){
    if(crowd&&capacity>=total)return;
    if(crowd){scene.remove(crowd);crowd.geometry.dispose()}
    capacity=Math.max(1,total);
    const geo=new THREE.BufferGeometry();
    geo.setAttribute("position",new THREE.BufferAttribute(new Float32Array(capacity*3),3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute("infection",new THREE.BufferAttribute(new Float32Array(capacity),1).setUsage(THREE.DynamicDrawUsage));
    geo.setDrawRange(0,0);crowd=new THREE.Points(geo,pointMaterial);crowd.frustumCulled=false;scene.add(crowd);
  }
  function updateCrowd(state){
    ensureCrowd(state.agents.length);
    const pos=crowd.geometry.attributes.position,inf=crowd.geometry.attributes.infection;
    let n=0;
    for(const a of state.agents){if(a.kind!=="c"&&a.kind!=="z")continue;
      const p=position(state,a),offset=a.offset||0;
      if(p.x<0||p.x>1000||p.y<0||p.y>1000)continue;
      pos.setXYZ(n,p.x+offset,-p.y+offset,1.6);inf.setX(n,a.kind==="z"?1:0);n++;
    }
    crowd.geometry.setDrawRange(0,n);pos.needsUpdate=inf.needsUpdate=true;
  }
  function updateVehicles(state){
    for(let i=0;i<vehicles.length;i++){
      const slot=vehicles[i],v=state.vehicles[i];
      for(const [kind,model] of Object.entries(slot)){
        model.group.visible=!!v&&v.type===kind;if(!model.group.visible)continue;
        const pose=vehiclePose(state,v);model.group.position.set(pose.x,-pose.y,pose.elevation);
        model.group.rotation.z=pose.heading;if(model.rotor)model.rotor.rotation.z=state.time*18;
      }
    }
  }
  function updateRisk(risk){
    if(risk===lastRisk)return;
    if(city){
      const color=city.geometry.attributes.color;
      for(let i=0;i<ranges.length;i++){const r=ranges[i];if(!r)continue;
        const level=risk?.levels[i]||0,old=lastRisk?.levels[i]||0;if(level===old)continue;
        const c=riskColors[level]||r.base;
        for(let j=r.start;j<r.end;j++)color.setXYZ(j,c.r,c.g,c.b);
      }
      color.needsUpdate=true;
    }
    lastRisk=risk;
  }
  function clear() {
    if(city){scene.remove(city);city.geometry.dispose();city.material.dispose();city=null}
    if(ground){scene.remove(ground);ground.geometry.dispose();ground.material.dispose();ground=null}
    texture?.dispose();texture=null;ranges=[];lastRisk=null;previousState=null;dynamicKey="";
    if(crowd)crowd.geometry.setDrawRange(0,0);smoke.count=0;
    for(const slot of vehicles)for(const model of Object.values(slot))model.group.visible=false;
  }
  function load(map, source) {
    clear();key="";
    texture=new THREE.CanvasTexture(source);texture.colorSpace=THREE.SRGBColorSpace;
    texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
    ground=new THREE.Mesh(new THREE.PlaneGeometry(1000,1000),new THREE.MeshBasicMaterial({map:texture}));
    ground.position.set(500,-500,0);scene.add(ground);
    const positions=[],normals=[],colors=[];
    for(let i=0;i<map.buildings.length;i++){
      const polygon=map.buildings[i];
      if(polygon.length<3||polygon.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)))continue;
      if(polygon.every(p=>p.x<0)||polygon.every(p=>p.x>1000)||polygon.every(p=>p.y<0)||polygon.every(p=>p.y>1000))continue;
      const shape=new THREE.Shape();
      polygon.forEach((p,j)=>j?shape.lineTo(p.x,-p.y):shape.moveTo(p.x,-p.y));
      shape.closePath();
      const geom=new THREE.ExtrudeGeometry(shape,{depth:map.heights[i]||5,bevelEnabled:false,curveSegments:1});
      const ps=geom.attributes.position, ns=geom.attributes.normal;
      const color=new THREE.Color(i%7===0?0xb2ad9a:i%3===0?0x9fa39b:0xb8b6a7);
      ranges[i]={start:positions.length/3,end:positions.length/3+ps.count,base:color};
      for(let k=0;k<ps.count;k++){
        positions.push(ps.getX(k),ps.getY(k),ps.getZ(k));
        normals.push(ns.getX(k),ns.getY(k),ns.getZ(k));
        colors.push(color.r,color.g,color.b);
      }
      geom.dispose();
    }
    if(positions.length){
      const geo=new THREE.BufferGeometry();
      geo.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
      geo.setAttribute("normal",new THREE.Float32BufferAttribute(normals,3));
      geo.setAttribute("color",new THREE.Float32BufferAttribute(colors,3).setUsage(THREE.DynamicDrawUsage));
      city=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({vertexColors:true}));
      scene.add(city);
    }
  }
  function render(v, center, state, risk) {
    const next=[v.width,v.height,v.k,v.x,v.y,v.yaw,v.pitch].join(":");
    const tick=[state.time,state.cured,state.vehicles.length,state.phase].join(":");
    const changed=previousState!==state||dynamicKey!==tick||risk!==lastRisk;
    if(changed){
      updateRisk(risk);updateCrowd(state);updateVehicles(state);updateSmoke(state,risk);
      previousState=state;dynamicKey=tick;
    }
    if(next===key&&!changed)return;
    if(next!==key){
    if(canvas.width!==v.width||canvas.height!==v.height)renderer.setSize(v.width,v.height,false);
    key=next;
    pointMaterial.uniforms.size.value=Math.max(2.2,Math.min(10,v.k*3.0));
    const halfW=v.width/(2*v.k),halfH=v.height/(2*v.k);
    camera.left=-halfW;camera.right=halfW;camera.top=halfH;camera.bottom=-halfH;
    camera.updateProjectionMatrix();
    const c=Math.cos(v.yaw),s=Math.sin(v.yaw),f=Math.cos(v.pitch),p=Math.sin(v.pitch),distance=3000;
    camera.position.set(center.x-s*p*distance,-center.y-c*p*distance,f*distance);
    camera.up.set(s*f,c*f,p);
    camera.lookAt(center.x,-center.y,0);
    }
    renderer.render(scene,camera);
  }
  canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();onLost()});
  return {load,render,dispose(){clear();if(crowd)crowd.geometry.dispose();pointMaterial.dispose();box.dispose();ball.dispose();smokeMaterial.dispose();for(const material of Object.values(materials))material.dispose();renderer.dispose()}};
}
