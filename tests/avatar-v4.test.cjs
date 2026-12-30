'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {spawnSync} = require('node:child_process');
const {pathToFileURL} = require('node:url');
const root = path.resolve(__dirname,'..');
const page = 'avatar-v4.html';
const sprite = 'assets/avatar-v4/seed-pair.png';
const html = fs.readFileSync(path.join(root,page),'utf8');
const runtimePath='app/features/avatar/avatar-v4-runtime.js';
const runtimeSource=fs.readFileSync(path.join(root,runtimePath),'utf8');
const png = fs.readFileSync(path.join(root,sprite));
const win = process.platform === 'win32';
const chrome = process.env.CHROME_BIN || (win ?
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' : 'google-chrome');

test('V4 standalone assets and published paths', () => {
  assert.ok(runtimeSource.includes(sprite));
  assert.ok(html.includes(runtimePath));
  assert.equal(png.readUInt32BE(16),1024);
  assert.equal(png.readUInt32BE(20),1536);
  assert.equal(png[25],6,'expected RGBA');
  // Check all catalog and image entries, including newly added unused parts.
  const assetRoot = path.join(root,'assets/avatar-v4');
  for (const rel of fs.readdirSync(assetRoot,{recursive:true})) {
    const file = path.join(assetRoot,rel);
    if (fs.statSync(file).isDirectory()) continue;
    const bytes = fs.readFileSync(file);
    if (/\.json$/i.test(rel)) JSON.parse(bytes.toString('utf8'));
    if (/\.png$/i.test(rel)) assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a',rel);
    if (/\.webp$/i.test(rel)) assert.equal(bytes.toString('ascii',8,12),'WEBP',rel);
  }
  if (process.env.GITHUB_ACTIONS) {
    assert.ok(fs.readFileSync(path.join(root,'dist',page),'utf8').includes(runtimePath));
    assert.ok(fs.readFileSync(path.join(root,'dist',sprite)).equals(png));
    const optimized=fs.existsSync(path.join(root,'dist/assets/avatar-v4/seed-pair.webp'));
    assert.equal(fs.readFileSync(path.join(root,'dist',runtimePath),'utf8'),
      optimized?runtimeSource.replace('const hasOptimizedAtlas=false;','const hasOptimizedAtlas=true;'):runtimeSource);
  }
});

// Execute only in the disposable preview document. Never use a live account.
function check() {
  try {
    const expect = (ok,why) => { if (!ok) throw Error(why); };
    const buttons = document.querySelectorAll('.choice');
    expect(buttons.length === 184,'wardrobe options');
    expect((document.querySelectorAll('.choice canvas').length>0&&document.querySelectorAll('.choice canvas').length<=20),'only visible rows painted');
    expect(document.querySelectorAll('.equip-slot').length===10,'ten equipment slots');
    expect(!$('b')&&$('a').textContent==='기본 코디','presets replaced by explicit reset');
    expect($('seasonGear').closest('.inventory-nav')&&$('seasonGear').hidden,'standalone shop is unavailable');
    expect($('spBalance').hidden,'no invented balance');
    expect($('mobileSelection').textContent===$('selected').textContent,'mobile fitting selection');
    expect(getComputedStyle(document.querySelector('.mobile-fitting')).display==='none'?innerWidth>760:innerWidth<=760,'responsive fitting preview');
    expect($('inventoryPanel')&&$('equipmentPanel')&&$('backEquipment'),'mobile equipment navigation');
    const viewportWidth=innerWidth;
    expect(getComputedStyle($('backEquipment')).display!=='none' ? viewportWidth<=760 : viewportWidth>760,'mobile-only return button');
    expect(Array.from(document.querySelectorAll('.equip-slot')).every(el=>el.getBoundingClientRect().width>=44&&el.getBoundingClientRect().height>=44),'equipment touch targets');
    expect(Array.from(document.querySelectorAll('.equip-art')).every(img=>!img.hidden&&img.getAttribute('src').startsWith('data:image/png')),'actual equipped thumbnails');
    const iconBefore=$('tabs').children[0].querySelector('img').getAttribute('src');
    $('itemDetail').click();expect($('goalDialog').open&&!$('goalArt').hidden,'item detail with art');
    expect($('goalItem').textContent===groups[0][state[0]+1]&&$('goalApply').hidden,'current item details');
    $('goalClose').click();expect(!$('goalDialog').open,'close detail');
    expect($('tabs').children[0].querySelector('img').getAttribute('src')===iconBefore,'unchanged icon reused');
    $('locked').click();expect(document.querySelectorAll('.choice canvas').length===0&&!$('emptyItems').hidden,'empty locked view in standalone');
    $('owned').click();expect((document.querySelectorAll('.choice canvas').length>0&&document.querySelectorAll('.choice canvas').length<=20),'owned page');
    $('all').click();expect((document.querySelectorAll('.choice canvas').length>0&&document.querySelectorAll('.choice canvas').length<=20)&&$('emptyItems').hidden,'return to all');
    expect($('tabs').children[0].lastChild.textContent===groups[0][state[0]+1],'equipped slot text');
    if (!sessionStorage.getItem('restore')) {
      localStorage.setItem(key,'1101');
      sessionStorage.setItem('restore','1');
      location.reload();
      return;
    }
    if(sessionStorage.getItem('restore')==='1'){
      expect(state.join('')==='1100010000','legacy outfit');
      localStorage.setItem(key,'111101');
      sessionStorage.setItem('restore','2');location.reload();return;
    }
    if(sessionStorage.getItem('restore')==='2'){
      expect(state.join('')==='1111010000','six-slot restore');
      for(const row of document.querySelectorAll('.row'))row.lastChild.click();
      $('save').click();sessionStorage.setItem('restore','3');location.reload();return
    }
    expect(state.join('')==='2323152315231515157','restore');
    $('random').click();
    expect(state.join('') !== '2323152315231515157','random');
    $('undo').click();
    expect(state.join('') === '2323152315231515157','undo');
    expect(document.documentElement.scrollWidth <= innerWidth,'horizontal overflow');
    for (const [part, variants] of Object.entries(boxes)) {
      for (const [x,y,w,h] of variants)
        expect(x>=0 && y>=0 && w>0 && h>0 && x+w<=atlas.width && y+h<=atlas.height,part+' crop');
    }
    paused=true;
    const tabs=$('tabs').children;
    for(let j=0;j<10;j++){
      tabs[j].click();
      expect((document.querySelectorAll('.choice canvas').length>0&&document.querySelectorAll('.choice canvas').length<=20),'release hidden category canvases');
      const looks=new Set();
      const choices=document.querySelectorAll('.row')[j].querySelectorAll('button');
      for(let k=0;k<choices.length;k++){
        $('rows').scrollTop+=choices[k].getBoundingClientRect().top-$('rows').getBoundingClientRect().top;
        paintShelf();expect(!choices[k].hidden&&choices[k].querySelector('canvas'),'scroll navigation');
        const btn=choices[k];btn.click();paint(1500);
        expect(btn.getAttribute('aria-pressed')==='true'&&!btn.parentElement.hidden,'selected item');
        const pixels=ctx.getImageData(0,0,688,1080).data;
        let hash=2166136261;
        for(const v of new Uint32Array(pixels.buffer))hash=Math.imul(hash^v,16777619);
        looks.add(hash);
      }
      expect(looks.size===choices.length,'distinct items '+j);
    }
    $('a').click();
    const outputs = new Set();
    for (let i=0;i<64;i++) {
      for (let j=0;j<6;j++) document.querySelectorAll('.row')[j].querySelectorAll('button')[(i>>j)&1].click();
      paint(1500);
      const pixels=hero.getContext('2d').getImageData(0,0,hero.width,hero.height).data;
      for (const y of [0,hero.height-1]) {
        for (let x=0;x<hero.width;x++) expect(pixels[4*(y*hero.width+x)+3]===0,'vertical clipping');
      }
      let hash=2166136261;
      for(const pixel of new Uint32Array(pixels.buffer))hash=Math.imul(hash^pixel,16777619);
      outputs.add(hash);
    }
    expect(outputs.size===64,'distinct outfits');
    tabs[1].click();
    const face = () => buttons[25].firstChild.toDataURL();
    const longHair = face();
    buttons[0].click();
    expect(face()!==longHair,'expression preview follows haircut');
    $('undo').click();
    expect(face()===longHair,'restore expression preview');
    paused=true;
    for(const shirt of [0,1]){
      state=[1,0,0,shirt,shirt,shirt,0,0,0];
      action='bow';start=0;
      for(const time of [0,238,475,712]){
        paint(time);
        const bend=pose(time).bow;
        // At atlas (700,477) the chin outline must stay in front of either collar.
        const x=Math.round(344-18*bend-38*Math.cos(.12*bend)-3*Math.sin(.12*bend));
        const y=Math.round(610+33*bend+38*Math.sin(.12*bend)-3*Math.cos(.12*bend));
        const pixel=ctx.getImageData(x,y+2,1,1).data;
        expect(pixel[3]>240 && pixel[0]<110 && pixel[2]<110,'chin over collar '+shirt+' '+time);
      }
    }
    for(const shirt of [0,1]){
      state=[1,0,0,shirt,1-shirt,0,0,0,0];
      $('wave').click();
      const sample=(x,y,w,h)=>ctx.getImageData(x,y,w,h).data.join(',');
      paint(start+470);
      const resting=sample(156,787,95,82), palm=sample(530,506,158,130);
      paint(start+655);
      expect(sample(156,787,95,82)===resting,'stationary opposite hand');
      expect(sample(530,506,158,130)!==palm,'wrist swings with shoulder held');
      for(const ms of [0,210,375,470,655,1125,1290,1500]){
        paint(start+ms);
        const edge=ctx.getImageData(hero.width-1,0,1,hero.height).data;
        expect(!edge.some(v=>v),'wave clipped '+shirt+' '+ms);
      }
      expect(!action,'wave completes');
    }
    for(const style of [0,1]){
      state=[style,0,0,style,style,style,0,0,0];
      action='bow';start=0;
      for(const time of [0,238,475]){
        paint(time);
        const pixels=ctx.getImageData(0,0,688,1080).data;
        const solid=(x,y)=>pixels[4*(Math.round(y)*688+Math.round(x))+3]>220;
        for(const x of [292,396]){
          for(let y=910;y<1020;y++)expect(solid(x,y),'ankle gap '+style+' '+time);
        }
        const bend=pose(time).bow;
        for(const dx of [-112,117]){
          const angle=-.12*bend;
          for(let dy=-135;dy<=-74;dy+=2){
            expect(solid(344-18*bend+dx*Math.cos(angle)-dy*Math.sin(angle),
              610+33*bend+dx*Math.sin(angle)+dy*Math.cos(angle)),'hair gap '+style+' '+time);
          }
        }
      }
    }
    for(const shoe of [0,1]){
      state=[shoe,0,0,shoe,shoe,shoe,0,0,0];
      action='jump';start=0;
      for(const time of [0,160,320,480,640]){
        paint(time);
        const lift=pose(time).lift;
        for(const side of [-1,1]){
          const strip=ctx.getImageData(344+side*58,Math.round(910-lift),1,108).data;
          for(let a=3;a<strip.length;a+=4)expect(strip[a]>210,'jump shin gap '+shoe+' '+time);
        }
      }
    }
    const frames = new Set();
    $('a').click();
    paint(1500);
    frames.add(hero.toDataURL());
    for (const id of ['jump','bow','wink','wave']) {
      $(id).click(); paint(start + 310);
      frames.add(hero.toDataURL());
    }
    expect(frames.size===5,'motion frames');
    const api=window.KidscadeAvatarV4;
    const sampleAvatar=document.createElement('canvas');
    sampleAvatar.width=688;sampleAvatar.height=1080;
    const sampleCtx=sampleAvatar.getContext('2d');
    for(const j of [1,5,6,10,12,14,15,19,23]){
      const outfit=api.blank();
      outfit[0]=outfit[3]=outfit[5]=j;
      outfit[6]=(j*5)%16;outfit[8]=j%16;outfit[9]=j%8;
      for(const [mode,step] of [['pickup',4],['hurt',4],['jump',4],['wave',3]]){
        api.render(sampleCtx,outfit,api.motionPose(mode,step));
        for(const edge of [[0,0,1,1080],[687,0,1,1080],[0,0,688,1],[0,1079,688,1]]){
          const pixels=sampleCtx.getImageData(...edge).data;
          expect(!pixels.some((v,i)=>i%4===3&&v>10),'accessory clipped '+j+' '+mode+' '+edge);
        }
      }
    }
    const seasonIcon=document.createElement('canvas');seasonIcon.width=seasonIcon.height=96;
    const seasonContext=seasonIcon.getContext('2d'),seasonLooks=new Set();
    for(const id of ['cape','crown','orbit']){
      expect(api.drawSeasonIcon(seasonContext,{id,theme:2}),'season icon '+id);
      expect(seasonContext.getImageData(0,0,96,96).data.some((v,i)=>i%4===3&&v>0),'season icon pixels '+id);
      seasonLooks.add(seasonIcon.toDataURL());
    }
    expect(seasonLooks.size===3,'distinct seasonal artwork');
    expect(!api.drawSeasonIcon(seasonContext,{id:'unknown'}),'invalid season icon');
    expect(api.encode(api.decode('1101'))==='110001000','legacy code');
    expect(api.encode(api.decode('abcdef012'))==='abcdef012','hex code');
    expect(api.decode('bad')===null&&api.encode([16])===null,'invalid code');
    const outfit='xnnfnfnfff7';
    expect(api.encode(api.decode(outfit))===outfit,'extended round trip');
    expect(api.frame(outfit,'stand',0)!==api.frame(outfit.slice(0,-1)+'0','stand',0),'gloves in game');
    const stand=api.frame('000000000','stand',0);
    expect(stand.startsWith('data:image/png'),'public static frame');
    expect(stand===api.frame('000000000','stand',1),'static cache');
    expect(stand!==api.frame('111111111','stand',0),'public outfit frame');
    expect(stand!==api.frame('000000000','jump',.5),'public jump frame');
    for(const mode of ['walk','run','attack','hurt','pickup','sit','dead','victory','smile','surprise','sad']){
      expect(stand!==api.frame('000000000',mode,.25),'dedicated '+mode);
      expect(api.frame(outfit,mode,.25).startsWith('data:image/png'),'extended '+mode);
    }
    expect(api.frame(outfit,'walk',.25)!==api.frame(outfit,'walk',.75),'alternating stride');
    expect(api.frame(outfit,'dead',1)===api.frame(outfit,'dead',2.3),'held fall');
    expect(api.frame(outfit,'stand',0)!==api.frame(outfit,'stand',0,{combatGear:{shield:true}}),'gear cache');
    document.title='V4_PASS';
  } catch (e) { document.title='V4_FAIL '+e.message; }
}

test('V4 browser: mixed outfits, gestures and persisted selection', {timeout:130000}, () => {
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'kc-v4-'));
  try {
    const file=path.join(tmp,'avatar-v4.html');
    const inlineRuntime=runtimeSource.replace(/const atlasSource=.*?;\n/,()=> 'const atlasSource="data:image/png;base64,'+png.toString('base64')+'";\n');
    // A file: canvas needs an embedded image to stay origin-clean.
    fs.writeFileSync(file,html.replace('<script src="'+runtimePath+'?v=4"></script>',()=>'<script>'+inlineRuntime+'</script>')
      + '<script>addEventListener("load",async()=>{await bootTask;('+check.toString()+')()})</script>');
    for (const size of ['1024,720','600,960','390,844']) {
      const result=spawnSync(chrome,['--headless=new','--no-first-run','--disable-gpu',
        '--disable-background-networking',...(win?['--disable-crashpad-for-testing']:[]),
        '--user-data-dir='+path.join(tmp,size.replace(',','-')),'--window-size='+size,
        '--virtual-time-budget=3000','--dump-dom',pathToFileURL(file).href],
        {encoding:'utf8',windowsHide:true,timeout:40000,maxBuffer:12*1024*1024});
      if (result.error) throw result.error;
      assert.equal(result.status,0,result.stderr.slice(-500));
      const title=result.stdout.match(/<title>([^<]*)<\/title>/)?.[1];
      assert.equal(title,'V4_PASS',size+' '+title);
    }
  } finally { fs.rmSync(tmp,{force:true,recursive:true,maxRetries:4,retryDelay:150}); }
});

test('V4 atlas loader: fallback, timeout, late callback and retry', async () => {
  const vm=require('node:vm');
  function harness(src='https://example.test/app/features/avatar/avatar-v4-runtime.js',optimized=true){
    const images=[],timers=new Map(),window={};let id=0,draws=0,failPrepare=false;
    const ctx={drawImage(){draws++;if(failPrepare)throw Error('prepare failed')},
      getImageData(){return {data:new Uint8ClampedArray([10,20,30,125])}},putImageData(){}};
    const document={currentScript:{src},createElement(){return {getContext:()=>ctx}}};
    class Image {constructor(){images.push(this)} set src(v){this.url=v} removeAttribute(){this.url=''}}
    vm.runInNewContext(optimized?runtimeSource.replace('const hasOptimizedAtlas=false;','const hasOptimizedAtlas=true;'):runtimeSource,{window,document,Image,URL,
      setTimeout(fn,ms){timers.set(++id,{fn,ms});return id},
      clearTimeout(n){timers.delete(n)}});
    return {api:window.KidscadeAvatarV4,images,timers,get draws(){return draws},fail(){failPrepare=true}};
  }
  const flush=async()=>{for(let i=0;i<12;i++)await Promise.resolve()};
  let h=harness('https://example.test/app/features/avatar/avatar-v4-runtime.js',false),p=h.api.init();
  assert.match(h.images[0].url,/\.png$/);h.images[0].onload();assert.equal(await p,true);
  assert.equal(h.images.length,1,'raw source never requests a build-only file');
  h=harness();p=h.api.init();
  assert.equal(h.api.init(),p);
  assert.equal(h.images.length,1);
  assert.match(h.images[0].url,/\.webp$/);
  h.images[0].onerror();await flush();
  assert.match(h.images[1].url,/\.png$/);
  h.images[1].onload();
  assert.equal(await p,true);assert.equal(h.api.ready,true);assert.equal(h.draws,1);
  assert.equal(h.timers.size,0);
  await h.api.init();assert.equal(h.images.length,2);
  h=harness();p=h.api.init();const failed=assert.rejects(p,/timed out/);
  const late=h.images[0].onload;
  assert.equal([...h.timers.values()][0].ms,10000);
  [...h.timers.values()][0].fn();await flush();
  late();assert.equal(h.draws,0);
  [...h.timers.values()][0].fn();await failed;
  assert.equal(h.api.ready,false);
  p=h.api.init();h.images[2].onload();assert.equal(await p,true);
  h=harness('file:///tmp/app/features/avatar/avatar-v4-runtime.js');
  p=h.api.init();const broken=assert.rejects(p,/prepare failed/);
  assert.match(h.images[0].url,/\.png$/);h.fail();h.images[0].onload();await broken;
  assert.equal(h.api.ready,false);
});


test('V4 gait alternates support legs and sleeves independently of waving', () => {
  const window = {};
  const document = {baseURI:'https://example.invalid/', createElement:()=>({})};
  const source = runtimeSource.replace('root.KidscadeAvatarV4=', 'root.joints={armSwing,knee};root.KidscadeAvatarV4=');
  require('node:vm').runInNewContext(source, {window,document,URL});
  const {motionPose} = window.KidscadeAvatarV4;
  const {armSwing,knee} = window.joints;
  for (const mode of ['walk','run']) {
    for (const side of [1,-1]) {
      const pose = motionPose(mode,side === 1 ? 2 : 6);
      assert.ok(!pose.raise);
      assert.ok(Math.abs(knee(side*52,0,pose)) < 1e-6);
      assert.ok(Math.abs(knee(-side*52,0,pose)) > .1);
      assert.ok(armSwing(pose,side).shoulder > 0);
      assert.ok(armSwing(pose,-side).shoulder < 0);
    }
  }
  assert.ok(motionPose('wave',3).raise > .8);
  assert.ok(motionPose('jump',1).drop > 0);
  assert.ok(motionPose('jump',4).lift > 0);
  assert.ok(motionPose('jump',7).drop > 0);
});

test('V4 expressions are transient and distinct from the selected wink', () => {
  const window = {};
  const document = {baseURI:'https://example.invalid/', createElement:()=>({})};
  require('node:vm').runInNewContext(runtimeSource, {window,document,URL});
  const {motionPose} = window.KidscadeAvatarV4;
  for (const mode of ['smile','sad','surprise','victory','hurt']) {
    assert.equal(motionPose(mode,3).mood,mode);
    assert.equal(motionPose('stand',0).mood,undefined);
  }
  assert.equal(motionPose('wink',3).wink,true);
  assert.equal(motionPose('smile',3).wink,false);
  assert.equal(motionPose('victory',3).wink,true);
  for (const mode of ['smile','sad','surprise']) assert.ok(html.includes('value="'+mode+'"'));
});


test('V4 idle glances, staggered blinks and shared motion samples',()=>{
  const window = {};
  const document = {baseURI:'https://example.invalid/',createElement:()=>({})};
  require('node:vm').runInNewContext(runtimeSource,{window,document,URL});
  const {motionPose,idlePose,previewPose,stopPose}=window.KidscadeAvatarV4;
  assert.deepEqual(idlePose(0),idlePose(12));
  assert.ok(idlePose(2.4).look>0 && idlePose(8.1).look<0);
  assert.deepEqual([4.5,4.625,4.75,5].map(t=>idlePose(t).blink),[true,false,true,false]);
  for(const mode of ['wave','jump','bow','wink','walk','run']){
    for(let step=0;step<8;step++){
      const exact=motionPose(mode,step),large=previewPose(mode,step/8);
      for(const key of Object.keys(exact))assert.ok(exact[key]===large[key],mode+' '+step+' '+key);
    }
  }
  assert.ok(motionPose('jump',6).flare>motionPose('jump',2).flare);
  for(const mode of ['run','walk']){
    const end=stopPose(mode,1);
    for(const key of ['lean','gaitBend','hairDrift','capeDrift','tilt'])assert.ok(end[key]===0);
    assert.ok(stopPose(mode,.45).capeDrift<0)
  }
});
