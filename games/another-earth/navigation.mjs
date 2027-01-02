export function zoomAt(view,x,y,factor,min,max){
  const scale=Math.max(min,Math.min(max,view.scale*factor));
  return {scale,x:x-(x-view.x)*scale/view.scale,y:y-(y-view.y)*scale/view.scale};
}
export function gestures(canvas,{pan,zoom,tap}){
  const points=new Map();
  let moved=false,start;
  const pair=()=>{
    const [a,b]=points.values();
    return [(a.x+b.x)/2,(a.y+b.y)/2,Math.hypot(a.x-b.x,a.y-b.y)];
  };
  canvas.onpointerdown=e=>{
    if(e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);
    if(!points.size){moved=false;start=e}
    else moved=true;
    points.set(e.pointerId,e);
  };
  canvas.onpointermove=e=>{
    const old=points.get(e.pointerId);
    if(!old)return;
    if(!moved&&Math.hypot(e.x-start.x,e.y-start.y)<7)return;
    moved=true;
    const before=points.size===2&&pair();
    points.set(e.pointerId,e);
    if(before){
      const [x,y,d]=pair();
      pan(x-before[0],y-before[1]);
      if(before[2]>1)zoom(x,y,d/before[2]);
    }else if(points.size===1)pan(e.x-old.x,e.y-old.y);
  };
  canvas.onpointerup=e=>{
    if(points.delete(e.pointerId)&&!moved&&Math.hypot(e.x-start.x,e.y-start.y)<7)tap(e.x,e.y);
  };
  canvas.onpointercancel=canvas.onlostpointercapture=e=>{points.delete(e.pointerId)};
  canvas.addEventListener("wheel",e=>{
    e.preventDefault();
    moved=true;
    zoom(e.clientX,e.clientY,Math.exp(-e.deltaY*.0015));
  },{passive:false});
}
