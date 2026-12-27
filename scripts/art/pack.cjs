'use strict';
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const check = (ok, msg) => { if (!ok) throw Error(msg); };

async function readPNG(file) {
  check(/\.png$/i.test(file) && fs.lstatSync(file).isFile() &&
    fs.statSync(file).size <= 16777216, 'expected local PNG <=16 MiB');
  const bytes = fs.readFileSync(file);
  check(bytes.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex')), 'invalid PNG');
  const src = sharp(bytes, {limitInputPixels: 4096 ** 2, failOn:'warning'});
  const m = await src.metadata();
  check(m.format === 'png' && (m.pages || 1) === 1, 'single frame PNG required');
  return {src,m};
}

async function frame({src,m}, size, palette, key) {
  const data = await src.resize(size,size,{fit:'contain',kernel:'nearest',
    background:'#00000000'}).toColourspace('srgb').ensureAlpha().raw().toBuffer();
  let bottom = -1, soft = 0;
  for (let i=0; i<data.length; i+=4) {
    if (key && data.readUIntBE(i,3) === key.rgb) data[i+3] = 0;
    if (!data[i+3]) { data.fill(0,i,i+3); continue; }
    bottom = Math.floor(i/4/size);
    if (data[i+3] < 255) soft++;
    if (palette.length) {
      let best = Infinity, rgb;
      for (const p of palette) {
        const d = (p[0]-data[i])**2 + (p[1]-data[i+1])**2 + (p[2]-data[i+2])**2;
        if (d < best) { best = d; rgb = p; }
      }
      data.set(rgb,i);
    }
  }
  check(bottom >= 0,'empty frame');
  return {data,bottom,soft,shape:[m.width,m.height].join('x')};
}

async function pack([out, source, side, colors, ...files]) {
  const size = Number(side);
  check(source?.trim() && [32,64,128].includes(size) && files.length && files.length<=64,
    'OUT "source and rights" 32|64|128 -|RRGGBB,... frame.png [...]');
  const palette = colors === '-' ? [] : colors.split(',');
  check(palette.length<=32 && palette.every(p=>/^[0-9a-f]{6}$/i.test(p)), 'bad palette');
  let count = files.length, ms = 125, grid = null, input, key;
  if (files[0] === '--grid') {
    const [,file,x,y,n,time,color] = files;
    const [across,down] = [Number(x),Number(y)];
    count = Number(n);
    ms = Number(time);
    check(files.length===7 && [across,down,count,ms].every(Number.isSafeInteger) &&
      across>0 && down>0 && across*down<=64 && count>0 && count<=across*down &&
      ms>=16 && ms<=5000 && /^(?:-|[a-f0-9]{6})$/i.test(color), 'bad grid');
    input = await readPNG(file);
    const width = input.m.width/across, height = input.m.height/down;
    check(Number.isInteger(width) && Number.isInteger(height),'uneven grid');
    grid = {across,down,width,height,color};
    if (color!=='-') key = {rgb:parseInt(color,16)};
  }
  const cols = Math.ceil(Math.sqrt(count));
  const width = size*cols, height = size*Math.ceil(count/cols);
  const layers = [], frames = [];
  const rgb = palette.map(p=>Buffer.from(p,'hex'));
  for (let i=0;i<count;i++) {
    let cell;
    if (grid) {
      const {across,width,height} = grid;
      const rect = {left:i%across*width,top:Math.floor(i/across)*height,width,height};
      cell = {src:input.src.clone().extract(rect),m:rect};
    } else cell = await readPNG(files[i]);
    const f = await frame(cell,size,rgb,key);
    check(!frames.length || frames[0].shape===f.shape,'mixed frame sizes');
    const left = layers.length%cols*size, top = Math.floor(layers.length/cols)*size;
    frames.push({left,top,shape:f.shape,bottom:f.bottom,soft:f.soft});
    layers.push({input:f.data,raw:{width:size,height:size,channels:4},left,top});
  }
  const png = await sharp({create:{width,height,channels:4,background:'#00000000'}})
    .composite(layers).png().toBuffer();
  const warnings = [];
  if (new Set(frames.map(f=>f.bottom)).size>1) warnings.push('bottom edge varies');
  if (frames.some(f=>f.soft)) warnings.push('partial alpha');
  const meta = {source,size,palette,width,height,ms,grid,frames,bytes:png.length,warnings};
  fs.mkdirSync(out);
  const save = (name,value)=>fs.writeFileSync(path.join(out,name),value,{flag:'wx'});
  save('sheet.png',png);
  save('sheet.json',JSON.stringify(meta,null,2)+'\n');
  save('preview.html',`<!doctype html><meta charset=utf-8>
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'">
<title>프레임 확인</title><style>body{background:#253141;color:white;text-align:center}
canvas{display:block;margin:24px auto;image-rendering:pixelated;width:${size*4}px;background:#637181}</style>
<canvas width="${size}" height="${size}"></canvas><button>정지</button> <button>다음</button> <output></output>
<script>const img=new Image(), c=document.querySelector('canvas').getContext('2d'),
[a,b]=document.querySelectorAll('button'),s=${size},n=${frames.length},cols=${cols};
let i=0,play=true;
function show(){c.clearRect(0,0,s,s);c.drawImage(img,i%cols*s,Math.floor(i/cols)*s,s,s,0,0,s,s);
document.querySelector('output').value=(i+1)+' / '+n}
function step(){i=(i+1)%n;show()}
a.onclick=()=>{play=!play;a.textContent=play?'정지':'재생'};
b.onclick=()=>{if(play)a.click();step()};
img.onload=()=>{show();setInterval(()=>{if(play)step()},${ms})};
img.src='data:image/png;base64,${png.toString('base64')}';</script>`);
  return meta;
}
module.exports = pack;
if (require.main===module) {
  check(process.env.KIDSCADE_FILTER==='on','run python3 -I scripts/art/offline.py');
  pack(process.argv.slice(2)).then(m=>console.log(m.bytes,m.warnings)).catch(e=>{
    console.error(e.message); process.exitCode=1;
  });
}
