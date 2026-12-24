((root, factory) => {
  if (typeof module !== 'undefined') module.exports = factory;
  if (!root || root.KidscadeIntervals) return;
  const account = () => root.KidscadeAccount?.account;
  const key = () => {
    const a = account();
    return a?.role === 'student' && a.loginId ? 'kidscade_local_intervals_v1:' + encodeURIComponent(a.loginId) : '';
  };
  let game = '';
  const clock = factory(() => root.localStorage, Date.now);
  // Expire idle students' data too, without loading it into another account's feed.
  try {
    const storage=root.localStorage;
    for(const id of Object.keys(storage).filter(k=>k.startsWith('kidscade_local_intervals_v1:'))){
      const saved=JSON.parse(storage.getItem(id)||'[]');
      if(!Array.isArray(saved))continue;
      const kept=saved.filter(x=>x?.end>Date.now()-30*86400000);
      if(!kept.length)storage.removeItem(id);
      else if(kept.length!==saved.length)storage.setItem(id,JSON.stringify(kept));
    }
  } catch { /* storage can be blocked */ }
  const update = () => clock.switchTo(key(), document.hidden ? 'away' : game ? 'game' : 'home', game);
  let owner=key();
  const reset = () => {
    const next=key();
    if(next!==owner){game='';owner=next;}
    update();
  };
  root.KidscadeIntervals = {
    game(title) { game = String(title || '').slice(0,80); update(); },
    rows() { update(); return clock.rows(key()); },
    available: () => Boolean(key()),
    clear() { clock.clear(key()); update(); }
  };
  document.addEventListener('kidscade:account-changed', reset);
  document.addEventListener('visibilitychange', update);
  root.addEventListener('pagehide', () => clock.switchTo(''));
  root.addEventListener('pageshow', update);
  root.setInterval(() => { if (!document.hidden) { update(); clock.flush(); } }, 30000);
  update();
})(typeof window === 'undefined' ? null : window, (storage, now) => {
  const month = 30*86400000;
  let key = '', current = null;
  const read = id => {
    if (!id) return [];
    try {
      const data = JSON.parse(storage().getItem(id)||'[]');
      return data.filter(x => x && Number.isFinite(x.start) && x.end > now()-month &&
        Number.isFinite(x.end) && x.end >= x.start && x.end <= now() && ['away','home','game'].includes(x.kind));
    } catch { return []; }
  };
  function rows(id) {
    const data = read(id);
    if (!current || id !== key) return data;
    return [...data.filter(x=>x.id!==current.id), {...current, end:now(), live:true}];
  }
  function flush(final=false) {
    if (!current) return;
    const data = rows(key);
    const item = data.pop();
    delete item.live;
    item.estimate = !final;
    if (item.end>item.start) data.push(item);
    try { storage().setItem(key,JSON.stringify(data.slice(-1500))); } catch {}
  }
  function switchTo(id,kind,title='') {
    if(kind!=='game') title='';
    if(id===key && current?.kind===kind && current?.title===title) return;
    flush(true);
    key=id;
    current=id ? {id:now()+'-'+Math.random().toString(36).slice(2),kind,title,start:now()} : null;
  }
  function clear(id) {
    if(!id)return;
    if(key===id)current=null;
    try { storage().removeItem(id); } catch {}
  }
  return {switchTo,rows,flush,clear};
});
