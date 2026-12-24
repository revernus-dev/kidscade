// Offline Chromium smoke test. All requests are intercepted, including the mock D1 adapter.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined});
  try {
    const errors=[];
    let revision=1, state={seeds:10,sproutPower:0,profile:{nickname:'Test'},playHistory:{},inventory:{},equipped:{},avatarV4:null};
    let writes=0, offline=false, loginId='A';
    const keys=Object.fromEntries(['A','B'].map(id=>[id,require('node:crypto').randomBytes(32).toString('base64')]));
    const payload=()=>({ok:true,recoveryKey:keys[loginId],account:{role:'student',loginId,classCode:'X',revision},state});
    async function device(){
      const context=await browser.newContext();
      const page=await context.newPage();
      page.on('pageerror',e=>errors.push(e.message));
      await context.route('**/*',route=>{
        const req=route.request(), path=new URL(req.url()).pathname;
        if(path==='/blank') return route.fulfill({contentType:'text/html',body:'<body></body>'});
        if(path==='/') return route.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><body><script src="/kidscade-storage.js"></script><script src="/account-client.js"></script>'});
        if(['/kidscade-storage.js','/account-client.js'].includes(path))
          return route.fulfill({contentType:'application/javascript',body:fs.readFileSync('.'+path,'utf8')});
        if(path==='/api/account/me') return route.fulfill({json:payload()});
        if(path==='/api/account/sync'){
          if(offline) return route.abort();
          const input=req.postDataJSON();
          assert.equal(input.loginId,loginId);
          if(input.baseRevision!==revision) return route.fulfill({status:409,json:{error:'state_conflict'}});
          state=input.state;
          revision++;
          writes++;
          return route.fulfill({json:payload()});
        }
        return route.fulfill({status:404,json:{}});
      });
      await page.goto('https://kidscade.test/');
      await page.waitForFunction(()=>window.KidscadeAccount?.account && window.KidscadeStorage.getInt('seeds')===10);
      await page.waitForTimeout(250);
      return page;
    }
    const a=await device(), b=await device();
    const save=(p,k,v)=>p.evaluate(([key,value])=>{
      window.KidscadeStorage.setRaw(key,value);
      return window.KidscadeAccount.sync();
    },[k,v]);
    assert.equal(await save(a,'seeds',3),true);
    assert.equal(await save(b,'avatarV4','000000001'),true);
    assert.equal(state.seeds,3);
    assert.equal(state.avatarV4,'000000001');
    assert.equal(writes,2);
    offline=true;
    assert.equal(await save(b,'seeds',2),false);
    offline=false;
    await b.reload();
    await b.waitForFunction(()=>window.KidscadeAccount?.account?.revision===4,null,{timeout:5000});
    assert.equal(state.seeds,2);
    assert.equal(writes,3);
    // Reload immediately, before the debounced save starts.
    await b.evaluate(()=>window.KidscadeStorage.setRaw('seeds',1));
    await b.reload();
    await b.waitForFunction(()=>window.KidscadeAccount?.account?.revision===5,null,{timeout:5000});
    assert.equal(state.seeds,1);
    assert.equal(writes,4);
    const tablet=b.context();
    const drafts=p=>p.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('kc_recovery_v2:')).map(k=>localStorage.getItem(k)));
    offline=true;
    assert.equal(await save(b,'avatarV4','000000002'),false);
    const sealed=await drafts(b);
    assert.equal(sealed.length,1);
    assert.ok(!sealed[0].includes('avatarV4') && !sealed[0].includes('000000002'));
    assert.equal(await b.evaluate(k=>[localStorage,sessionStorage].some(s=>JSON.stringify(s).includes(k)),keys.A),false);
    await b.close();
    offline=false;
    const prior=state;
    // Another student signs in after the previous tab is completely closed.
    loginId='B';
    revision=0;
    state={};
    const second=await tablet.newPage();
    await second.goto('https://kidscade.test/');
    await second.waitForFunction(()=>window.KidscadeAccount?.account?.loginId==='B',null,{timeout:5000});
    assert.equal(await second.evaluate(()=>window.KidscadeStorage.getInt('seeds')),0);
    assert.equal(await second.evaluate(()=>window.KidscadeStorage.getRaw('avatarV4')),null);
    assert.deepEqual(await drafts(second),sealed);
    assert.equal(writes,4);
    loginId='A';
    revision=5;
    state=prior;
    const reopened=await tablet.newPage();
    await reopened.goto('https://kidscade.test/');
    await reopened.waitForFunction(()=>window.KidscadeAccount?.account?.revision===6,null,{timeout:5000});
    assert.equal(await second.evaluate(()=>window.KidscadeAccount.sync()),false);
    assert.equal(state.avatarV4,'000000002');
    assert.equal(state.seeds,1);
    assert.equal(writes,5);
    assert.deepEqual(await drafts(reopened),[]);
    await second.close();
    await reopened.close();
    const clean=await tablet.newPage();
    await clean.goto('https://kidscade.test/');
    await clean.waitForFunction(()=>window.KidscadeAccount?.account?.revision===6,null,{timeout:5000});
    await clean.waitForTimeout(1800);
    assert.equal(writes,5);
    // A damaged ciphertext must neither hydrate local data nor update the server.
    offline=true;
    assert.equal(await save(clean,'avatarV4','000000003'),false);
    await clean.close();
    const damaged=await tablet.newPage();
    await damaged.goto('https://kidscade.test/blank');
    await damaged.evaluate(()=>{
      const key=Object.keys(localStorage).find(k=>k.startsWith('kc_recovery_v2:'));
      const value=localStorage.getItem(key);
      localStorage.setItem(key,(value[0]==='A'?'B':'A')+value.slice(1));
    });
    offline=false;
    await damaged.goto('https://kidscade.test/');
    await damaged.getByRole('alert').filter({hasText:'임시 기록'}).waitFor({timeout:5000});
    assert.equal(await damaged.evaluate(()=>window.KidscadeAccount.sync()),false);
    assert.equal(await damaged.evaluate(()=>window.KidscadeStorage.getRaw('avatarV4')),'000000002');
    assert.equal(writes,5);
    assert.deepEqual(errors,[]);
    console.log('PASS: two isolated contexts, stale spend + outfit, offline reload, pagehide, closed tab, account switch, encrypted recovery, corruption guard, 5 writes');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
