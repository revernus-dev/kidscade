const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const sharp = require('sharp');
const pack = require('../scripts/art/pack.cjs');

test('offline art pack', async t=>{
  const dir=fs.mkdtempSync(require('node:path').join(require('node:os').tmpdir(),'art-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  async function make(name,size,color){
    const p=dir+'/'+name+'.png';
    await sharp({create:{width:size,height:size,channels:4,background:color}}).png().toFile(p);
    return p;
  }
  const red=await make('r',32,'#ee0000'), blue=await make('b',32,'#0000ff'),
    blank=await make('empty',32,'#00000000'), other=await make('other',64,'white');
  const args=[dir+'/out','test </script>',32,'ff0000,0000ff',red,blue,red];
  const m=await pack(args);
  assert.equal(m.frames.length,3);
  const png=fs.readFileSync(dir+'/out/sheet.png');
  const raw=await sharp(png).raw().toBuffer();
  assert.deepEqual([...raw.slice(0,4)],[255,0,0,255]);
  assert.deepEqual([...raw.slice(128,132)],[0,0,255,255]);
  assert.equal(raw.at(-1),0);
  assert.ok(!fs.readFileSync(dir+'/out/preview.html','utf8').includes(args[1]));
  await assert.rejects(pack(args),/EEXIST/);
  await pack([dir+'/again',...args.slice(1)]);
  assert.deepEqual(png,fs.readFileSync(dir+'/again/sheet.png'));
  const run=(...files)=>pack([dir+'/bad','test',32,'-',...files]);
  await assert.rejects(run(blank),/empty/);
  await assert.rejects(run(red,other),/mixed/);
  await assert.rejects(run('https://example.invalid/a.png'));
  await assert.rejects(run(...Array(65).fill(red)));
  await assert.rejects(pack([dir+'/bad','test',32,'zzz',red]),/palette/);
  assert.ok(!fs.existsSync(dir+'/bad'));
});
test('OS socket filter',{skip:process.env.KIDSCADE_FILTER!=='on'},async()=>{
  const socket=require('node:dgram').createSocket('udp4');
  const err=await new Promise(resolve=>{socket.on('error',resolve);socket.bind(0,'127.0.0.1',()=>resolve(null))});
  socket.close();
  assert.equal(err?.code,'EPERM');
});
test('preview controls with mock DOM',async t=>{
  const dir=fs.mkdtempSync(require('node:path').join(require('node:os').tmpdir(),'preview-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const file=dir+'/p.png';
  await sharp({create:{width:4,height:4,channels:4,background:'#ffffff80'}}).png().toFile(file);
  const m=await pack([dir+'/out','test',32,'-',file,file]);
  assert.ok(m.warnings.includes('partial alpha'));
  const html=fs.readFileSync(dir+'/out/preview.html','utf8');
  const a={click(){this.onclick()}},b={},out={};
  let tick;
  const document={querySelectorAll:()=>[a,b],querySelector:q=>q==='output'?out:
    {getContext:()=>({clearRect(){},drawImage(){}})}};
  require('node:vm').runInNewContext(html.split('<script>')[1].split('</script>')[0],{
    document,Image:class {set src(v){this.onload()}},setInterval:f=>{tick=f}
  });
  assert.equal(out.value,'1 / 2');
  tick();assert.equal(out.value,'2 / 2');
  a.click();tick();assert.equal(out.value,'2 / 2');
  b.onclick();assert.equal(out.value,'1 / 2');
});
