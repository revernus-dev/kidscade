const test=require('node:test'), assert=require('node:assert/strict')
const html=require('fs').readFileSync('games/ink-bloom/index.html','utf8')
test('ink bloom gesture and replay',()=>{
 let washes=0
 const ctx=new Proxy({getTransform(){return {a:1,e:0}},createLinearGradient(){washes++;return {addColorStop(){}}}},{get:(o,k)=>o[k]||(()=>{})})
 const canvas={clientWidth:390,clientHeight:660,getContext:()=>ctx,getBoundingClientRect:()=>({left:0,top:0}),setPointerCapture(){}}
 const ui={canvas,'#size':{value:32},'#water':{value:45}}
 const run=code=>require('vm').runInContext(code,box)
 const box=require('vm').createContext({document:{querySelector:k=>ui[k]??={selectedIndex:0,style:{}}},devicePixelRatio:1,ResizeObserver:class{observe(){}},setInterval(){},clearInterval(){}})
 run(html.split('<script>')[1].split('</script>')[0])
 run('fit()')
 function line(dt,pressure){
   const e={pointerId:1,button:0,clientY:120,clientX:40,timeStamp:0,pressure,pointerType:pressure?'pen':'touch'}
   canvas.onpointerdown(e)
   for(let i=1;i<=50;i++)canvas.onpointermove({...e,timeStamp:i*dt,clientX:40+i*6})
   canvas.onpointerup(e)
   return run('strokes.at(-1).r*2')
 }
 const slow=line(40),fast=line(2)
 console.log({slow,fast})
 assert.ok(run('drying.stroke.fibres.length')>0)
 run('settle()')
 assert.equal(run('drying'),null)
 assert.ok(slow>fast*2)
 assert.ok(line(10,.9)>line(10,.2))
 ui['#undo'].onclick()
 assert.equal(run('strokes.length'),3)
 ui['#paper'].selectedIndex=1
 ui['#paper'].onchange()
 assert.equal(run('strokes[0].r*2'),slow)
 assert.equal(run('strokes[0].color'),'#ffdf93')
 ui['#water'].value=0
 line(10)
 assert.equal(run('drying'),null)
 ui['#brush'].selectedIndex=3
 line(10)
 assert.equal(washes,150)
 assert.equal(run('drying'),null)
 ui['#undo'].onclick()
 assert.equal(run('strokes.length'),4)
})
