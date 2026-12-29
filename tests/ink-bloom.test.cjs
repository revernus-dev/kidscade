const test=require('node:test'), assert=require('node:assert/strict')
const html=require('fs').readFileSync('games/ink-bloom/index.html','utf8')
test('ink bloom gesture and replay',()=>{
 const ctx=new Proxy({},{get:(o,k)=>o[k]||(()=>{})})
 const canvas={clientWidth:390,clientHeight:660,getContext:()=>ctx,getBoundingClientRect:()=>({left:0,top:0}),setPointerCapture(){}}
 const ui={canvas,'#level':{style:{setProperty(){}}},'#size':{value:32}}
 function element(){
   return {style:{},setAttribute(){},close(){this.onclose()},showModal(){},setPointerCapture(){},
     classList:{add(){},remove(){}},getBoundingClientRect:()=>({left:0,top:0,width:340,height:164,right:340,bottom:164})}
 }
 const run=code=>require('vm').runInContext(code,box)
 const box=require('vm').createContext({document:{querySelector:k=>ui[k]??=element()},devicePixelRatio:1,ResizeObserver:class{observe(){}},setTimeout(){return 1},clearTimeout(){},setInterval(){},clearInterval(){}})
 run(html.split('<script>')[1].split('</script>')[0])
 run('fit()')
 function line(dt,pressure){
   const e={pointerId:1,button:0,clientY:120,clientX:40,timeStamp:0,pressure,pointerType:pressure?'pen':'touch'}
   canvas.onpointerdown(e)
   for(let i=1;i<=50;i++)canvas.onpointermove({...e,timeStamp:i*dt,clientX:40+i*6})
   canvas.onpointerup({...e,type:"pointerup",clientX:340,timeStamp:51*dt})
   return run('strokes.at(-1).r*2')
 }
 const slow=line(40),fast=line(2)
 console.log({slow,fast})
 assert.ok(run('drying.stroke.fibres.length')>0)
 run('settle()')
 assert.equal(run('drying'),null)
 assert.ok(slow>fast*2)
 assert.ok(line(10,.9)>line(10,.2))
 ui['#undo'].onclick({detail:0})
 assert.equal(run('strokes.length'),3)
 assert.equal(run('strokes[0].r*2'),slow)
 assert.ok(run('reservoir')<1)
 ui['#dip'].onclick({detail:0})
 assert.equal(run('reservoir'),1)
 ui['#studio'].onclose()
 const original=run('brush.ink')
 ui['#openStone'].onclick({detail:0})
 for(let i=0;i<8;i++)ui['#pour'].onclick({detail:0})
 const pale=run('mixture().ink')
 assert.ok(pale<original)
 assert.equal(run('brush.ink'),original)
 ui['#dip'].onclick({detail:0})
 line(10)
 assert.equal(run('strokes.at(-1).ink'),pale)
 assert.ok(run('strokes.at(-1).wet>strokes[0].wet'))
 ui['#studio'].onclose()
 const stone=ui['#stone']
 stone.onpointerdown({pointerId:2,button:0,clientX:40,clientY:84})
 stone.onpointermove({pointerId:2,clientX:280,clientY:84})
 stone.onpointerup({pointerId:2})
 const ground=run('mixture().ink')
 assert.ok(ground>pale)
 stone.onclick({detail:1})
 assert.equal(run('mixture().ink'),ground)
 stone.onclick({detail:0})
 assert.ok(run('mixture().ink')>ground)
 ui['#dip'].onclick({detail:0})
 line(10)
 assert.ok(run('strokes.at(-1).ink')>pale)
 ui['#undo'].onclick({detail:0})
 assert.equal(run('reservoir'),1)
 assert.equal(run('strokes[0].ink'),original)
 assert.equal(run('strokes.at(-1).ink'),pale)
 ui['#studio'].onclose()
 function carryTo(tool,x){
   const e={button:0,pointerId:4,clientX:-90,clientY:60}
   tool.onpointerdown(e)
   const end={...e,clientX:x}
   tool.onpointermove(end)
   tool.onpointerup(end)
   tool.onclick({detail:1})
 }
 const before=run('mixture().ink')
 carryTo(ui['#pour'],-30)
 assert.equal(run('mixture().ink'),before)
 carryTo(ui['#pour'],120)
 assert.ok(run('mixture().ink')<before)
 const count=run('charge')
 carryTo(ui['#dip'],160)
 assert.equal(run('charge'),count+1)
 assert.equal(run('brush.ink'),run('mixture().ink'))
 assert.doesNotMatch(html,/묵생|달밤|낙관|산 능선|mountain|<select/)
})

