const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../auto-update.js'), 'utf8');

function harness(initialUrl = 'https://example.test/?keep=1') {
  let id = 0, remote = 'local', notice = null, busy = false;
  const timers = new Map(), navigations = [], listeners = [];
  const doc = {
    querySelector: () => ({content:'local'}),
    visibilityState:'visible',
    getElementById: key => key === 'kc-update-notice' ? notice : null,
    createElement: () => ({style:{},setAttribute(){},remove(){notice=null;}}),
    body:{appendChild(el){notice=el;}},
    addEventListener(...args){listeners.push(args);}
  };
  const window = {
    document:doc, location:{href:initialUrl,replace(url){navigations.push(url);}},
    KidscadeGameFrame:{getState:()=>({status:busy?'playing':'idle'})},
    fetch:async()=>({ok:true,json:async()=>({build:remote})}),
    setTimeout(fn,ms){timers.set(++id,{fn,ms});return id;},
    clearTimeout(key){timers.delete(key);},setInterval(){return ++id;},
    addEventListener(...args){listeners.push(args);}
  };
  const context = vm.createContext({window,URL});
  vm.runInContext(source,context);
  return {window,navigations,listeners,context,notice:()=>notice,
    check: value=>{remote=value;return window.KidscadeAutoUpdate.check({force:true});},
    busy:value=>{busy=value;},
    run(ms){for(const [key,timer] of [...timers]) if(timer.ms===ms){timers.delete(key);timer.fn();}}
  };
}
test('new remote build supersedes queued build',async()=>{
  const h=harness(); await h.check('first'); await h.check('second');
  h.run(1200); assert.equal(h.navigations.length,1);
  assert.equal(new URL(h.navigations[0]).searchParams.get('kc_update'),'second');
  assert.equal(new URL(h.navigations[0]).searchParams.get('keep'),'1');
});
test('confirmed current manifest cancels pending navigation and notice',async()=>{
  const h=harness(); await h.check('first'); assert.ok(h.notice());
  await h.check('local'); h.run(1200);
  assert.equal(h.navigations.length,0); assert.equal(h.notice(),null);
});
test('busy game delays update and clears stale notice',async()=>{
  const h=harness(); await h.check('first'); h.busy(true); h.run(1200);
  assert.equal(h.notice(),null); assert.equal(h.navigations.length,0);
  h.busy(false); h.run(2000); h.run(1200); assert.equal(h.navigations.length,1);
});
test('attempted build cannot repeatedly reload stale HTML',async()=>{
  const h=harness('https://example.test/?kc_update=first');
  await h.check('first'); h.run(1200); assert.equal(h.navigations.length,0);
  await h.check('second'); h.run(1200); assert.equal(h.navigations.length,1);
});
test('duplicate script execution does not install listeners twice',()=>{
  const h=harness(); const count=h.listeners.length;
  vm.runInContext(source,h.context); assert.equal(h.listeners.length,count);
});
test('invalid manifest does not cancel a confirmed update',async()=>{
  const h=harness(); await h.check('first'); await h.check('');
  h.run(1200); assert.equal(h.navigations.length,1);
});
