const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const {composeLobby} = require('../scripts/compose-lobby-build.cjs');
const read = path => fs.readFileSync(path, 'utf8');
const baseHtml = read('index_base.html');

test('assembled lobby requests one matching, versioned CSS preload', async () => {
  const html = await composeLobby({
    bootstrapSource: read('main-bootstrap.js'), baseHtml, buildId:'review-6',
    catalog: {games:[{id:'demo', title:'Demo', href:'games/demo/index.html'}]}
  });
  assert.equal(html.match(/rel="preload" as="style" href="home-v2\.css\?v=review-6"/g)?.length, 1);
  assert.ok(html.indexOf('home-v2.css?v=review-6') < html.indexOf('</head>'));
});

for (const event of ['load', 'error']) test('CSS event replaces the hard deadline: ' + event, () => {
  const timers = new Map();
  const sheet = new EventTarget();
  sheet.dataset = {};
  const doc = {
    readyState:'complete', head:{appendChild() {}}, createElement:()=>sheet,
    querySelector:()=>sheet.dataset.kcHomeV2Style ? sheet : null,
    getElementById:id=>id==='kc-home-v2' ? {} : null
  };
  vm.runInNewContext(read('home-v2.js'), {
    window:{document:doc}, setTimeout(fn, ms){ timers.set(fn, ms); return fn; },
    clearTimeout:fn=>timers.delete(fn)
  });
  assert.equal(timers.size,1);
  assert.ok([...timers.values()][0]>10000);
  sheet.dispatchEvent(new Event(event));
  if (event === 'error') {
    assert.equal(sheet.dataset.kcHomeV2State, 'error');
    assert.equal(timers.size, 1);
    assert.ok([...timers.values()][0] <= 3000);
    return;
  }
  assert.equal(sheet.dataset.kcHomeV2State,'loaded');
  assert.deepEqual([...timers.values()], [80]); // Catalog still missing.
});

test('consent defaults to cancel and certificate text is cleared on close',async()=>{
  const dialog = new EventTarget();
  const nodes = {};
  let focused;
  dialog.querySelector = key => nodes[key] ??= {focus(){focused=key;}};
  dialog.showModal = () => {};
  dialog.close = value => {dialog.returnValue=value;dialog.dispatchEvent(new Event('close'));};
  const window={};
  vm.runInNewContext(baseHtml.split('<script data-kc-dialog>')[1].split('</script>')[0],{
    window, document:{getElementById:()=>dialog}
  });
  const api=window.KidscadeDialog;
  const consent=api.confirm('동의','참여하기');
  assert.equal(focused,'[type="button"]');
  assert.equal(await api.confirm('다른 요청','확인'),null);
  nodes[focused].onclick();
  assert.equal(await consent,null);
  const name=api.certificate();
  nodes.input.value='  별빛  ';
  dialog.close('ok');
  assert.equal(await name,'별빛');
  assert.equal(nodes.input.value,'');
  const escape=api.confirm('동의','참여하기');
  dialog.dispatchEvent(new Event('close'));
  assert.equal(await escape,null);
});

test('leaderboard consent cannot transfer to a different student',async()=>{
  const nodes={},posts=[];
  const board={open:true,dataset:{},querySelectorAll:()=>[],
    querySelector:key=>nodes[key]??={replaceChildren(){},appendChild(){}}};
  const account={role:'student',loginId:'example-a'};
  const root={KidscadeAccount:{account},KidscadeDialog:{confirm:async()=>true},
    document:{createElement:()=>({})},
    fetch:async(url,opts)=>{
      if(opts.method==='POST')posts.push(JSON.parse(opts.body).enabled);
      return {ok:true,json:async()=>({ok:true,season:{end:Date.now()},top:[],hasParticipation:true})};
    }};
  const src=read('game-frame-shell.js');
  const ctx={root,boardRevision:0,current:{game:{id:'demo'}},status:'intro',URLSearchParams};
  vm.runInNewContext(src.slice(src.indexOf('function clearSeasonBoard('),src.indexOf('function renderIntro(')),ctx);
  await ctx.loadSeasonBoard(board);
  const join=()=>nodes['[data-board-join]'].onclick();
  const stale=join();
  account.loginId='example-b';
  await stale;
  assert.deepEqual(posts,[]);
  await ctx.loadSeasonBoard(board);
  root.KidscadeDialog.confirm=async()=>null;
  await join();
  assert.deepEqual(posts,[]);
  root.KidscadeDialog.confirm=async()=>true;
  await join();
  await nodes['[data-board-withdraw]'].onclick();
  assert.deepEqual(posts,[true,false]);
});
