export function stage(battle,year,month){
  const left=(battle.year-year)*12-month;
  return left>36?"집결":left>12?"진군":battle.sea?"해전":battle.siege?"공성전":"교전";
}
export function armies(ctx,battle,points,year,month,color){
  const [x,y]=points[battle.a],[u,v]=points[battle.b];
  const t=(year%4)*12+month,p=Math.min(1,Math.max(0,(t-12)/24));
  ctx.save();
  ctx.lineWidth=3;ctx.strokeStyle="#782d25";ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
  ctx.setLineDash([5,4]);ctx.strokeStyle="#ffe097";ctx.lineWidth=2;ctx.stroke();ctx.setLineDash([]);
  const angle=Math.atan2(v-y,u-x);
  const close=ctx.canvas.width>680&&Math.hypot(x-u,y-v)>85;
  if(t>=36){
    const cx=x+(u-x)*.73,cy=y+(v-y)*.73;
    ctx.fillStyle="#f6b2594d";ctx.strokeStyle="#ffe5a2";
    ctx.beginPath();ctx.arc(cx,cy,close?33:17,0,2*Math.PI);ctx.fill();ctx.stroke();
  }
  for(const side of [1,-1]){
    const f=side>0?p*.6:1-p*.14;
    const offset=Math.max(0,(close?56:32)-Math.hypot(u-x,v-y)*.26)/2;
    ctx.save();
    ctx.translate(x+(u-x)*f-side*offset*Math.cos(angle),y+(v-y)*f-side*offset*Math.sin(angle));
    if(t>=36)ctx.translate(-side*3*Math.sin(t*4),0);
    const size=close?1.75:1.2;
    ctx.scale(size,size);
    ctx.fillStyle="#1a1c2e6e";
    ctx.beginPath();ctx.ellipse(0,5,14,4,0,0,Math.PI*2);ctx.fill();
    if(side===-1&&battle.siege){
      ctx.fillStyle="#403f4d";ctx.fillRect(-15,-12,30,17);
      ctx.fillStyle="#ddc79c";
      for(let n=-14;n<14;n+=6)ctx.fillRect(n,-15,4,8);
    }
    const flag=color(side>0?battle.attacker:battle.defender);
    ctx.fillStyle="#302532";ctx.fillRect(-1,-29,2,30);
    ctx.strokeStyle="#302532";ctx.fillStyle=flag;
    ctx.beginPath();ctx.moveTo(0,-30);ctx.lineTo(-side*15,-26);ctx.lineTo(0,-21);ctx.closePath();ctx.fill();ctx.stroke();
    for(let i=-1;i<=1;i++){
      ctx.save();ctx.translate(i*7,Math.round(Math.sin(t*4+i)*1.3));
      if(battle.sea){
        ctx.fillStyle="#fff4c5";ctx.fillRect(-2,-10,5,9);ctx.fillStyle="#693d29";ctx.fillRect(-4,0,9,4);
      }else{
        ctx.fillStyle="#242633";ctx.fillRect(-3,-9,7,13);
        ctx.fillStyle="#f2cf9e";ctx.fillRect(-2,-7,5,3);ctx.fillStyle=flag;ctx.fillRect(-2,-3,5,5);
        ctx.fillStyle="#cddae1";ctx.fillRect(-3,-11,7,4);
      }
      ctx.restore();
    }
    if(close){
      ctx.scale(1/size,1/size);
      if(Math.abs(Math.sin(angle))>.6)ctx.translate(side*52,-27);
      const label=side>0?"공격":"수비";
      ctx.fillStyle="#13202c";ctx.fillRect(-19,13,38,19);
      ctx.font="bold 12px system-ui";ctx.textAlign="center";
      ctx.fillStyle=side>0?"#ffbc94":"#b6efff";ctx.fillText(label,0,27);
    }
    ctx.restore();
  }
  if(t>=36){
    const flight=t%1;
    ctx.fillStyle="#fff0b5";
    ctx.fillRect(x+(u-x)*(.6+flight*.25),y+(v-y)*(.6+flight*.25)-8-26*Math.sin(Math.PI*flight),5,5);
    const x0=x+(u-x)*.73,y0=y+(v-y)*.73;
    ctx.fillStyle="#fff1b2";
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,r=4+((t*12+i)%12);
      ctx.fillRect(x0+Math.cos(a)*r,y0+Math.sin(a)*r,3,3);
    }
  }
  ctx.restore();
}
export function weather(ctx,kind,x,y,time,center,scale){
  ctx.save();ctx.translate(Math.round(x),Math.round(y));
  if(!center&&kind==="volcano")kind="fire";
  const zoom=Math.min(center?2.25:1.25,Math.max(.75,scale*.64));
  ctx.scale(zoom,zoom);
  const bar=(c,a,b,w,h)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(a),Math.round(b),w,h)};
  if(kind==="rain"){
    for(let i=0;i<7;i++)bar("#92eaff",-13+i*4,-16+(time*26+i*7)%20,2,6);
    bar("#365978",-14,-22,28,7);bar("#afdaef",-9,-27,15,7);
  }else if(kind==="rebuild"||kind==="ash"){
    bar("#317444",-2,-11,4,15);bar("#9ced77",-8,-10,8,6);bar("#bcff9e",1,-15,8,6);
  }else if(kind==="quake"){
    for(let i=0;i<7;i++)bar("#432e2a",-12+i*4,Math.sin(i*5)*6-3,5,9);
  }else{
    if(center&&kind==="volcano"){
      for(let i=0;i<10;i++){
        const t=(time*.8+i*.17)%1;
        bar(i%2?"#ffbf38":"#ff6929",(i-5)*6*t,-13-80*t*(1-t),2,3);
      }
    }
    if(kind==="meteor"){bar("#542f35",-12,-4,24,9);bar("#ff7d33",-7,-3,14,4)}
    if(kind==="volcano")for(let i=0;i<5;i++)bar("#564348",-16+2*i,-i*3,32-4*i,4);
    if(kind==="bolt"){
      bar("#fff9a7",1,-31,5,11);bar("#fff9a7",-5,-21,10,5);bar("#fff9a7",-5,-16,4,9);
    }
    for(let i=0;i<5;i++){
      const h=8+Math.sin(time*5+i*2)*5;
      const base=kind==="volcano"?-12:0;
      bar("#e84a26",i*4-10,base-h,5,Math.ceil(h));bar("#ffd351",i*4-9,base-h/2,3,Math.ceil(h/2));
      bar("#4a3538aa",i*4-9,base-13-(time*9+i*3)%14,4,4);
    }
  }
  ctx.restore();
}
