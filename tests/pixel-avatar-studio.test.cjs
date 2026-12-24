const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
const starterDir=path.join(root,'assets/game/characters/kidscade-avatar-v3/school-starter');
const manifest=JSON.parse(fs.readFileSync(path.join(starterDir,'manifest.json'),'utf8'));
const eyeCatalog=JSON.parse(fs.readFileSync(path.join(starterDir,'eyes/catalog.json'),'utf8'));
const hairCatalog=JSON.parse(fs.readFileSync(path.join(starterDir,'hair/catalog.json'),'utf8'));
const hairColorCatalog=JSON.parse(fs.readFileSync(path.join(starterDir,'hair-color/catalog.json'),'utf8'));
const upperCatalog=JSON.parse(fs.readFileSync(path.join(starterDir,'upper/catalog.json'),'utf8'));
const lowerCatalog=JSON.parse(fs.readFileSync(path.join(starterDir,'lower/catalog.json'),'utf8'));
const shoeCatalog=JSON.parse(fs.readFileSync(path.join(starterDir,'shoes/catalog.json'),'utf8'));
const effectCatalog=JSON.parse(fs.readFileSync(path.join(starterDir,'effect/catalog.json'),'utf8'));
const earringCatalog=JSON.parse(fs.readFileSync(path.join(starterDir,'earring/catalog.json'),'utf8'));
const toolCatalog=JSON.parse(fs.readFileSync(path.join(starterDir,'tool/catalog.json'),'utf8'));
const teachingAidCatalog=JSON.parse(fs.readFileSync(path.join(starterDir,'teaching-aid/catalog.json'),'utf8'));

test('v3 eye catalog adds ten JSON eye assets and keeps the builtin default',()=>{
  assert.equal(manifest.partCatalogs.eyes,'eyes/catalog.json');
  assert.equal(eyeCatalog.type,'kidscade-avatar-eye-catalog');
  assert.equal(eyeCatalog.layer,'eyes');
  assert.equal(eyeCatalog.defaultId,'basic-eyes-01');
  assert.equal(eyeCatalog.items.length,25);
  const extra=eyeCatalog.items.filter(item=>item.id!==eyeCatalog.defaultId);
  assert.equal(extra.length,24);
  assert.equal(new Set(extra.map(item=>item.id)).size,24);
  for(const item of extra){
    const file=JSON.parse(fs.readFileSync(path.join(starterDir,'eyes',item.file),'utf8'));
    assert.equal(file.type,'kidscade-avatar-eye-part',item.id);
    assert.equal(file.id,item.id);
    assert.equal(file.layer,'eyes');
    assert.equal(file.bodyId,'maple-lite-body-v3');
    assert.deepEqual(file.canvas,[128,128]);
    assert.ok(file.pixels.length>=20,item.id);
    for(const pixel of file.pixels){
      assert.equal(pixel.length,6,item.id);
      assert.ok(pixel[0]>=0&&pixel[0]<128&&pixel[1]>=0&&pixel[1]<128,item.id);
      for(const value of pixel.slice(2))assert.ok(Number.isInteger(value)&&value>=0&&value<=255,item.id);
    }
  }
});

test('v3 hair catalog contains style choices only and keeps the builtin tousled style',()=>{
  assert.equal(manifest.partCatalogs.hair,'hair/catalog.json');
  assert.equal(manifest.partCatalogs.hairColor,'hair-color/catalog.json');
  assert.equal(hairCatalog.type,'kidscade-avatar-hair-catalog');
  assert.equal(hairCatalog.layer,'hair');
  assert.equal(hairCatalog.defaultId,'basic-tousled-hair-01');
  assert.equal(hairCatalog.items.length,33);
  const extra=hairCatalog.items.filter(item=>item.id!==hairCatalog.defaultId);
  assert.equal(extra.length,32);
  assert.equal(new Set(extra.map(item=>item.id)).size,32);
  assert.ok(hairCatalog.items.every(item=>!/cherry-pink|peach-pink|mint|sky-blue|lavender|blue-purple|rose-gold|white-blonde/.test(item.id)));
  const malePackIds=['dandy-cut-hair-01','two-block-hair-01','gyle-cut-hair-01','comma-hair-01','leaf-cut-hair-01','as-perm-hair-01','shadow-perm-hair-01','pomade-hair-01','regent-hair-01','crew-cut-hair-01','soft-mohawk-hair-01','wolf-cut-hair-01'];
  assert.ok(malePackIds.every(id=>hairCatalog.items.some(item=>item.id===id)));
  assert.equal(new Set(malePackIds).size,12);
  const cartoonPackIds=['hero-spike-hair-01','prince-spike-hair-01','ninja-spike-hair-01','raven-spike-hair-01','explosion-spike-hair-01','ice-white-spike-hair-01','split-tone-hair-01','star-tri-hair-01','mega-twintail-hair-01','curly-hero-hair-01'];
  assert.ok(cartoonPackIds.every(id=>hairCatalog.items.some(item=>item.id===id)));
  assert.equal(new Set(cartoonPackIds).size,10);
  for(const item of extra){
    const file=JSON.parse(fs.readFileSync(path.join(starterDir,'hair',item.file),'utf8'));
    assert.equal(file.type,'kidscade-avatar-hair-part',item.id);
    assert.equal(file.id,item.id);
    assert.equal(file.layer,'hair');
    assert.equal(file.bodyId,'maple-lite-body-v3');
    assert.deepEqual(file.canvas,[128,128]);
    assert.ok(file.pixels.length>=250,item.id);
  }
});

test('male hair pack keeps tousled-base metadata and dark outline palette',()=>{
  const ids=['dandy-cut-hair-01','two-block-hair-01','gyle-cut-hair-01','comma-hair-01','leaf-cut-hair-01','as-perm-hair-01','shadow-perm-hair-01','pomade-hair-01','regent-hair-01','crew-cut-hair-01','soft-mohawk-hair-01','wolf-cut-hair-01'];
  for(const id of ids){
    const item=hairCatalog.items.find(candidate=>candidate.id===id);
    assert.ok(item,id);
    const file=JSON.parse(fs.readFileSync(path.join(starterDir,'hair',item.file),'utf8'));
    assert.equal(file.sourceBaseId,'basic-tousled-hair-01',id);
    assert.equal(file.referenceFrame,'stand-01',id);
    assert.ok(file.pixels.length>=700,id);
    assert.ok(file.pixels.some(pixel=>pixel.slice(2).join(',')==='48,42,48,255'),id+' outline');
    assert.ok(file.pixels.some(pixel=>pixel.slice(2).join(',')==='121,85,62,255'),id+' base');
  }
});

test('shared hair-color catalog dyes every hairstyle without duplicating style JSON',()=>{
  assert.equal(hairColorCatalog.type,'kidscade-avatar-hair-color-catalog');
  assert.equal(hairColorCatalog.defaultId,'brown');
  assert.equal(hairColorCatalog.items.length,9);
  assert.deepEqual(
    hairColorCatalog.items.map(item=>item.id),
    ['brown','cherry-pink','peach-pink','mint','sky-blue','lavender','blue-purple','rose-gold','white-blonde']
  );
  assert.deepEqual(hairColorCatalog.sourcePalette.outline,[48,42,48,255]);
  for(const item of hairColorCatalog.items){
    assert.match(item.swatch,/^#[0-9a-f]{6}$/i,item.id);
    for(const role of ['deepShade','shade','base','light']){
      assert.equal(item[role].length,4,item.id+' '+role);
      for(const value of item[role])assert.ok(Number.isInteger(value)&&value>=0&&value<=255,item.id+' '+role);
    }
  }
  assert.equal(manifest.customization.hairColor.mode,'shared-palette-remap-v1');
  assert.equal(manifest.customization.hairColor.separateFromStyle,true);
  assert.equal(manifest.customization.hairColor.preserveOutline,true);
});

test('v3 upper catalog adds ten JSON tops and keeps the builtin school uniform',()=>{
  assert.equal(manifest.partCatalogs.upper,'upper/catalog.json');
  assert.equal(upperCatalog.type,'kidscade-avatar-upper-catalog');
  assert.equal(upperCatalog.layer,'upper');
  assert.equal(upperCatalog.defaultId,'basic-school-uniform-upper-01');
  assert.equal(upperCatalog.items.length,33);
  assert.equal(upperCatalog.sourcePalette.length,7);
  assert.equal(Object.keys(upperCatalog.frameBounds).length,23);
  const extra=upperCatalog.items.filter(item=>item.id!==upperCatalog.defaultId);
  assert.equal(extra.length,32);
  for(const item of extra){
    const file=JSON.parse(fs.readFileSync(path.join(starterDir,'upper',item.file),'utf8'));
    if(file.type==='kidscade-avatar-full-adjustment'){assert.equal(file.assetIds.upper,item.id);assert.equal(Object.keys(file.frames).length,23);continue}
    assert.equal(file.type,'kidscade-avatar-upper-part',item.id);
    assert.equal(file.layer,'upper');
    assert.equal(file.palette.length,7,item.id);
    for(const color of file.palette)for(const value of color)assert.ok(Number.isInteger(value)&&value>=0&&value<=255,item.id);
  }
});
test('roleplay upper pack adds fourteen distinct 23-frame tops',()=>{
  const ids=['soccer-uniform-01','baseball-uniform-01','basketball-uniform-01','taekwondo-uniform-01','scientist-coat-01','chef-uniform-01','firefighter-jacket-01','police-uniform-01','spacesuit-01','wizard-robe-01','explorer-vest-01','pajama-top-01','raincoat-01','school-cardigan-01'];
  assert.equal(ids.length,14);
  assert.equal(new Set(ids).size,14);
  for(const id of ids){
    const item=upperCatalog.items.find(candidate=>candidate.id===id);assert.ok(item,id);
    const file=JSON.parse(fs.readFileSync(path.join(starterDir,'upper',item.file),'utf8'));
    assert.equal(file.type,'kidscade-avatar-full-adjustment',id);
    assert.equal(file.assetIds.upper,id,id);
    assert.equal(Object.keys(file.frames).length,23,id);
    assert.ok(file.sourceTemplateId,id+' sourceTemplateId');
    for(const frameId of manifest.frameOrder){
      const pixels=file.frames[frameId].layers.upper.operations[0].pixels;
      assert.ok(Array.isArray(pixels)&&pixels.length>=450,id+' '+frameId);
    }
  }
});

test('v3 lower catalog adds ten JSON pants and keeps the builtin school uniform lower',()=>{
  assert.equal(manifest.partCatalogs.lower,'lower/catalog.json');
  assert.equal(lowerCatalog.type,'kidscade-avatar-lower-catalog');
  assert.equal(lowerCatalog.layer,'lower');
  assert.equal(lowerCatalog.defaultId,'basic-school-uniform-lower-01');
  assert.equal(lowerCatalog.items.length,14);
  assert.deepEqual(lowerCatalog.sourcePalette,[[26,36,52,255],[46,64,85,255],[66,87,109,255],[87,107,124,255]]);
  assert.equal(Object.keys(lowerCatalog.frameBounds).length,23);
  assert.deepEqual(Object.keys(lowerCatalog.frameBounds),manifest.frameOrder);
  const extra=lowerCatalog.items.filter(item=>item.id!==lowerCatalog.defaultId);
  assert.equal(extra.length,13);
  assert.equal(new Set(extra.map(item=>item.id)).size,13);
  for(const item of extra){
    const file=JSON.parse(fs.readFileSync(path.join(starterDir,'lower',item.file),'utf8'));
    if(file.type==='kidscade-avatar-full-adjustment'){assert.equal(file.assetIds.lower,item.id);assert.equal(Object.keys(file.frames).length,23);continue}
    assert.equal(file.type,'kidscade-avatar-lower-part',item.id);
    assert.equal(file.id,item.id);
    assert.equal(file.layer,'lower');
    assert.equal(file.bodyId,'maple-lite-body-v3');
    assert.deepEqual(file.canvas,[128,128]);
    assert.equal(file.palette.length,4,item.id);
    assert.equal(file.frameMode,'exact-source-palette-remap-23');
    for(const color of file.palette){
      assert.equal(color.length,4,item.id);
      for(const value of color)assert.ok(Number.isInteger(value)&&value>=0&&value<=255,item.id);
    }
  }
});

test('hair visual regression keeps repaired partings solid and rebuilt ponytail sealed and off the eye',()=>{
  const loadHair=name=>JSON.parse(fs.readFileSync(path.join(starterDir,'hair',name),'utf8'));
  const coordSet=data=>new Set(data.pixels.map(pixel=>pixel[0]+','+pixel[1]));
  const side=coordSet(loadHair('side-part-hair-01.json'));
  const curly=coordSet(loadHair('curly-hair-01.json'));
  const pony=coordSet(loadHair('school-ponytail-hair-02.json'));
  const neatData=loadHair('neat-short-hair-01.json');
  const neat=coordSet(neatData);
  const sideRepair={22:[61,62,63],23:[61,62,63],24:[61,62,63],25:[60,61,62],26:[60,61,62],27:[60,61,62],28:[60,61,62],29:[60,61],30:[60,61],31:[60],33:[59]};
  for(const [y,xs] of Object.entries(sideRepair))for(const x of xs)assert.ok(side.has(x+','+y),'side-part gap '+x+','+y);
  const curlyRepair={38:[[61,61]],39:[[60,62],[72,72]],40:[[59,62],[71,73]],41:[[58,63],[70,73]],42:[[58,64],[69,74]],43:[[59,64],[70,75]],44:[[60,63],[71,75]],45:[[60,62],[71,74]]};
  for(const [y,runs] of Object.entries(curlyRepair))for(const [a,b] of runs)for(let x=a;x<=b;x++)assert.ok(curly.has(x+','+y),'curly gap '+x+','+y);
  const eyeMask=new Set(eyeCatalog.baseClearPixels.map(pixel=>pixel[0]+','+pixel[1]));
  assert.deepEqual([...pony].filter(key=>eyeMask.has(key)),[]);
  assert.deepEqual([...neat].filter(key=>eyeMask.has(key)),[]);
  assert.deepEqual([...curly].filter(key=>eyeMask.has(key)),[]);
  const expectedNeatExtents={23:[65,65],24:[57,71],25:[57,73],26:[57,76],27:[51,77],28:[51,79],29:[51,80],30:[51,81],31:[46,82],32:[46,82],33:[46,83],34:[46,84],35:[46,84],36:[44,85],37:[44,85],38:[44,85],39:[44,85],40:[44,85],41:[45,84],42:[45,84],43:[45,83],44:[45,83],45:[45,83],46:[47,81],47:[47,81]};
  for(const [y,expected] of Object.entries(expectedNeatExtents)){
    const xs=neatData.pixels.filter(pixel=>pixel[1]===Number(y)).map(pixel=>pixel[0]);
    assert.ok(xs.length>0,'neat-short row '+y);
    assert.deepEqual([Math.min(...xs),Math.max(...xs)],expected,'body-fit neat-short extent '+y);
  }
  assert.ok(neatData.pixels.some(pixel=>pixel[1]===47&&pixel[0]<=49),'neat-short side hair reaches lower beside face');
  assert.ok(neatData.pixels.some(pixel=>pixel[1]===47&&pixel[0]>=79),'neat-short right side hair reaches lower beside face');
  const starterPack=JSON.parse(fs.readFileSync(path.join(starterDir,'school-starter.json'),'utf8'));
  const tousledTop=starterPack.frames['stand-01'].layers.hair.operations.flatMap(operation=>operation.pixels||[]).filter(pixel=>pixel[1]>=23&&pixel[1]<=35);
  const neatTop=neatData.pixels.filter(pixel=>pixel[1]>=23&&pixel[1]<=35);
  assert.deepEqual(
    neatTop.map(pixel=>pixel.slice(0,2)),
    tousledTop.map(pixel=>pixel.slice(0,2)),
    'neat-short upper silhouette follows builtin tousled hair exactly'
  );
  const ponyData=loadHair('school-ponytail-hair-02.json');
  assert.ok(ponyData.pixels.some(pixel=>pixel[0]>=86&&pixel[1]>=38&&pixel[1]<=48),'body-fit ponytail tail');
  assert.ok(ponyData.pixels.every(pixel=>pixel[0]<=94),'ponytail stays close to body head');
  assert.equal(hairColorCatalog.items.length,9);
  assert.ok(hairColorCatalog.items.some(item=>item.id==='mint'));
  assert.ok(hairColorCatalog.items.some(item=>item.id==='white-blonde'));
  assert.ok(hairCatalog.items.some(item=>item.id==='school-ponytail-hair-02'&&item.file==='school-ponytail-hair-02.json'));
  assert.ok(!hairCatalog.items.some(item=>item.id==='ponytail-hair-01'));
  assert.equal(fs.existsSync(path.join(starterDir,'hair','ponytail-hair-01.json')),false);
  for(let y=22;y<=35;y++){
    const xs=[...pony].map(key=>key.split(',').map(Number)).filter(([x,py])=>py===y&&x>=48&&x<=82).map(([x])=>x).sort((a,b)=>a-b);
    for(let i=1;i<xs.length;i++)assert.ok(xs[i]-xs[i-1]<=1,'rebuilt ponytail crown gap at row '+y);
  }
});


test('trousers have separate legs and four depth tones in the starter JSON',()=>{
  const pack=JSON.parse(fs.readFileSync(path.join(starterDir,'school-starter.json'),'utf8'));
  for(const id of manifest.frameOrder){
    const pixels=pack.frames[id].layers.lower.operations[0].pixels;
    assert.ok(pixels.length>100,id);
    assert.ok(new Set(pixels.map(p=>p.slice(2).join(','))).size>=3,id);
    assert.ok(pixels.every(p=>lowerCatalog.sourcePalette.some(c=>c.join(',')===p.slice(2).join(','))),id);
  }
  const stand=pack.frames['stand-01'].layers.lower.operations[0].pixels;
  const ankle=stand.filter(p=>p[1]===109).map(p=>p[0]).sort((a,b)=>a-b);
  assert.ok(ankle.length>4);
  assert.ok(ankle.some((x,i)=>i>0&&x-ankle[i-1]>1),'transparent gap between trouser legs');
});


test('school accessory catalogs expose 20 shoes, 10 earrings, 32 tools and 6 teaching aids plus defaults',()=>{
  assert.equal(manifest.partCatalogs.shoes,'shoes/catalog.json');
  assert.equal(manifest.partCatalogs.earring,'earring/catalog.json');
  assert.equal(manifest.partCatalogs.weapon,'tool/catalog.json');
  assert.equal(manifest.partCatalogs.shield,'teaching-aid/catalog.json');
  assert.equal(shoeCatalog.items.length,21);
  assert.equal(earringCatalog.items.length,11);
  assert.equal(toolCatalog.items.length,33);
  assert.equal(teachingAidCatalog.items.length,7);
  const silhouetteShoes={
    '하이탑 운동화':'hightop-sneaker','농구화':'basketball-shoe','축구화':'soccer-cleat','장화':'rain-boot','털부츠':'fur-boot',
    '슬리퍼':'slipper','샌들':'sandal','롤러스케이트':'roller-skate','인라인스케이트':'inline-skate','캐릭터 슬리퍼':'character-slipper'
  };
  for(const [label,shape] of Object.entries(silhouetteShoes)){const item=shoeCatalog.items.find(candidate=>candidate.label===label);assert.ok(item,label);assert.equal(item.shape,shape,label)}
  assert.equal(new Set(shoeCatalog.items.map(item=>item.id)).size,21);
  assert.equal(new Set(earringCatalog.items.map(item=>item.id)).size,11);
  assert.equal(new Set(toolCatalog.items.map(item=>item.id)).size,33);
  assert.equal(new Set(teachingAidCatalog.items.map(item=>item.id)).size,7);
  for(const label of ['연필','색연필','사인펜','크레파스','붓','단소','리코더','청소빗자루','물로켓','가위','별모양 마법지팡이','축구공','농구공','배구공'])assert.ok(toolCatalog.items.some(item=>item.label===label),label);
  const hobbyTools={
    '게임기':'handheld-game','카메라':'camera','돋보기':'magnifier','망원경':'telescope','마이크':'microphone','기타':'guitar','우쿨렐레':'ukulele','낚싯대':'fishing-rod','잠자리채':'bug-net',
    '물총':'water-gun','풍선':'balloon','꽃다발':'bouquet','아이스크림':'ice-cream','솜사탕':'cotton-candy','햄버거':'hamburger','음료수':'drink','랜턴':'lantern','보물지도':'treasure-map'
  };
  for(const [label,kind] of Object.entries(hobbyTools)){const item=toolCatalog.items.find(candidate=>candidate.label===label);assert.ok(item,label);assert.equal(item.kind,kind,label);}
  assert.equal(toolCatalog.items.find(item=>item.label==='축구공').kind,'soccer-ball');
  assert.equal(toolCatalog.items.find(item=>item.label==='농구공').kind,'basketball');
  assert.equal(toolCatalog.items.find(item=>item.label==='배구공').kind,'volleyball');
  for(const label of ['지우개','이로미','쓰레받기','연필깎이','곰돌이인형','베개'])assert.ok(teachingAidCatalog.items.some(item=>item.label===label),label);
});

test('special effect catalog exposes ten purchasable pixel effects plus a free none option',()=>{
  assert.equal(manifest.partCatalogs.effect,'effect/catalog.json');
  assert.equal(manifest.assetIds.effect,'no-effect');
  assert.equal(effectCatalog.type,'kidscade-avatar-effect-catalog');
  assert.equal(effectCatalog.defaultId,'no-effect');
  assert.equal(effectCatalog.items.length,11);
  assert.equal(new Set(effectCatalog.items.map(item=>item.id)).size,11);
  const expected={'반짝이':'sparkle','별이 떠다님':'stars','하트':'hearts','눈송이':'snow','불꽃':'flame','번개':'lightning','음표':'music-notes','작은 구름':'small-cloud','나뭇잎':'leaves','무지개':'rainbow'};
  for(const [label,kind] of Object.entries(expected)){const item=effectCatalog.items.find(candidate=>candidate.label===label);assert.ok(item,label);assert.equal(item.kind,kind,label)}
  assert.equal(effectCatalog.items.find(item=>item.id==='cloud-effect-01').pass,'back');
  assert.equal(effectCatalog.items.find(item=>item.id==='rainbow-effect-01').pass,'back');
});

