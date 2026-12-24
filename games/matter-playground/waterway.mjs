const PACKET=9;
const validPoint=(p,w,h)=>p!==null&&typeof p==='object'&&Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.x>=0&&p.x<w&&p.y>=0&&p.y<h;

export function validRoute(route,w,h){
  return route && ['intake','outlet'].every(k=>validPoint(route[k],w,h))&&typeof route.open==='boolean'&&
    (route.direction===undefined||['forward','reverse'].includes(route.direction))&&
    (route.power==null||validPoint(route.power,w,h))&&
    (route.pump==null||validPoint(route.pump,w,h))&&
    (route.pumpOn===undefined||typeof route.pumpOn==='boolean');
}

export function pumpState(grid,route){
  if(!route.pump)return 'manual';
  if(route.pumpOn!==true)return 'switch-off';
  const terminal=grid.read(route.pump.x,route.pump.y);
  if(terminal?.key!=='copper')return 'no-wire';
  return Number.isFinite(terminal.charge)&&terminal.charge>0?'powered':'no-power';
}

export function returnCells(grid,x,y,n){
  const cells=[];
  for(let dy=-3;dy<=3&&cells.length<n;dy++)for(let dx=0;dx<=12&&cells.length<n;dx++){
    for(const k of dx?[x-dx,x+dx]:[x]){
      if(grid.read(k,y+dy)?.id===0)cells.push([k,y+dy]);
      if(cells.length===n)break;
    }
  }
  return cells;
}

// Only ordinary water is exchanged. The receiver commits a full packet first.
export function tickWaterway(grid,workshop,route){
  if(!route.open||!route.intake||!route.outlet||!workshop)return 'closed';
  const pump=pumpState(grid,route);
  if(pump!=='manual'&&pump!=='powered')return pump;
  if(route.direction==='reverse'){
    const cells=returnCells(grid,route.intake.x,route.intake.y,PACKET);
    if(cells.length<PACKET)return 'full';
    return workshop.moveWater(route.outlet.x/18,route.outlet.y/18,PACKET,()=>{
      for(const [x,y] of cells)grid.seedRect('water',x,y,1,1);
      return true;
    })?'flow':'empty';
  }
  if(workshop.waterRoom()<PACKET)return 'full';
  return grid.moveWater(route.intake.x,route.intake.y,PACKET,
    ()=>workshop.acceptWater(route.outlet.x/18,route.outlet.y/18,PACKET))
    ? 'flow' : 'empty';
}

export const rainRoute=()=>({intake:{x:171,y:149},outlet:{x:157,y:30},open:false});
export function seedRainBasin(grid){
  const put=(...args)=>grid.seedRect(...args);
  // Gutters lean into a catch basin. A little standing water makes the
  // example playable immediately; the overhead cloud can keep replenishing it.
  for(let x=38;x<114;x++)put('wall',x,84+Math.floor((x-38)*.44),3,3);
  for(let x=196;x<253;x++)put('wall',x,117-Math.floor((x-196)*.38),3,3);
  put('wall',113,117,3,39);put('wall',194,117,3,39);put('wall',113,153,84,3);
  put('water',120,137,70,16);put('cloud',57,25,165,5);
}
