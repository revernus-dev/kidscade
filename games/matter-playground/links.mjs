// Save-compatible joint geometry and bounded import validation.
export const LINK_LIMIT=100;
export const GEAR_RADII=Object.freeze({wheel:1.12,gearSmall:.65,gearLarge:1.3,motor:.65});
export const gearRadius=key=>Object.hasOwn(GEAR_RADII,key)?GEAR_RADII[key]:0;
export const wrapAngle=a=>Math.atan2(Math.sin(a),Math.cos(a));
function localPoint(x,y,body){
  const dx=x-body[1],dy=y-body[2],a=body[3],cos=Math.cos(a),sin=Math.sin(a);
  return [dx*cos+dy*sin,-dx*sin+dy*cos];
}
export function worldPoint(x,y,body){
  const a=body[3],cos=Math.cos(a),sin=Math.sin(a);
  return [body[1]+x*cos-y*sin,body[2]+x*sin+y*cos];
}
export function makeLink(type,a,b,bodies){
  if(!['hinge','spring','rod','slider','gear'].includes(type)||a===b||!bodies[a]||!bodies[b]||(bodies[a][0]==='wall'&&bodies[b][0]==='wall'))return null;
  const A=bodies[a],B=bodies[b],length=Math.hypot(A[1]-B[1],A[2]-B[2]);
  if(length<.15||length>20)return null;
  if(type==='gear'&&(!gearRadius(A[0])||!gearRadius(B[0])))return null;
  const x=(A[1]+B[1])/2,y=(A[2]+B[2])/2;
  const [ax,ay]=['hinge','slider'].includes(type)?localPoint(x,y,A):[0,0];
  const [bx,by]=['hinge','slider'].includes(type)?localPoint(x,y,B):[0,0];
  const spec={type,a,b,ax,ay,bx,by,length,angle:B[3]-A[3]};
  if(type==='slider'){
    const [ux,uy]=localPoint(B[1],B[2],A);spec.ux=ux/length;spec.uy=uy/length;
  }
  if(type==='gear')spec.ratio=gearRadius(B[0])/gearRadius(A[0]);
  return spec;
}
export function validateLinks(links,bodies){
  if(links===undefined)return [];
  if(!Array.isArray(links)||links.length>LINK_LIMIT)throw Error('invalid links');
  const pairs=new Set(),gearGroups=new Map();
  const root=i=>{while(gearGroups.has(i))i=gearGroups.get(i);return i;};
  for(const l of links){
    if(!l||!['hinge','spring','rod','slider','gear'].includes(l.type)||!Number.isInteger(l.a)||!Number.isInteger(l.b)||l.a===l.b||!bodies[l.a]||!bodies[l.b]||(bodies[l.a][0]==='wall'&&bodies[l.b][0]==='wall')||
       ![l.ax,l.ay,l.bx,l.by].every(v=>Number.isFinite(v)&&Math.abs(v)<=20)||!Number.isFinite(l.length)||l.length<.15||l.length>20||!Number.isFinite(l.angle)||Math.abs(l.angle)>300)throw Error('invalid links');
    if(l.type==='slider'&&(!Number.isFinite(l.ux)||!Number.isFinite(l.uy)||Math.abs(Math.hypot(l.ux,l.uy)-1)>1e-6))throw Error('invalid slider axis');
    if(l.type==='gear'){
      const ar=gearRadius(bodies[l.a][0]),br=gearRadius(bodies[l.b][0]);
      if(!ar||!br||!Number.isFinite(l.ratio)||Math.abs(l.ratio-br/ar)>1e-8)throw Error('invalid gear ratio');
      const a=root(l.a),b=root(l.b);if(a===b)throw Error('gear cycle');gearGroups.set(a,b);
    }
    const key=[l.a,l.b].sort((a,b)=>a-b).join(':');
    if(pairs.has(key))throw Error('duplicate link');
    pairs.add(key);
  }
  return links;
}
