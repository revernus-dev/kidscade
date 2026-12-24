const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {spawnSync}=require('node:child_process');
test('gallery: fit phone, filter badges, equip and remove earned title, launch game',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'kc-book-'));
 const chrome=process.env.CHROME_BIN||(process.platform==='win32'?'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe':'google-chrome');
 try{
  const page=path.join(dir,'index.html');
  const src=pathToFileURL(path.join(__dirname,'../achievement-gallery.js')).href;
  fs.writeFileSync(page,`<!doctype html><html lang="ko"><meta charset="UTF-8"><style>*{box-sizing:border-box}body{margin:0}</style>
  <div class="kc-side-card avatar-shell"><div id="avatar-plaza"><div id="avatar-plaza-preview"></div><div class="avatar-plaza-actions"></div></div></div>
  <script>
  window.KidscadeAccount={account:{role:'student',loginId:'test'}};
  const items=[{gameId:'kidscade',id:'kidscade.explorer_15',unlocked:true,icon:'🌍',title:'탐험가',target:15,description:'15개 게임'},
    {gameId:'puzzle',id:'puzzle.clear',title:'퍼즐 도전',description:'모두 맞히기',target:1}];
  window.KidscadeCatalog={games:[{id:'puzzle',title:'퍼즐'}]};
  window.KidscadePlay={open:id=>window.chosen=id};
  window.KidscadeAchievements={getDefinitions:()=>items,getGameProgress:id=>({items:items.filter(x=>x.gameId===id),unlocked:0,total:1,percent:0})};
  </script><script src="${src}"></script>
  <script>
  window.addEventListener('load',()=>{
   const find=s=>document.querySelector(s);
   try{
    KidscadeAchievementGallery.open();
    const dialog=find('.kca-dialog');
    if(dialog.scrollWidth>dialog.clientWidth+1)throw Error('width');
    find('[data-album-game="kidscade"]').click();
    find('[data-frame]').click();
    if(!find('.kca-framed')||!find('#kc-player-title'))throw Error('frame');
    find('[data-frame]').click();
    if(find('.kca-framed'))throw Error('remove');
    find('[data-album-back]').click();
    const q=find('.kca-tools input');q.value='퍼즐';q.dispatchEvent(new Event('input',{bubbles:true}));
    if(document.querySelectorAll('[data-album-game]').length!==1)throw Error('album search');
    find('[data-album-game="puzzle"]').click();
    if(document.querySelectorAll('.kca-item').length!==1)throw Error('search');
    find('[data-achievement-game]').click();
    if(window.chosen!=='puzzle')throw Error('launch');
    document.title='BOOK_PASS';
   }catch(e){document.title='FAIL '+e.message}
  });
  </script></html>`);
  const result=spawnSync(chrome,['--headless=new','--disable-gpu','--no-first-run','--disable-background-networking','--window-size=390,844','--user-data-dir='+path.join(dir,'profile'),'--virtual-time-budget=1500','--dump-dom',pathToFileURL(page).href],{encoding:'utf8',windowsHide:true,timeout:30000});
  assert.equal(result.status,0,result.error?.message||result.stderr.slice(-200));
  assert.equal(result.stdout.match(/<title>([^<]+)/)?.[1],'BOOK_PASS');
 }finally{fs.rmSync(dir,{recursive:true,force:true,maxRetries:3})}
});
