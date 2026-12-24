const CityCamera = (function camera(){
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 function view(width,height,zoom,panX,panY,yaw=0,pitch=0){
  const k=Math.max(width,height)/1000*zoom, c=Math.cos(yaw),s=Math.sin(yaw),f=Math.cos(pitch);
  const a=k*c,b=-k*s*f,d=k*c*f,cc=k*s;
  return {k,a,b,c:cc,d,x:width/2+panX-500*(a+cc),y:height/2+panY-500*(b+d),yaw,pitch,width,height};
 }
 function project(v,p){return {x:v.a*p.x+v.c*p.y+v.x,y:v.b*p.x+v.d*p.y+v.y}}
 function unproject(v,p){const x=p.x-v.x,y=p.y-v.y,det=v.a*v.d-v.b*v.c;return {x:(v.d*x-v.c*y)/det,y:(v.a*y-v.b*x)/det}}
 function anchorPan(v,anchor,screen){const p=project(v,anchor);return {x:screen.x-p.x,y:screen.y-p.y}}
 function limits(v){return {x:Math.max(0,(1000*(Math.abs(v.a)+Math.abs(v.c))-v.width)/2),y:Math.max(0,(1000*(Math.abs(v.b)+Math.abs(v.d))-v.height)/2)}}
 function height(tags,id){const explicit=parseFloat(tags.height),levels=Number(tags["building:levels"]);const h=Number.isFinite(explicit)&&explicit>0?explicit*.53:Number.isFinite(levels)&&levels>0?levels*1.65:tags.building==="apartments"?15:tags.building==="industrial"?7:3.8+Math.abs(id||0)%5*.65;return clamp(h,2.5,85)}
 return {view,project,unproject,anchorPan,limits,height};
})();
if(typeof module !== 'undefined') module.exports=CityCamera;
