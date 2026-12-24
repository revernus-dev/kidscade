// Educational bridge: wheel rotation supplies a simulated copper terminal.
// No calibrated voltage, load torque or energy accounting is implied.
export const MIN_WHEEL_SPEED=.35;
export function tickGenerator(grid,workshop,route){
  if(!route?.open||!route.power||!workshop)return 'off';
  const {x,y}=route.power;
  if(grid.read(x,y)?.key!=='copper')return 'wire';
  const speed=workshop.wheelSpeed();
  if(!Number.isFinite(speed)||speed<MIN_WHEEL_SPEED)return 'still';
  return grid.energizeCopper(x,y)?'power':'wire';
}
