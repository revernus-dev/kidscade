(function(root,factory){
  const E=typeof module==='object'&&module.exports?require('./fraction-engine.js'):root.FractionSmithMath;
  const api=factory(E);
  if(typeof module==='object'&&module.exports)module.exports=api;
  root.FractionSmithMetal=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(E){
  'use strict';
  const CUTS=[{parts:2,at:1,label:'반으로'},{parts:3,at:1,label:'3등분'},{parts:4,at:1,label:'4등분'}];
  function cut(value,parts=2,at=1){
    if(![2,3,4].includes(parts)||!Number.isSafeInteger(at)||at<=0||at>=parts)
      return {ok:false,reason:'invalid-cut'};
    const a=E.make(value.n*at,value.d*parts);
    const b=E.make(value.n*(parts-at),value.d*parts);
    if(!E.nice(a,{maxAbs:8,maxDen:40,allowZero:false})||!E.nice(b,{maxAbs:8,maxDen:40,allowZero:false}))
      return {ok:false,reason:'too-small'};
    return {ok:true,left:a,right:b,original:E.make(value.n,value.d),parts,at};
  }
  function bar(value){
    const n=Math.max(0,value.n),d=value.d,whole=Math.floor(n/d),partial=n%d;
    const bars=[];
    for(let i=0;i<Math.min(whole,4);i++)bars.push({filled:100,segments:1,label:'1'});
    if(partial||bars.length===0)bars.push({filled:Math.round(partial/d*100),segments:Math.min(d,20),label:partial+'/'+d});
    return {bars,over:Math.max(0,whole-4),numeric:n/d};
  }
  function markup(value){
    const result=bar(value);
    return '<span class="metal-bars" aria-hidden="true">'+result.bars.map(unit=>
      '<span class="metal-unit" style="--divisions:'+unit.segments+'">'+
      '<span class="metal-filled" style="width:'+unit.filled+'%"></span></span>'
    ).join('')+(result.over?'<small>+'+result.over+'</small>':'')+'</span>';
  }
  // One scale for every row: the same length always represents the same value.
  function comparison(op,a,b,result){
    a=E.parse(a);b=E.parse(b);result=E.parse(result);
    const cutOp=op==='cut';
    if(!cutOp&&!['+','-','×','÷'].includes(op))throw new Error('unknown operation');
    const scale=Math.max(1,Math.ceil(Math.max(a.n/a.d,result.n/result.d,
      cutOp||op==='+'||op==='-'?b.n/b.d:0)));
    const row=(label,values,kind='metal')=>({label,segments:values.map((value,index)=>({
      value:E.toFraction(value),width:Math.max(0,value.n/value.d/scale*100),kind:kind==='removed'&&index===1?'removed':index===1?'second':'first'
    }))});
    let rows,caption;
    if(cutOp){
      // a is original; b is the extracted piece; result is the remainder.
      rows=[row('재단 전',[a]),row('재단 후',[b,result])];
      caption=E.toFraction(a)+' = '+E.toFraction(b)+' + '+E.toFraction(result)+' · 전체 길이는 그대로예요.';
    }else if(op==='+'){
      rows=[row('재료 연결',[a,b]),row('결합 후',[result])];
      caption='두 길이를 합쳐 하나의 규격을 만들어요.';
    }else if(op==='-'){
      rows=[row('절삭 전',[result,b],'removed'),row('절삭 후',[result])];
      caption='색이 다른 부분은 깎아낸 양이에요.';
    }else{
      rows=[row('기준 길이',[a]),row('변환 후',[result])];
      caption=(op==='×'?'곱하는 수 ':'나누는 수 ')+E.toFraction(b)+'는 규격을 바꾸는 수예요. 실제 금속의 양이 저절로 늘어나는 것은 아니에요.';
    }
    return {scale,rows,caption};
  }
  function comparisonMarkup(op,a,b,result){
    const model=comparison(op,a,b,result);
    const rows=model.rows.map(row=>'<div class="measure-row"><span class="measure-label">'+row.label+
      '</span><div class="measure-track" style="--measure-units:'+model.scale+'">'+row.segments.map(segment=>
      '<span class="measure-segment '+segment.kind+'" style="width:'+segment.width+'%" title="'+segment.value+'"></span>').join('')+
      '</div><span class="measure-values">'+row.segments.map(segment=>segment.value).join(' + ')+'</span></div>').join('');
    return '<div class="measure-scale">공통 눈금 · 0–'+model.scale+'</div>'+rows+'<p class="measure-caption">'+model.caption+'</p>';
  }
  return {CUTS,cut,bar,markup,comparison,comparisonMarkup};
});
