const LANDSCAPE = {width:1000,height:520};
export const overview = Object.freeze({scale:1,x:0,y:0});
export const majorEvent = event => event?.kind === "independence" || event?.kind === "annexation";

export function transferredRegions(before,after,event) {
  if (!majorEvent(event) || !before) return [];
  return after.owner.flatMap((owner,i) =>
    owner === event.nation && before.owner[i] === event.other ? [i] : []);
}

export function projectInView([x,y],view) {
  return [x*view.scale+view.x,y*view.scale+view.y];
}

export function focusView(regions,polygons,frame) {
  const vertices=regions.flatMap(i=>polygons[i]??[]);
  if (!vertices.length) return overview;
  const [left,top,width,height]=frame;
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  const xs=vertices.map(([x])=>clamp(x,left,left+width));
  const ys=vertices.map(([,y])=>clamp(y,top,top+height));
  const minX=Math.min(...xs),maxX=Math.max(...xs);
  const minY=Math.min(...ys),maxY=Math.max(...ys);
  const scale=Math.max(1,Math.min(3.5,LANDSCAPE.width*.52/Math.max(1,maxX-minX),LANDSCAPE.height*.46/Math.max(1,maxY-minY)));
  // Show enough of the surrounding map without inventing ocean outside the scenario.
  const offset=(low,high,origin,span,size,center,edge)=>{
    const ideal=size*center-(low+high)*scale/2;
    const frameMin=size*(1-edge)-(origin+span)*scale,frameMax=size*edge-origin*scale;
    const withContext=frameMin<=frameMax?clamp(ideal,frameMin,frameMax):ideal;
    return clamp(withContext,size*.08-low*scale,size*.92-high*scale);
  };
  return {scale,x:offset(minX,maxX,left,width,LANDSCAPE.width,.50,.22),
    y:offset(minY,maxY,top,height,LANDSCAPE.height,.55,.18)};
}

export function outerEdges(regions,polygons) {
  const open=new Map();
  // The Voronoi clips can compute identical vertices with tiny rounding differences.
  const key=point=>point.map(n=>Math.round(n*10000)).join(",");
  for (const region of regions) {
    const polygon=polygons[region]??[];
    polygon.forEach((a,i)=>{
      const b=polygon[(i+1)%polygon.length],id=[key(a),key(b)].sort().join(":");
      if (key(a)===key(b)) return;
      if (open.has(id)) open.delete(id);
      else open.set(id,[a,b]);
    });
  }
  return [...open.values()];
}
