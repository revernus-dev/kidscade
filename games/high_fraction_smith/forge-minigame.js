(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  root.FractionSmithForge=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const level=v=>Number.isSafeInteger(v)?Math.min(2,Math.max(0,v)):0;
  function hitFeedback(timing,timingWindow,center=.75){
    const gap=Math.abs(timing-center);
    const accuracy=Math.max(0,1-gap/timingWindow);
    return {grade:gap<=.065?'perfect':gap<=timingWindow/2?'good':'miss',accuracy};
  }
  function qualityRank(quality){
    if(quality>=95)return {id:'masterpiece',label:'명품',icon:'🌟',goldBonus:20};
    if(quality>=80)return {id:'fine',label:'우수',icon:'✨',goldBonus:10};
    return {id:'standard',label:'튼튼한',icon:'⚒️',goldBonus:0};
  }
  const PROFILES={
    blade:{label:'날 세우기',pumps:3,hits:2,period:1300,center:.72,window:.28},
    tool:{label:'강한 단조',pumps:4,hits:3,period:1850,center:.66,window:.34},
    guard:{label:'판금 성형',pumps:3,hits:3,period:1650,center:.56,window:.32},
    precision:{label:'섬세한 세공',pumps:2,hits:3,period:1600,center:.60,window:.24},
    royal:{label:'정밀 세공',pumps:2,hits:2,period:1400,center:.70,window:.22}
  };
  function profileFor(family,partIndex=0,mode='practice'){
    // Preserve the existing scored rush timing and input counts.
    if(mode==='rush')return {label:'긴급 수리',pumps:3,hits:2,period:1500,center:.75,window:.30};
    const profile=PROFILES[family]||PROFILES.blade;
    if(partIndex>0)return {...profile,label:'연결부 정밀 가공',pumps:2,hits:2,period:profile.period+100,center:profile.center,window:profile.window};
    return {...profile};
  }
  function create(options={}){
    const basePumps=Number.isSafeInteger(options.basePumps)?Math.max(2,Math.min(5,options.basePumps)):4;
    const requiredHits=Number.isSafeInteger(options.hammerCount)?Math.max(1,Math.min(3,options.hammerCount)):3;
    return {stage:'heat',pumps:0,requiredPumps:Math.max(1,basePumps-level(options.furnaceLevel)),requiredHits,hits:0,hitGrades:[],
      timingCenter:Number.isFinite(options.center)?Math.max(.35,Math.min(.75,options.center)):.75,
      period:Number.isFinite(options.period)?Math.max(900,Math.min(2500,options.period)):1500,
      timingWindow:(Number.isFinite(options.window)?Math.max(.20,Math.min(.34,options.window)):.30)+level(options.hammerLevel)*.08,accuracy:0,lastHit:null,quality:0,done:false};
  }
  function act(session,timing=.5){
    if(session.done)return session;
    if(session.stage==='heat'){
      session.pumps++;
      if(session.pumps>=session.requiredPumps)session.stage='hammer';
    }else if(session.stage==='hammer'){
      // A moving mark at 0.75 is the centre of the hammer's sweet spot.
      session.lastHit=hitFeedback(timing,session.timingWindow,session.timingCenter);
      session.accuracy+=session.lastHit.accuracy;
      session.hitGrades.push(session.lastHit.grade);
      session.hits++;
      if(session.hits>=session.requiredHits)session.stage='quench';
    }else if(session.stage==='quench'){
      session.stage='done';session.done=true;
      session.quality=Math.round(60+40*session.accuracy/session.requiredHits);
    }
    return session;
  }
  return {create,act,hitFeedback,qualityRank,profileFor};
});
