(() => {
  'use strict';

  const STYLE_ID = 'kidscade-account-client-style';
  const SLOT_ID = 'kc-account-slot';
  const MODAL_ID = 'kc-account-modal';
  const META_KEY = 'kc_account_sync_meta_v1';
  const SHARED_SYNC_META_KEY = 'kc_account_sync_shared_v1';
  const SYNC_LEASE_KEY = 'kc_account_sync_lease_v1';
  const SYNC_LOCK_NAME = 'kidscade-account-sync-v1';
  const SYNC_DEBOUNCE_MS = 1400;
  const SYNC_LEASE_MS = 8000;
  const TAB_ID = (crypto?.randomUUID?.() || Math.random().toString(36).slice(2)) + ':' + Date.now();
  let account = null;
  let guestEnabled=false, initialSession=Promise.resolve(), guestPending=null;
  let blockedSnapshot = null;

  // The Worker returns a student-specific key only with authenticated login/me.
  // Each tab writes a separate envelope. Never delete a newer tab's checkpoint.
  const VAULT_PREFIX = 'kc_recovery_v2:';
  let vault = null;
  const decode64 = s => Uint8Array.from(atob(s), c=>c.charCodeAt(0));
  function encode64(bytes) {
    let result = '';
    for (let i=0;i<bytes.length;i+=8192) result += String.fromCharCode(...bytes.subarray(i,i+8192));
    return btoa(result);
  }
  async function openVault(owner, material) {
    vault = null;
    if (!material || !crypto.subtle) return;
    const raw = decode64(material);
    const key = await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt']);
    const scope = encode64(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)));
    if (owner !== account || !ownsLocalState(owner)) return;
    const prefix = VAULT_PREFIX + scope + ':';
    vault = {key,prefix,slot:prefix+TAB_ID,seen:new Map(),generation:0,owner:identity(owner)};
  }
  async function sealDraft(owner, text) {
    const v = vault;
    if (!v || v.owner !== identity(owner)) return;
    const generation = ++v.generation;
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const box = await crypto.subtle.encrypt({name:'AES-GCM',iv,
      additionalData:new TextEncoder().encode(v.slot)},v.key,new TextEncoder().encode(text));
    if (v !== vault || generation !== v.generation || owner !== account || !ownsLocalState(owner)) return;
    const value = encode64(iv)+'.'+encode64(new Uint8Array(box));
    localStorage.setItem(v.slot,value);
    v.seen.set(v.slot,value);
    // Keep plaintext only as a tab-scoped fallback until encryption completes.
    try {
      if (sessionStorage.getItem(draftKey(owner)) === text) sessionStorage.removeItem(draftKey(owner));
    } catch (_) {}
  }
  function clearSealed(owner) {
    const v = vault;
    if (!v || v.owner !== identity(owner)) return;
    v.generation++;
    for (const [slot,box] of v.seen) {
      if (localStorage.getItem(slot) === box) localStorage.removeItem(slot);
    }
    v.seen.clear();
  }
  async function recoverDrafts(owner, sessionDraft) {
    const v = vault;
    if (!v) return sessionDraft;
    const drafts = [];
    const slots = Object.keys(localStorage).filter(k=>k.startsWith(v.prefix));
    for (const slot of slots) {
      const value = localStorage.getItem(slot);
      if (!value) continue;
      v.seen.set(slot,value);
      const [iv,data] = value.split('.');
      const plain = await crypto.subtle.decrypt({name:'AES-GCM',iv:decode64(iv),
        additionalData:new TextEncoder().encode(slot)},v.key,decode64(data));
      const draft = JSON.parse(new TextDecoder().decode(plain));
      if (draft.state?.wardrobeOwner !== identity(owner) || !Number.isSafeInteger(draft.revision) ||
          draft.revision < 0 || draft.revision > owner.revision) throw Error('draft-owner-or-revision');
      if (sessionDraft?.writer !== draft.writer || sessionDraft.savedAt < draft.savedAt) drafts.push(draft);
    }
    if (sessionDraft && !drafts.some(d=>d.writer===sessionDraft.writer)) drafts.push(sessionDraft);
    if (drafts.length <= 1) return drafts[0];
    let state = cloudBase;
    for (const draft of drafts) {
      state = mergeStudentState(draft.base,draft.state,state);
      if (!state) throw Error('overlapping-drafts');
    }
    return {state,base:cloudBase,revision:owner.revision};
  }


  let cloudBase = null;
  const OWNER_KEY = 'kc_active_student_v1';
  function ownsLocalState(owner) {
    if (owner.role !== 'student') return true;
    try { return localStorage.getItem(OWNER_KEY) === identity(owner); }
    catch (_) { return false; }
  }
  function releaseLocalState() {
    clearTimeout(syncTimer);
    clearTimeout(retryTimer);
    syncTimer = null;
    cloudBase = null;
    vault = null;
    try { localStorage.removeItem(OWNER_KEY); } catch (_) {}
  }
  let retryTimer, retryCount = 0;
  const identity = a => JSON.stringify([/^KC-P[A-F0-9]{24}$/.test(a.loginId)?'personal':a.classCode, a.loginId]);
  const draftKey = a => 'kc_pending_student_v1:' + identity(a);
  const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);

  function alreadyStored(local,remote) {
    // Server snapshots omit the client owner marker and may have extra archival fields.
    if (!local || !remote || !Object.hasOwn(remote,'sproutPower')) return false;
    return ['profile','sproutPower','avatarV4','playHistory']
      .every(field=>same(local[field],remote[field])) &&
      same(local.extras,remote.extras) &&
      !hasNewGoals(local.goals,remote.goals) &&
      (local.wardrobeGoals || []).every(id=>remote.wardrobeGoals?.includes(id));
  }

  function mergeStudentState(base, local, remote) {
    if (!base || !local || !remote) return null;
    const merged = {...remote, wardrobeOwner:local.wardrobeOwner};
    delete merged.seeds;
    delete merged.inventory;
    delete merged.equipped;
    merged.extras = mergeExtras(base.extras,local.extras,remote.extras);
    merged.goals = combineGoals(remote.goals,local.goals);
    merged.wardrobeGoals = [...new Set([...(remote.wardrobeGoals || []),
      ...(local.wardrobeGoals || [])])].sort();
    // Preserve concurrent changes to growth, profile and V4 independently.
    for (const group of [['sproutPower'],['profile'],['avatarV4']]) {
      const changed = (a,b) => group.some(k => !same(a[k],b[k]));
      if (!changed(local,base)) continue;
      if (changed(remote,base) && changed(remote,local)) return null;
      for (const k of group) merged[k] = local[k];
    }
    const before = base.playHistory || {}, mine = local.playHistory || {}, theirs = remote.playHistory || {};
    const games = {...theirs.games};
    for (const [id,value] of Object.entries(mine.games || {})) {
      if (same(value,before.games?.[id])) continue;
      let combined = value;
      if (!same(theirs.games?.[id],before.games?.[id])) {
        combined = profileApi()?.mergeConcurrentGame?.(id,before,mine,theirs);
        if (!combined && !same(theirs.games?.[id],value)) return null;
      }
      Object.defineProperty(games,id,{value:combined || value,enumerable:true,configurable:true});
    }
    const recent = new Map();
    for (const entry of [...(theirs.recent || []), ...(mine.recent || [])])
      recent.set(entry.eventId || JSON.stringify(entry),entry);
    merged.playHistory = {...mine,...theirs,games,recent:[...recent.values()]
      .sort((a,b)=>String(b.at).localeCompare(String(a.at))).slice(0,30)};
    return merged;
  }

  async function checkpoint(owner, state) {
    if (owner?.role !== 'student' || owner !== account || blockedSnapshot === owner ||
        applyingCloud || !cloudBase || !ownsLocalState(owner) || state.wardrobeOwner !== identity(owner)) return;
    if (!syncing && alreadyStored(state,cloudBase)) return;
    try {
      const text = JSON.stringify({writer:TAB_ID,savedAt:Date.now(),
        revision:owner.revision, base:cloudBase, state});
      try { sessionStorage.setItem(draftKey(owner),text); } catch (_) {
        if (!vault) throw Error('draft-storage-unavailable');
      }
      await sealDraft(owner,text);
    } catch (_) {
      if (!document.getElementById('kc-draft-error')) {
        const warning = document.createElement('div');
        warning.id = 'kc-draft-error';
        warning.setAttribute('role','alert');
        warning.textContent = '임시 저장 공간이 부족해요. 저장될 때까지 이 탭을 열어 두세요.';
        document.body.prepend(warning);
      }
    }
  }

  function forgetDraft(owner) {
    try { sessionStorage.removeItem(draftKey(owner)); } catch (_) {}
    try { clearSealed(owner); } catch (_) {}
  }

  function retryLater(owner) {
    if (owner === account && owner.role === 'student' && !blockedSnapshot &&
        !document.getElementById('kc-sync-retry') && document.body?.prepend) {
      const notice = document.createElement('div');
      notice.id = 'kc-sync-retry';
      notice.setAttribute('role','status');
      notice.style.cssText = 'position:fixed;bottom:12px;left:5%;background:white;padding:10px;color:#293654;z-index:2147483646';
      notice.textContent = '저장을 기다리고 있어요. 이 탭을 닫지 마세요. ';
      const retry = document.createElement('button');
      retry.textContent = '다시 저장';
      retry.onclick = () => { if (owner === account) syncNow(); };
      notice.append(retry);
      document.body.prepend(notice);
    }
    if (account !== owner || owner.role !== 'student' || blockedSnapshot === owner ||
        retryCount >= 3 || navigator.onLine === false) return;
    clearTimeout(retryTimer);
    retryTimer = setTimeout(() => {
      if (account === owner) syncNow();
    }, 3000 * (2 ** retryCount++));
  }

  async function resumeStudent(body) {
    if (account.role !== 'student') { releaseLocalState(); return false; }
    const owner = account;
    const previous = readMeta();
    const wasOwner = ownsLocalState(owner);
    try { localStorage.setItem(OWNER_KEY,identity(owner)); } catch (_) {
      pauseStudentSync(owner,'storage_unavailable');
      return true;
    }
    // A brand new student must never inherit a guest or previous student's profile.
    if (owner.revision === 0 && (!wasOwner || previous.loginId !== owner.loginId)) {
      applyCloudState({...body.state,profile:body.state?.profile || {nickname:owner.nickname},
        playHistory:body.state?.playHistory || {games:{},recent:[]}});
      writeMeta({loginId:owner.loginId,revision:0});
    }
    if (!wasOwner && owner.revision > 0) writeMeta({});
    cloudBase = body.state || {};
    clearTimeout(retryTimer);
    retryCount = 0;
    let draft;
    try { draft = JSON.parse(sessionStorage.getItem(draftKey(owner))); } catch (_) {}
    try {
      await openVault(owner,body.recoveryKey);
      if (owner !== account || !ownsLocalState(owner)) return true;
      draft = await recoverDrafts(owner,draft);
    } catch (_) {
      if (owner === account && ownsLocalState(owner)) {
        applyCloudState(cloudBase);
        pauseStudentSync(owner,'draft_error');
      }
      return true;
    }
    if (owner !== account || !ownsLocalState(owner)) return true;
    if (!draft || draft.state?.wardrobeOwner !== identity(owner) ||
        !Number.isSafeInteger(draft.revision) || draft.revision < 0) return false;
    if (alreadyStored(draft.state,cloudBase)) {
      forgetDraft(owner);
      applyCloudState(cloudBase);
      writeMeta({loginId:owner.loginId,revision:owner.revision});
      return true;
    }
    const next = draft.revision === owner.revision ? draft.state :
      mergeStudentState(draft.base,draft.state,cloudBase);
    if (!next) {
      applyCloudState(cloudBase);
      pauseStudentSync(owner,'state_conflict');
      return true;
    }
    clearTimeout(syncTimer);
    syncTimer = null;
    applyCloudState(next);
    restoreWardrobe({state:next});
    writeMeta({loginId:owner.loginId,revision:owner.revision});
    if (alreadyStored(next,cloudBase)) forgetDraft(owner);
    else await syncNow(next);
    return true;
  }

  function pauseStudentSync(owner, reason) {
    if (blockedSnapshot === owner) return;
    blockedSnapshot = owner;
    document.getElementById('kc-sync-retry')?.remove();
    clearTimeout(syncTimer);
    const notice = document.createElement('div');
    notice.setAttribute('role', 'alert');
    notice.style.cssText = 'position:fixed;bottom:12px;left:5%;width:90%;z-index:2147483647;background:#fff4d5;color:#482f00;padding:12px;border-radius:12px;box-sizing:border-box;text-align:center';
    notice.textContent = reason === 'too_large'
      ? '저장할 기록이 너무 커요. 기록을 지우지 말고 선생님에게 알려 주세요.'
      : reason === 'draft_error'
      ? '임시 기록을 자동으로 합칠 수 없어요. 서버 기록을 확인해 주세요.'
      : reason === 'storage_unavailable'
      ? '브라우저 저장 공간을 사용할 수 없어요. 선생님에게 알려 주세요.'
      : reason === 'account_changed'
      ? '계정이 바뀌어 저장을 멈췄어요. 선생님에게 알려 주세요.'
      : '다른 기기에서 저장했어요. 이 기기의 변경은 아직 저장되지 않았어요. ';
    const reload = document.createElement('button');
    reload.textContent = '최신 기록 불러오기';
    reload.onclick = () => {
      if (owner !== account || !window.confirm('이 탭의 미저장 변경을 버리고 서버 기록을 불러올까요?')) return;
      forgetDraft(owner);
      writeMeta({});
      location.reload();
    };
    notice.append(reload);
    document.body.append(notice);
  }
  let available = true;
  let applyingCloud = false;
  let syncTimer = 0;
  let syncing = false;
  let economySummary = null;
  let economySummaryLoaded = false;
  let economySummaryLoading = false;
  let qrStream = null;
  let qrScanTimer = 0;
  let qrDetecting = false;

  function store() { return window.KidscadeStorage || null; }
  function profileApi() { return window.KidscadeProfileHistory || null; }

  function emitAccountChanged() {
    try {
      document.dispatchEvent(new CustomEvent('kidscade:account-changed', {
        detail:{ account:account ? { role:account.role, loginId:account.loginId } : null }
      }));
    } catch (_) {}
  }

  function readMeta() {
    try { return JSON.parse(sessionStorage.getItem(META_KEY) || '{}') || {}; } catch (_) { return {}; }
  }

  function writeMeta(value) {
    try { sessionStorage.setItem(META_KEY, JSON.stringify(value || {})); } catch (_) {}
  }

  function readSharedSyncMeta() {
    try { return JSON.parse(localStorage.getItem(SHARED_SYNC_META_KEY) || '{}') || {}; } catch (_) { return {}; }
  }

  function writeSharedSyncMeta(value) {
    try { localStorage.setItem(SHARED_SYNC_META_KEY, JSON.stringify(value || {})); } catch (_) {}
  }

  function stateSignature(state) {
    const text = JSON.stringify(state || {});
    let hash = 2166136261;
    for (let index = 0; index < text.length; index += 1) {
      hash ^= text.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }
    return text.length + ':' + (hash >>> 0).toString(16);
  }

  function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  function claimFallbackSyncLease(key=SYNC_LEASE_KEY,failOpen=true) {
    const now = Date.now();
    try {
      const current = JSON.parse(localStorage.getItem(key) || '{}') || {};
      if (current.owner && current.owner !== TAB_ID && Number(current.expiresAt || 0) > now) return false;
      localStorage.setItem(key, JSON.stringify({ owner:TAB_ID, expiresAt:now + SYNC_LEASE_MS }));
      const confirmed = JSON.parse(localStorage.getItem(key) || '{}') || {};
      return confirmed.owner === TAB_ID;
    } catch (_) {
      return failOpen;
    }
  }

  function releaseFallbackSyncLease(key=SYNC_LEASE_KEY) {
    try {
      const current = JSON.parse(localStorage.getItem(key) || '{}') || {};
      if (current.owner === TAB_ID) localStorage.removeItem(key);
    } catch (_) {}
  }

  async function runCoordinatedSync(isAlreadySynced, task) {
    if (navigator.locks?.request) {
      return navigator.locks.request(SYNC_LOCK_NAME, { mode:'exclusive' }, async () => {
        if (isAlreadySynced()) return true;
        return task();
      });
    }
    for (let attempt = 0; attempt < 10; attempt += 1) {
      if (isAlreadySynced()) return true;
      if (claimFallbackSyncLease()) {
        try {
          if (isAlreadySynced()) return true;
          return await task();
        } finally {
          releaseFallbackSyncLease();
        }
      }
      await sleep(250);
    }
    if (isAlreadySynced()) return true;
    return task();
  }

  function cleanAvatarV4(code) { return typeof code==='string'&&/^(?:[0-9a-f]{9}|x[0-9a-n]{2}[0-9a-f][0-9a-n][0-9a-f][0-9a-n][0-9a-f]{3}[0-7])$/.test(code)?code:null; }

  // Rebase changes relative to the device's last acknowledged list. An
  // unchanged stale favourite cannot resurrect a deletion on another device.
  function mergeExtras(base={},local={},remote={}) {
    const before=base.favorites || [], mine=local.favorites || before;
    const favorites=[...new Set([...(remote.favorites || []).filter(id=>!before.includes(id)||mine.includes(id)),
      ...mine.filter(id=>!before.includes(id))])];
    const recent=local.recents || [], old=base.recents || [];
    let n=0;
    while(n<recent.length && !same(recent.slice(n),old.filter(id=>!recent.slice(0,n).includes(id)).slice(0,recent.length-n))) n++;
    const recents=[...new Set([...recent.slice(0,n),...(remote.recents||[])])].slice(0,4);
    const attendance=[...new Set([...(remote.attendance||[]),...(local.attendance||[])])].sort().slice(-90);
    const left=local.daily, right=remote.daily;
    let daily=right || null;
    if(left && (!right || left.date>right.date)) daily=left;
    else if(left && left.date===right.date) daily={date:left.date,
      progress:left.progress.map((v,i)=>Math.max(v,right.progress[i]))};
    return {favorites,recents,attendance,daily};
  }

  const dailyIds=['play_any','play_category','play_two'];
  function dayKey(value) {
    const match=String(value||'').match(/^(\d{4})\.\s*(\d{1,2})\.\s*(\d{1,2})\.?$/);
    return match ? [match[1],match[2].padStart(2,'0'),match[3].padStart(2,'0')].join('-') : '';
  }

  function profileExtras(){
    const s=store();
    const extras=cloudBase?.extras || {};
    const attended=dayKey(s?.getRaw?.('attendance',''));
    const missions=s?.getJson?.('dailyMissions',null);
    const date=dayKey(missions?.date);
    const daily=date && Array.isArray(missions.missions) ? {date,progress:dailyIds.map((id,i)=>{
      const item=missions.missions.find(m=>m.id===id);
      const limit=i===2?2:1;
      return item?.claimed ? limit : Math.min(limit,Math.max(0,Math.floor(item?.progress||0)));
    })} : null;
    const result=mergeExtras({}, {attendance:attended?[attended]:[],daily},extras);
    result.favorites=s?.getJson?.('favorites',[]) || [];
    result.recents=s?.getJson?.('recents',[]) || [];
    return result;
  }

  function applyExtras(extras={}) {
    const s=store();
    const today=new Date().toLocaleDateString('ko-KR'), iso=dayKey(today);
    const favorites=extras.favorites || [], recents=extras.recents || [];
    s.setJson('favorites',favorites);
    s.setJson('recents',recents);
    if(iso && extras.attendance?.includes(iso)) s.setRaw('attendance',today);
    else s.remove('attendance');
    const template=window.KidscadeDaily?.buildMissionState?.();
    if(template && iso && extras.daily?.date===iso){
      for(const mission of template.missions){
        const index=dailyIds.indexOf(mission.id);
        if(index<0) continue;
        mission.progress=extras.daily.progress[index] || 0;
        mission.claimed=mission.progress>=mission.goal;
      }
      s.setJson('dailyMissions',template);
    } else s.remove('dailyMissions');
    for(const [name,ids] of [['favorites',favorites],['recents',recents]]){
      try {document.dispatchEvent(new CustomEvent('kidscade:'+name+'-changed',{detail:{ids}}));} catch (_) {}
    }
    window.KidscadeDashboard?.refresh?.();
  }

  function goalHistory() {
    const api = window.KidscadeAchievements;
    if (!api?.getDefinitions || account?.role !== 'student') return {};
    const state = api.loadAchievementState();
    const goals = {};
    for (const {id,target} of api.getDefinitions()) {
      const stamp = state.unlocked[id]?.unlockedAt;
      const at = Number.isSafeInteger(stamp) && stamp > 0 && stamp <= Date.now()+300000 ? stamp : 0;
      const progress = Math.min(target || 1,Math.floor(state.progress[id] || 0));
      if (at || progress) goals[id] = [at,progress];
    }
    return goals;
  }

  function combineGoals(first={},second={}) {
    const combined = {...first};
    for (const [id,[at,progress]] of Object.entries(second)) {
      const [old=0,best=0] = combined[id] || [];
      combined[id] = [at && old ? Math.min(at,old) : at || old,Math.max(progress,best)];
    }
    return combined;
  }

  function hasNewGoals(local={},remote={}) {
    return Object.entries(local).some(([id,[at,progress]])=>{
      const [old=0,best=0] = remote[id] || [];
      return (at && (!old || at < old)) || progress>best;
    });
  }

  function wardrobeState(){
    if(account?.role!=='student')return {};
    const unlocked=window.KidscadeAchievements?.loadAchievementState?.().unlocked||{};
    const wardrobeGoals=(window.KidscadeAvatarRewards?.rewards||[])
      .flatMap(r=>r.achievementIds).filter(id=>unlocked[id]?.unlockedAt>0).sort();
    return {extras:profileExtras(),goals:goalHistory(),wardrobeOwner:identity(account),wardrobeGoals};
  }
  function restoreWardrobe(body){
    if(account?.role!=='student')return;
    const ids=body.state?.wardrobeGoals||[];
    const owner=identity(account);
    const restore=()=>{
      if(account?.role!=='student'||identity(account)!==owner)return;
      const api=window.KidscadeAchievements;
      if(!api||!window.KidscadeAvatarRewards)return;
      const state=api.loadAchievementState();
      for (const [id,[at,progress]] of Object.entries(body.state?.goals || {})) {
        const def = api.getDefinition(id);
        if (!def?.enabled) continue;
        if (at && (!state.unlocked[id] || state.unlocked[id].unlockedAt>at))
          state.unlocked[id] = {unlockedAt:at};
        if (progress) state.progress[id] = Math.max(state.progress[id] || 0,Math.min(progress,def.target || 1));
      }
      for(const id of ids)if(api.getDefinition(id)?.enabled&&!state.unlocked[id])state.unlocked[id]={unlockedAt:Date.now()};
      api.saveAchievementState(state);
      const code=cleanAvatarV4(store()?.getRaw?.('avatarV4',null));
      if(code){
        const ext=code.startsWith('x'),base=ext?24:16;
        const safe=(ext?'x':'')+Array.from(ext?code.slice(1):code,(v,i)=>window.KidscadeAvatarRewards.canWear(i,parseInt(v,base))?v:'0').join('');
        if(code!==safe)store().setRaw('avatarV4',safe);
      }
      window.KidscadeAchievementGallery?.render?.();
      if (wardrobeState().wardrobeGoals.some(id=>!ids.includes(id)) ||
          hasNewGoals(goalHistory(),body.state?.goals)) scheduleSync();
    };
    if(window.KidscadeAchievements?.getDefinition?.('high_quarantine_17.mastery'))restore();
    else document.addEventListener('kidscade:achievement-catalog-ready',restore,{once:true});
  }

  function collectState() {
    const s = store();
    const p = profileApi();
    return {
      version: 1,
      profile: p?.loadProfile?.() || s?.getJson?.('profile', {}) || {},
      sproutPower: s?.getInt?.('sproutPower', 0) || 0,
      chibiAvatar: s?.getJson?.('chibiAvatar', null) || null,
      ...wardrobeState(),
      avatarV4: cleanAvatarV4(s?.getRaw?.('avatarV4',null)),
      playHistory: p?.loadHistory?.() || s?.getJson?.('playHistory', {}) || {},
    };
  }

  function hasMeaningfulProgress(state = collectState()) {
    const defaultName = profileApi()?.DEFAULT_NICKNAME || '새싹 게이머';
    if (Object.keys(state.goals || {}).length) return true;
    if (Number(state.sproutPower || 0) > 0) return true;
    if (state.profile?.nickname && state.profile.nickname !== defaultName) return true;
    if (Object.keys(state.playHistory?.games || {}).length > 0) return true;
    if (state.chibiAvatar?.parts?.top && state.chibiAvatar?.parts?.bottom) return true;
    if (cleanAvatarV4(state.avatarV4)) return true;
    if (Object.keys(state.gardenState || {}).length > 0) return true;
    if (Object.keys(state.pet || {}).length > 0) return true;
    return false;
  }

  function applyCloudState(state) {
    const s = store();
    const p = profileApi();
    if (!s || !state || typeof state !== 'object') return;
    applyingCloud = true;
    try {
      if (state.profile) p?.saveProfile?.(state.profile) || s.setJson('profile', state.profile);
      s.setRaw('sproutPower', Math.max(0, Math.floor(Number(state.sproutPower || 0))));
    s.remove('avatarInventory');
    s.remove('avatarEquipped');
      if (state.chibiAvatar) s.setJson('chibiAvatar', state.chibiAvatar);
      else s.remove('chibiAvatar');
      if(cleanAvatarV4(state.avatarV4))s.setRaw('avatarV4',state.avatarV4);
      else s.remove('avatarV4');
      if (state.playHistory) p?.saveHistory?.(state.playHistory) || s.setJson('playHistory', state.playHistory);
      if (account?.role==='student') applyExtras(state.extras);
    } finally {
      applyingCloud = false;
    }
  }

  async function api(path, options = {}) {
    const response = await fetch(path, {
      credentials: 'same-origin',
      ...options,
      headers: { ...(options.body ? { 'content-type': 'application/json' } : {}), ...(options.headers || {}) }
    });
    let body = {};
    try { body = await response.json(); } catch (_) {}
    if (body?.account?.role==='student' && response.headers?.get?.('x-kidscade-light-saves')==='1')
      body.account.lightSaves=true;
    return { response, body };
  }

  function errorText(code, body = {}) {
    if (code === 'invalid_credentials') return '학생 ID 또는 PIN을 확인해 주세요.';
    if (code === 'invalid_teacher_credentials') return '교사 ID 또는 비밀번호를 확인해 주세요.';
    if (code === 'invalid_qr') return 'QR 카드가 만료되었거나 올바르지 않아요. 선생님께 새 QR 카드를 받아 주세요.';
    if (code === 'temporarily_locked') return 'PIN을 여러 번 잘못 입력해 잠시 잠겼어요. 잠시 후 다시 시도해 주세요.';
    if (code === 'teacher_temporarily_locked') return '비밀번호를 여러 번 잘못 입력해 교사 계정이 잠시 잠겼어요.';
    if (code === 'not_authenticated' || code === 'session_expired' || code === 'unauthorized' || code === 'teacher_session_expired') return '로그인이 만료됐어요. 다시 로그인해 주세요.';
    if (code === 'account_schema_not_ready' || code === 'account_secret_not_configured' || code === 'account_database_not_configured') return '계정 기능을 준비 중이에요.';
    return body?.message || '잠시 후 다시 시도해 주세요.';
  }

  function installStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      #${SLOT_ID}{margin-top:10px;display:grid;gap:8px}
      #${SLOT_ID} .kca-row{display:flex;align-items:center;justify-content:space-between;gap:9px;padding:10px 11px;border-radius:15px;background:rgba(255,255,255,.82);border:1px solid rgba(124,92,255,.14);box-shadow:0 5px 14px rgba(75,56,130,.05)}
      body.dark-mode #${SLOT_ID} .kca-row{background:rgba(30,41,59,.72);border-color:rgba(196,181,253,.18)}
      #${SLOT_ID} .kca-copy{min-width:0}
      #${SLOT_ID} .kca-title{font-size:.72rem;font-weight:1000;color:var(--kc-ink,#253047);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;letter-spacing:-.01em}
      #${SLOT_ID} .kca-sub{margin-top:3px;font-size:.59rem;font-weight:850;color:var(--kc-muted,#64748b);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      #${SLOT_ID} .kca-buttons{display:flex;gap:5px;align-items:center;flex:none}
      #${SLOT_ID} button,#${SLOT_ID} .kca-button{display:inline-flex;align-items:center;justify-content:center;flex:none;border:0;border-radius:999px;min-height:34px;padding:0 11px;background:linear-gradient(135deg,#7c5cff,#8b5cf6);color:#fff;font-size:.61rem;font-weight:1000;cursor:pointer;text-decoration:none;transition:transform .16s ease,box-shadow .16s ease,border-color .16s ease}
      #${SLOT_ID} .kca-logout{border:1px solid #dce3ee;background:linear-gradient(180deg,#fff,#f4f7fb);color:#607089;box-shadow:0 4px 10px rgba(51,65,85,.08)}
      #${SLOT_ID} .kca-logout:hover{transform:translateY(-1px);box-shadow:0 7px 14px rgba(51,65,85,.12)}
      #${SLOT_ID} .kca-economy-card{display:grid;grid-template-columns:34px minmax(0,1fr) auto;align-items:center;gap:9px;min-height:58px;padding:8px 10px;border-radius:14px;text-decoration:none;background:linear-gradient(135deg,rgba(124,92,255,.09),rgba(236,72,153,.07));border:1px solid rgba(124,92,255,.18);box-shadow:0 5px 14px rgba(124,92,255,.07);color:var(--kc-ink,#334155);transition:transform .16s ease,box-shadow .16s ease,border-color .16s ease}
      #${SLOT_ID} .kca-economy-card:hover{transform:translateY(-1px);border-color:rgba(124,92,255,.34);box-shadow:0 8px 18px rgba(124,92,255,.12)}
      #${SLOT_ID} .kca-economy-icon{width:34px;height:34px;border-radius:11px;display:grid;place-items:center;background:linear-gradient(135deg,#fff1a8,#ffd166);box-shadow:inset 0 0 0 1px rgba(180,120,0,.08);font-size:1rem}
      #${SLOT_ID} .kca-economy-copy{min-width:0;display:grid;gap:1px}
      #${SLOT_ID} .kca-economy-title{display:flex;align-items:center;gap:5px;font-size:.69rem;font-weight:1000;letter-spacing:-.02em}
      #${SLOT_ID} .kca-economy-badge{display:inline-flex;align-items:center;min-height:17px;padding:0 5px;border-radius:999px;background:rgba(124,92,255,.11);color:#6d4aff;font-size:.51rem;font-weight:1000}
      #${SLOT_ID} .kca-economy-badge.attention{background:#fff0dc;color:#c56a00}
      #${SLOT_ID} .kca-economy-meta{font-size:.57rem;font-weight:900;color:var(--kc-muted,#64748b);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      #${SLOT_ID} .kca-economy-status{font-size:.54rem;font-weight:850;color:#8b5cf6;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      #${SLOT_ID} .kca-economy-status.attention{color:#c56a00}
      #${SLOT_ID} .kca-economy-arrow{font-size:1.15rem;font-weight:1000;color:#8b5cf6;padding-right:1px}
      #${SLOT_ID} .kca-teacher-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
      #${SLOT_ID} .kca-teacher-action{position:relative;min-width:0;min-height:72px;display:grid;grid-template-columns:36px minmax(0,1fr) 24px;align-items:center;gap:7px;padding:10px 9px;border-radius:17px;text-decoration:none;overflow:hidden;transition:transform .16s ease,box-shadow .16s ease,border-color .16s ease}
      #${SLOT_ID} .kca-teacher-action::before{content:"";position:absolute;inset:-24px auto auto -24px;width:72px;height:72px;border-radius:50%;background:rgba(255,255,255,.34);filter:blur(1px);pointer-events:none}
      #${SLOT_ID} .kca-teacher-action.manage{border:1px solid rgba(139,92,246,.30);background:linear-gradient(135deg,#f1e9ff 0%,#fbf7ff 52%,#f7ecff 100%);box-shadow:0 8px 18px rgba(124,92,255,.13);color:#5b21b6}
      #${SLOT_ID} .kca-teacher-action.economy{border:1px solid rgba(245,158,11,.34);background:linear-gradient(135deg,#fff7e3 0%,#fffdf7 50%,#fff1e3 100%);box-shadow:0 8px 18px rgba(217,119,6,.12);color:#9a4c12}
      #${SLOT_ID} .kca-teacher-action:hover{transform:translateY(-2px)}
      #${SLOT_ID} .kca-teacher-action.manage:hover{box-shadow:0 12px 24px rgba(124,92,255,.18);border-color:rgba(124,92,255,.46)}
      #${SLOT_ID} .kca-teacher-action.economy:hover{box-shadow:0 12px 24px rgba(217,119,6,.17);border-color:rgba(245,158,11,.50)}
      #${SLOT_ID} .kca-action-icon{position:relative;z-index:1;width:36px;height:36px;border-radius:12px;display:grid;place-items:center;font-size:1.2rem;background:rgba(255,255,255,.78);box-shadow:inset 0 0 0 1px rgba(255,255,255,.72),0 4px 10px rgba(75,56,130,.08)}
      #${SLOT_ID} .kca-action-copy{position:relative;z-index:1;min-width:0;display:grid;gap:3px}
      #${SLOT_ID} .kca-action-copy strong{font-size:.72rem;font-weight:1000;line-height:1.2;letter-spacing:-.025em;white-space:nowrap}
      #${SLOT_ID} .kca-action-copy span{font-size:.54rem;font-weight:850;line-height:1.2;color:#6f7080;white-space:nowrap}
      #${SLOT_ID} .kca-action-arrow{position:relative;z-index:1;width:24px;height:24px;border-radius:50%;display:grid;place-items:center;color:#fff;font-size:1rem;font-weight:1000;line-height:1}
      #${SLOT_ID} .manage .kca-action-arrow{background:linear-gradient(135deg,#9b6cff,#7c5cff);box-shadow:0 4px 10px rgba(124,92,255,.22)}
      #${SLOT_ID} .economy .kca-action-arrow{background:linear-gradient(135deg,#ffbc73,#ff8d5d);box-shadow:0 4px 10px rgba(245,158,11,.20)}
      body.dark-mode #${SLOT_ID} .kca-teacher-action.manage{background:linear-gradient(135deg,rgba(91,33,182,.38),rgba(49,46,129,.28));border-color:rgba(196,181,253,.28);color:#ede9fe}
      body.dark-mode #${SLOT_ID} .kca-teacher-action.economy{background:linear-gradient(135deg,rgba(120,53,15,.36),rgba(69,26,3,.26));border-color:rgba(253,186,116,.25);color:#fed7aa}
      body.dark-mode #${SLOT_ID} .kca-action-copy span{color:#cbd5e1}
      body.dark-mode #${SLOT_ID} .kca-action-icon{background:rgba(15,23,42,.28)}
      body.dark-mode #${SLOT_ID} .kca-logout{background:#334155;color:#e2e8f0;border-color:#475569}
      body.dark-mode #${SLOT_ID} .kca-economy-card{background:linear-gradient(135deg,rgba(124,92,255,.16),rgba(236,72,153,.10));border-color:rgba(196,181,253,.22);color:#f8fafc}
      body.dark-mode #${SLOT_ID} .kca-economy-icon{background:linear-gradient(135deg,#7c5cff,#ec4899);box-shadow:none}
      body.dark-mode #${SLOT_ID} .kca-economy-meta{color:#cbd5e1}
      body.dark-mode #${SLOT_ID} .kca-economy-status{color:#c4b5fd}
      #${MODAL_ID}{position:fixed;inset:0;z-index:14000;display:grid;place-items:center;padding:18px;background:rgba(15,23,42,.52);backdrop-filter:blur(8px)}
      #${MODAL_ID}.hidden{display:none!important}
      #${MODAL_ID} .kca-modal-card{width:min(420px,100%);border-radius:24px;background:#fff;padding:22px;box-shadow:0 24px 60px rgba(15,23,42,.28);color:#334155}
      body.dark-mode #${MODAL_ID} .kca-modal-card{background:#1e293b;color:#f8fafc}
      #${MODAL_ID} h2{margin:0;font-size:1.25rem;letter-spacing:-.04em}
      #${MODAL_ID} p{margin:7px 0 16px;color:#64748b;font-size:.78rem;line-height:1.5;font-weight:750}
      body.dark-mode #${MODAL_ID} p{color:#cbd5e1}
      #${MODAL_ID} label{display:grid;gap:5px;margin-top:10px;font-size:.72rem;font-weight:950}
      #${MODAL_ID} input{width:100%;box-sizing:border-box;min-height:46px;border:1px solid #dbe1ea;border-radius:13px;padding:0 12px;font:inherit;font-size:.9rem;background:#fff;color:#334155;text-transform:uppercase}
      body.dark-mode #${MODAL_ID} input{background:#263244;border-color:#475569;color:#fff}
      #${MODAL_ID} .kca-pin{text-transform:none;letter-spacing:.16em}
      #${MODAL_ID} .kca-error{min-height:20px;margin-top:8px;color:#dc2626;font-size:.7rem;font-weight:900}
      #${MODAL_ID} .kca-actions{display:grid;grid-template-columns:1fr auto;gap:8px;margin-top:10px}
      #${MODAL_ID} button{min-height:44px;border:0;border-radius:13px;padding:0 14px;font-weight:1000;cursor:pointer}
      #${MODAL_ID} .kca-login{background:linear-gradient(135deg,#7c5cff,#ec4899);color:#fff}
      #${MODAL_ID} .kca-qr-start{width:100%;margin-top:10px;background:linear-gradient(135deg,#0f766e,#14b8a6);color:#fff}
      #${MODAL_ID} .kca-qr-divider{display:flex;align-items:center;gap:8px;margin:13px 0 2px;color:#94a3b8;font-size:.62rem;font-weight:900}
      #${MODAL_ID} .kca-qr-divider::before,#${MODAL_ID} .kca-qr-divider::after{content:"";height:1px;flex:1;background:#e2e8f0}
      #${MODAL_ID} .kca-qr-scanner{margin-top:10px;padding:10px;border-radius:15px;background:#0f172a;color:#fff}
      #${MODAL_ID} .kca-qr-scanner.hidden{display:none!important}
      #${MODAL_ID} .kca-qr-scanner video{display:block;width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:11px;background:#020617}
      #${MODAL_ID} .kca-qr-scanner small{display:block;margin-top:7px;text-align:center;color:#cbd5e1;font-size:.64rem;font-weight:850;line-height:1.4}
      #${MODAL_ID} .kca-qr-stop{width:100%;margin-top:8px;background:#334155;color:#fff}
      #${MODAL_ID} .kca-cancel{background:#eef2f7;color:#64748b}
      body.dark-mode #${MODAL_ID} .kca-cancel{background:#334155;color:#e2e8f0}
      #${MODAL_ID} .kca-help{margin-top:13px;padding-top:12px;border-top:1px solid #eef2f7;font-size:.65rem;color:#94a3b8;line-height:1.45}
      @media(max-width:620px){#${MODAL_ID}{padding:10px}#${MODAL_ID} .kca-modal-card{border-radius:20px;padding:18px}}
    `;
    document.head.appendChild(style);
  }

  function ensureModal() {
    let modal = document.getElementById(MODAL_ID);
    if (modal) return modal;
    modal = document.createElement('div');
    modal.id = MODAL_ID;
    modal.className = 'hidden';
    modal.innerHTML = `
      <form class="kca-modal-card" id="kca-login-form">
        <h2>☁️ Kidscade 로그인</h2>
        <p>QR 카드가 있으면 카메라로 바로 들어갈 수 있어요. ID와 PIN 로그인도 그대로 사용할 수 있습니다.</p>
        <button class="kca-qr-start" type="button">📷 QR 카드로 빠른 로그인</button>
        <div class="kca-qr-scanner hidden" id="kca-qr-scanner">
          <video id="kca-qr-video" playsinline muted></video>
          <small>카드의 QR이 네모 안에 크게 보이게 비춰 주세요.</small>
          <button class="kca-qr-stop" type="button">카메라 닫기</button>
        </div>
        <div class="kca-qr-divider"><span>ID · PIN으로 로그인</span></div>
        <label>Kidscade ID<input id="kca-login-id" autocomplete="username" placeholder="KC-ABCDE-01 또는 KT-ABCDE" maxlength="32"></label>
        <label>PIN / 비밀번호<input class="kca-pin" id="kca-login-pin" type="password" autocomplete="current-password" placeholder="PIN 또는 비밀번호" maxlength="64"></label>
        <div class="kca-error" id="kca-login-error" aria-live="polite"></div>
        <div class="kca-actions"><button class="kca-login" type="submit">로그인</button><button class="kca-cancel" type="button">취소</button></div>
        <div class="kca-help">KC 학생 계정과 KT 교사 계정 모두 메인 화면에서 게임 기록을 이어갈 수 있어요. 교사 계정의 학급경제 데이터는 학생 계정과 분리됩니다.</div>
      </form>
    `;
    document.body.appendChild(modal);
    modal.querySelector('.kca-cancel')?.addEventListener('click', closeLogin);
    modal.querySelector('.kca-qr-start')?.addEventListener('click', startQrScanner);
    modal.querySelector('.kca-qr-stop')?.addEventListener('click', stopQrScanner);
    modal.addEventListener('click', event => { if (event.target === modal) closeLogin(); });
    modal.querySelector('#kca-login-form')?.addEventListener('submit', submitLogin);
    return modal;
  }

  function showJoin(code=''){
    if(account || document.getElementById('kc-class-join'))return;
    stopQrScanner();
    const dialog=document.createElement('dialog');
    dialog.id='kc-class-join';
    dialog.style.cssText='width:min(360px,88vw);padding:22px;border:none;border-radius:20px;color:#243e60';
    dialog.innerHTML=`<form><h2>학급 코드로 가입하기</h2>
      <p>이미 계정이 있다면 기존 ID로 로그인하세요.</p>
      <label>선생님이 준 코드<input name="code" required maxlength="12" autocomplete="off"></label>
      <label>별명 (실명은 쓰지 마세요)<input name="nickname" required maxlength="12" autocomplete="off"></label>
      <label>나만의 숫자 6자리<input name="pin" required type="password" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="new-password"></label>
      <p role="status" style="white-space:pre-line"></p>
      <button type="submit">가입하기</button> <button type="button">돌아가기</button></form>`;
    const form=dialog.querySelector('form'),fields=form.elements,submit=form.querySelector('[type=submit]');
    const status=form.querySelector('[role=status]');
    fields.code.value=code;
    for(const el of form.querySelectorAll('input'))el.style.cssText='display:block;box-sizing:border-box;width:100%;padding:12px;border:1px solid #94a8c3;border-radius:10px;font-size:18px;margin:5px 0 14px';
    for(const el of form.querySelectorAll('button'))el.style.cssText='padding:12px 18px;background:#2758ac;color:white;border:0;border-radius:12px;font-weight:bold';
    const requestId=crypto.randomUUID();
    const close=form.querySelector('[type=button]');
    close.onclick=()=>dialog.close();
    dialog.oncancel=e=>{if(submit.disabled)e.preventDefault();};
    dialog.onclose=()=>{form.reset();dialog.remove();};
    form.onsubmit=async event=>{
      event.preventDefault();
      if(submit.disabled || account)return;
      submit.disabled=close.disabled=true;
      status.textContent='가입을 확인하고 있어요…';
      try{
        const {body}=await api('/api/class-invites/join',{method:'POST',body:JSON.stringify({
          code:fields.code.value,nickname:fields.nickname.value.trim(),pin:fields.pin.value,requestId
        })});
        if(!body.ok){
          status.textContent=body.error==='try_later'?'잠시 후 다시 시도하세요.':
            body.error==='invalid_form'?'코드와 별명, 숫자 6자리를 확인하세요.':'코드가 만료되었거나 자리가 없어요. 선생님에게 알려 주세요.';
          return;
        }
        fields.pin.value='';
        for(const el of form.querySelectorAll('label')) el.hidden=true;
        status.textContent='가입했어요! 내 ID를 적어 두세요.\n'+body.loginId;
        close.hidden=true;
        form.noValidate=true;
        submit.textContent='로그인하러 가기';
        form.onsubmit=e=>{
          e.preventDefault();
          dialog.close();
          openLogin();
          document.getElementById('kca-login-id').value=body.loginId;
          const pin=document.getElementById('kca-login-pin');
          pin.value='';
          pin.focus();
        };
      }catch(_){status.textContent='연결이 끊겼어요. 이 창에서 다시 시도하세요.';}
      finally{submit.disabled=close.disabled=false;}
    };
    document.body.append(dialog);
    dialog.showModal();
  }

  function attachPersonalClass(code=''){
    if(!account?.personal||account.role!=='student'||document.getElementById('kc-personal-attach'))return;
    const owner=identity(account);
    const dialog=document.createElement('dialog');
    dialog.id='kc-personal-attach';
    dialog.style.cssText='width:min(360px,88vw);padding:22px;border:none;border-radius:20px;color:#243e60';
    dialog.innerHTML=`<form><h2>내 계정에 학급 연결하기</h2>
      <p>지금 쓰는 계정과 게임 기록을 그대로 연결해요. 연결하면 담임 선생님의 학급 관리 대상이 되고 학급 순위 등에 기록이 표시될 수 있어요.</p>
      <label>선생님이 준 학급 초대 코드<input name="code" required maxlength="14" autocomplete="off" style="display:block;width:100%;box-sizing:border-box;padding:12px;margin:12px 0"></label>
      <p role="status"></p><button type="submit">기록 저장 후 연결</button> <button type="button">취소</button></form>`;
    const form=dialog.querySelector('form'),submit=form.querySelector('[type=submit]'),close=form.querySelector('[type=button]'),status=form.querySelector('[role=status]');
    form.elements.code.value=code;
    close.onclick=()=>dialog.close();
    dialog.oncancel=e=>{if(submit.disabled)e.preventDefault();};
    dialog.onclose=()=>dialog.remove();
    form.onsubmit=async e=>{
      e.preventDefault();
      if(submit.disabled||!account?.personal||identity(account)!==owner)return;
      submit.disabled=close.disabled=true;
      status.textContent='먼저 게임 기록을 저장하고 있어요…';
      try{
        if(!await syncNow()||!account?.personal||identity(account)!==owner){
          status.textContent='아직 저장되지 않았어요. 다른 탭을 닫고 다시 시도해 주세요.';return;
        }
        const {response,body}=await api('/api/class-invites/attach',{method:'POST',body:JSON.stringify({
          code:form.elements.code.value,loginId:account.loginId,baseRevision:account.revision
        })});
        if(!response.ok||!body.ok){
          status.textContent=response.status===409?'계정 상태가 바뀌었어요. 새로고침 후 확인해 주세요.':
            response.status===429?'잠시 후 다시 시도해 주세요.':'코드가 유효한지, 학급에 빈자리가 있는지 확인해 주세요.';
          return;
        }
        location.reload();
      }catch{status.textContent='연결을 확인하지 못했어요. 새로고침하여 학급 소속을 확인해 주세요.';}
      finally{submit.disabled=close.disabled=false;}
    };
    document.body.append(dialog);dialog.showModal();
  }

  function openLogin() {
    const modal = ensureModal();
    modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    modal.querySelector('#kca-login-id')?.focus();
  }

  function closeLogin() {
    stopQrScanner();
    document.getElementById(MODAL_ID)?.classList.add('hidden');
    document.body.style.overflow = '';
  }

  function qrTokenFromRaw(value) {
    const raw = String(value || '').trim();
    if (/^[0-9a-f]{64}$/i.test(raw)) return raw.toLowerCase();
    try {
      const url = new URL(raw, location.href);
      const hash = String(url.hash || '');
      const match = hash.match(/^#(?:kcqr=)?([0-9a-f]{64})$/i);
      return match ? match[1].toLowerCase() : '';
    } catch (_) {
      return '';
    }
  }

  function takeQrTokenFromLocation() {
    const token = qrTokenFromRaw(location.href);
    if (!token) return '';
    try { history.replaceState(null, '', location.pathname + location.search); } catch (_) {}
    return token;
  }

  function stopQrScanner() {
    clearTimeout(qrScanTimer);
    qrScanTimer = 0;
    qrDetecting = false;
    if (qrStream) {
      for (const track of qrStream.getTracks?.() || []) {
        try { track.stop(); } catch (_) {}
      }
    }
    qrStream = null;
    const scanner = document.getElementById('kca-qr-scanner');
    const video = document.getElementById('kca-qr-video');
    if (video) video.srcObject = null;
    scanner?.classList.add('hidden');
  }

  async function startQrScanner() {
    const error = document.getElementById('kca-login-error');
    if (error) error.textContent = '';
    if (!navigator.mediaDevices?.getUserMedia || typeof window.BarcodeDetector !== 'function') {
      if (error) error.textContent = '이 기기에서는 기본 카메라 앱으로 QR 카드를 찍어 주세요. QR을 누르면 Kidscade가 바로 열립니다.';
      return;
    }
    try {
      const supported = await window.BarcodeDetector.getSupportedFormats?.();
      if (Array.isArray(supported) && !supported.includes('qr_code')) throw new Error('qr-not-supported');
      stopQrScanner();
      const stream = await navigator.mediaDevices.getUserMedia({
        video:{ facingMode:{ ideal:'environment' }, width:{ ideal:960 }, height:{ ideal:720 } },
        audio:false
      });
      qrStream = stream;
      const scanner = document.getElementById('kca-qr-scanner');
      const video = document.getElementById('kca-qr-video');
      if (!video) throw new Error('video-missing');
      scanner?.classList.remove('hidden');
      video.srcObject = stream;
      await video.play();
      const detector = new window.BarcodeDetector({ formats:['qr_code'] });
      const scan = async () => {
        if (!qrStream || qrDetecting) return;
        qrDetecting = true;
        try {
          const codes = await detector.detect(video);
          for (const code of codes || []) {
            const token = qrTokenFromRaw(code.rawValue);
            if (!token) continue;
            stopQrScanner();
            await loginWithQrToken(token);
            return;
          }
        } catch (_) {
        } finally {
          qrDetecting = false;
        }
        if (qrStream) qrScanTimer = setTimeout(scan, 280);
      };
      qrScanTimer = setTimeout(scan, 200);
    } catch (_) {
      stopQrScanner();
      if (error) error.textContent = '카메라를 열 수 없어요. 카메라 권한을 허용하거나 기본 카메라 앱으로 QR을 찍어 주세요.';
    }
  }

  async function completeLogin(body) {
    account = body.account;
    restoreWardrobe(body);
    emitAccountChanged();
    if (await resumeStudent(body)) { closeLogin(); renderSlot(); return; }
    const localState = collectState();
    if (Number(account.revision || 0) === 0 && hasMeaningfulProgress(localState)) {
      await syncNow(localState);
    } else if (Number(account.revision || 0) > 0) {
      applyCloudState(body.state || {});
      writeMeta({ loginId: account.loginId, revision: account.revision });
      closeLogin();
      location.reload();
      return;
    } else {
      writeMeta({ loginId: account.loginId, revision: 0 });
    }
    closeLogin();
    economySummary = null;
    economySummaryLoaded = false;
    renderSlot();
    if (account.role !== 'teacher') loadEconomySummary();
  }

  async function loginWithQrToken(token, { automatic = false } = {}) {
    const modal = ensureModal();
    const error = document.getElementById('kca-login-error');
    if (error) error.textContent = automatic ? 'QR 카드를 확인하고 있어요…' : '';
    if (automatic) {
      modal.classList.remove('hidden');
      document.body.style.overflow = 'hidden';
    }
    try {
      const { response, body } = await api('/api/account/qr-login', {
        method:'POST',
        body:JSON.stringify({ token })
      });
      if (!response.ok || !body.ok) {
        if (error) error.textContent = errorText(body.error, body);
        return false;
      }
      await completeLogin(body);
      return true;
    } catch (_) {
      if (error) error.textContent = '네트워크 연결을 확인해 주세요.';
      return false;
    }
  }

  function economyCardView() {
    if (!economySummaryLoaded) {
      return {
        badge:'열기',
        attention:false,
        meta:'월급 · 직업 · 은행 · 상점',
        status:'학급경제로 들어가기'
      };
    }
    if (economySummary?.enabled === false) {
      return {
        badge:'준비 중',
        attention:false,
        meta:'학급경제',
        status:'선생님이 학급경제를 시작하면 사용할 수 있어요.'
      };
    }
    if (!economySummary?.enabled) {
      return {
        badge:'열기',
        attention:false,
        meta:'월급 · 직업 · 은행 · 상점',
        status:'학급경제로 들어가기'
      };
    }

    const currency = String(economySummary.currency || '뚝');
    const balance = Math.max(0,Math.round(Number(economySummary.balance || 0))).toLocaleString('ko-KR');
    const jobName = economySummary.job?.name || '직업 미배정';
    if (economySummary.workLogDue) {
      return {
        badge:'확인',
        attention:true,
        meta:'내 현금 ' + balance + currency + ' · ' + jobName,
        status:'이번 급여 회차 근무일지 제출 필요'
      };
    }
    if (Number(economySummary.capabilityCount || 0) > 0) {
      return {
        badge:'업무',
        attention:false,
        meta:'내 현금 ' + balance + currency + ' · ' + jobName,
        status:'직업 전용 업무가 열려 있어요.'
      };
    }
    return {
      badge:'열기',
      attention:false,
      meta:'내 현금 ' + balance + currency + ' · ' + jobName,
      status:'월급 · 은행 · 상점 이용하기'
    };
  }

  async function loadEconomySummary() {
    if (!account || account.role === 'teacher' || account.personal || economySummaryLoading) return;
    economySummaryLoading = true;
    try {
      const { response, body } = await api('/api/economy/summary');
      if (response.ok && body.ok) {
        economySummary = body;
      } else if (body?.error === 'economy_not_enabled') {
        economySummary = { enabled:false };
      } else {
        economySummary = { enabled:null };
      }
    } catch (_) {
      economySummary = { enabled:null };
    } finally {
      economySummaryLoaded = true;
      economySummaryLoading = false;
      renderSlot();
    }
  }

  // The body observer also sees this slot's own writes. Preserve unchanged
  // nodes so its callback settles instead of starving rendering and input.
  const slotMarkup = new WeakMap();
  function updateSlot(slot, markup, selector, handler) {
    if (slotMarkup.get(slot) === markup && slot.firstChild) return;
    slot.innerHTML = markup;
    slotMarkup.set(slot, markup);
    slot.querySelector('[data-skill-open]')?.addEventListener('click',async()=>{
      const owner=account;
      try{
        const panel=await import('/app/platform/skill-profile.js');
        if(account===owner)await panel.openSkills(owner);
      }catch{window.alert('랭크 화면을 열지 못했어요.');}
    });
    slot.querySelector(selector)?.addEventListener('click', handler);
    slot.querySelector('[data-kca-attach]')?.addEventListener('click',()=>attachPersonalClass());
  }

  function renderSlot() {
    const identity = document.getElementById('kc-profile-identity');
    if (!identity || !available) return false;
    let slot = document.getElementById(SLOT_ID);
    if (!slot) {
      slot = document.createElement('div');
      slot.id = SLOT_ID;
      identity.appendChild(slot);
    }
    if (!account) {
      updateSlot(slot, `<div class="kca-row"><div class="kca-copy"><div class="kca-title">☁️ 기록을 안전하게 보관하기</div><div class="kca-sub">발급받은 계정으로 다른 기기에서도 이어서 플레이</div></div><button type="button" data-kca-login>로그인</button></div>`, '[data-kca-login]', openLogin);
      return true;
    }
    if (account.role === 'teacher') {
      const teacherEconomyHref = '/teacher/economy.html?classId=' + encodeURIComponent(account.classId || '') + '&className=' + encodeURIComponent(account.className || '');
      updateSlot(slot, `<div class="kca-row"><div class="kca-copy"><div class="kca-title">👩‍🏫 ${escapeHtml(account.loginId)}</div><div class="kca-sub">${escapeHtml(account.className || 'Kidscade')} 교사 · 게임 기록 동기화됨</div></div><div class="kca-buttons"><button class="kca-logout" type="button" data-skill-open>${account.role==="teacher"?"순위 설정":"내 랭크"}</button><button class="kca-logout" type="button" data-kca-logout>↪ 로그아웃</button></div></div><div class="kca-teacher-actions"><a class="kca-teacher-action manage" href="/teacher/"><span class="kca-action-icon" aria-hidden="true">👩‍🏫</span><span class="kca-action-copy"><strong>교사 관리</strong><span>학생 계정 · 반 관리</span></span><span class="kca-action-arrow" aria-hidden="true">›</span></a><a class="kca-teacher-action economy" href="${escapeHtml(teacherEconomyHref)}"><span class="kca-action-icon" aria-hidden="true">💰</span><span class="kca-action-copy"><strong>학급경제 관리</strong><span>급여 · 은행 · 부동산</span></span><span class="kca-action-arrow" aria-hidden="true">›</span></a></div>`, '[data-kca-logout]', logout);
      return true;
    }
    if(account.guest){
      updateSlot(slot,`<div class="kca-row"><div class="kca-copy"><div class="kca-title">${escapeHtml(account.nickname||'새싹 게이머')}</div><div class="kca-sub">익명 계정 · 이 기기에서 이어하기 · 순위는 익명</div></div><div class="kca-buttons"><button class="kca-logout" type="button" data-skill-open>내 랭크</button><button class="kca-logout" type="button" data-kca-logout>계정 전환</button></div></div><button class="kca-qr-start" type="button" data-kca-guest-google>Google 연결 · 기록 보존</button>`, '[data-kca-logout]', async()=>{
        if(window.confirm('이 기기의 익명 계정에서 로그아웃할까요? Google을 연결하지 않으면 이 계정의 기록을 다시 불러올 수 없어요.'))await logout();
      });
      const connect=slot.querySelector('[data-kca-guest-google]');
      if(connect)connect.onclick=async()=>{
        try{if(await syncNow())await (await import('/app/platform/google-student.js')).beginGoogle({upgrade:true});}
        catch{window.alert('Google 연결을 시작하지 못했어요. 다시 시도해 주세요.');}
      };
      return true;
    }
    if(account.personal){
      updateSlot(slot,`<div class="kca-row"><div class="kca-copy"><div class="kca-title">☁️ ${escapeHtml(account.nickname||'새싹 게이머')}</div><div class="kca-sub">개인 계정 · 동기화됨</div></div><div class="kca-buttons"><button class="kca-logout" type="button" data-skill-open>내 랭크</button><button class="kca-logout" type="button" data-kca-logout>로그아웃</button></div></div><button class="kca-qr-start" type="button" data-kca-attach>학급 코드 연결하기</button>`, '[data-kca-logout]', logout);
      return true;
    }
    const economyView = economyCardView();
    updateSlot(slot, `<div class="kca-row"><div class="kca-copy"><div class="kca-title">☁️ ${escapeHtml(account.loginId)}</div><div class="kca-sub">${escapeHtml(account.className || 'Kidscade')} · 동기화됨</div></div><div class="kca-buttons"><button class="kca-logout" type="button" data-skill-open>${account.role==="teacher"?"순위 설정":"내 랭크"}</button><button class="kca-logout" type="button" data-kca-logout>로그아웃</button></div></div><a class="kca-economy-card" href="/economy.html" aria-label="학급경제 열기"><span class="kca-economy-icon">💰</span><span class="kca-economy-copy"><span class="kca-economy-title">학급경제 <span class="kca-economy-badge ${economyView.attention ? 'attention' : ''}">${escapeHtml(economyView.badge)}</span></span><span class="kca-economy-meta">${escapeHtml(economyView.meta)}</span><span class="kca-economy-status ${economyView.attention ? 'attention' : ''}">${escapeHtml(economyView.status)}</span></span><span class="kca-economy-arrow">›</span></a>`, '[data-kca-logout]', logout);
    return true;
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, ch => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[ch]));
  }

  async function submitLogin(event) {
    event.preventDefault();
    const idInput = document.getElementById('kca-login-id');
    const pinInput = document.getElementById('kca-login-pin');
    const error = document.getElementById('kca-login-error');
    const loginId = String(idInput?.value || '').trim().toUpperCase().replace(/\s+/g, '');
    const credential = String(pinInput?.value || '');
    const isTeacher = loginId.startsWith('KT-');
    const pin = isTeacher ? credential : credential.replace(/\D/g, '').slice(0, 6);
    if (error) error.textContent = '';
    if (!loginId || (!isTeacher && pin.length !== 6) || (isTeacher && (credential.length < 6 || credential.length > 64))) {
      if (error) error.textContent = isTeacher ? '교사 ID와 비밀번호를 입력해 주세요.' : '학생 ID와 6자리 PIN을 입력해 주세요.';
      return;
    }
    const button = event.currentTarget.querySelector('.kca-login');
    if (button) { button.disabled = true; button.textContent = '확인 중...'; }
    try {
      const loginPath = isTeacher ? '/api/teacher/auth/login' : '/api/account/login';
      const loginBody = isTeacher ? { loginId, password:credential } : { loginId, pin };
      const { response, body } = await api(loginPath, { method:'POST', body:JSON.stringify(loginBody) });
      if (!response.ok || !body.ok) {
        if (error) error.textContent = errorText(body.error, body);
        return;
      }
      await completeLogin(body);
    } catch (_) {
      if (error) error.textContent = '네트워크 연결을 확인해 주세요.';
    } finally {
      if (button) { button.disabled = false; button.textContent = '로그인'; }
    }
  }

  async function syncNow(forcedState = null) {
    if (!account || syncing || applyingCloud) return false;
    const owner = account;
    if (blockedSnapshot === owner) return false;
    if (!ownsLocalState(owner)) { pauseStudentSync(owner,'account_changed'); return false; }
    clearTimeout(syncTimer);
    syncTimer = null;
    const baseRevision = owner.revision;
    const state = forcedState ? {...forcedState} : collectState();
    delete state.seeds;
    delete state.inventory;
    delete state.equipped;
    if (owner.role === 'student' && alreadyStored(state,cloudBase)) {
      forgetDraft(owner);
      return true;
    }
    let signature = stateSignature(state);
    const loginId = account.loginId;
    const isAlreadySynced = () => {
      if (forcedState) return false;
      const shared = readSharedSyncMeta();
      return owner === account && shared.loginId === loginId &&
        shared.revision === baseRevision && shared.signature === signature;
    };
    syncing = true;
    try {
      return await runCoordinatedSync(isAlreadySynced, async () => {
        if (account !== owner || !ownsLocalState(owner)) return false;
        if (vault) await checkpoint(owner,state);
        else checkpoint(owner,state);
        if (account !== owner || !ownsLocalState(owner)) return false;
        const payload = owner.role === 'teacher' ? {state} : {state, loginId, baseRevision};
        const syncPath = account.role === 'teacher' ? '/api/teacher/auth/sync' : '/api/account/sync';
        const post = data => api(syncPath, {method:'POST',body:JSON.stringify(data)});
        let {response,body} = await post(payload);
        let rebased = false;
        if (owner === account && owner.role === 'student' && response.status === 409 && body.error === 'state_conflict') {
          const latest = await api('/api/account/me',{cache:'no-store'});
          if (owner !== account || !ownsLocalState(owner)) return false;
          if (!latest.response.ok || !latest.body.ok) { retryLater(owner); return false; }
          const remote = latest.body;
          if (remote.account?.role !== 'student' || identity(remote.account) !== identity(owner)) {
            pauseStudentSync(owner,'account_changed');
            return false;
          }
          const merged = mergeStudentState(cloudBase,state,remote.state);
          if (merged && remote.account.revision > baseRevision) {
            rebased = true;
            ({response,body} = await post({loginId,baseRevision:remote.account.revision,state:merged}));
          }
        }
        if (account !== owner || !ownsLocalState(owner)) return false;
        if (!response.ok || !body.ok) {
          if (owner.role === 'student' && response.status === 409) pauseStudentSync(owner, body.error);
          else if (body.error === 'state_conflict') scheduleSync();
          else if (owner.role === 'student' && body.error === 'state_too_large') pauseStudentSync(owner,'too_large');
          else if (response.status >= 500) retryLater(owner);
          return false;
        }
        if (owner.role === 'student') {
          if (body.account?.role !== 'student' || identity(body.account) !== identity(owner)) return false;
          clearTimeout(retryTimer);
          retryCount = 0;
          const current = collectState();
          if (rebased && !same(current,state)) {
            checkpoint(owner,current);
            pauseStudentSync(owner,'state_conflict');
            return false;
          }
          document.getElementById('kc-sync-retry')?.remove();
          document.getElementById('kc-draft-error')?.remove();
          cloudBase = body.state;
          forgetDraft(owner);
          if (rebased) applyCloudState(body.state);
        }
        account = body.account;
        restoreWardrobe(body);
        if (rebased) signature = stateSignature(collectState());
        emitAccountChanged();
        writeMeta({ loginId: account.loginId, revision: account.revision });
        writeSharedSyncMeta({
          loginId: account.loginId,
          signature,
          revision: Number(account.revision || 0),
          syncedAt: Date.now()
        });
        renderSlot();
        if (owner.role === 'student' && !rebased && !same(collectState(),state)) {
          checkpoint(account,collectState());
          scheduleSync();
          return false;
        }
        return true;
      });
    } catch (_) {
      retryLater(owner);
      return false;
    } finally {
      syncing = false;
    }
  }

  function scheduleSync() {
    if (!account || applyingCloud) return;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(() => { syncTimer = null; syncNow(); }, SYNC_DEBOUNCE_MS);
  }

  function clearLocalAccountProgress() {
    const s = store();
    if (!s) return;
    [
      'profile','playHistory','sproutPower','avatarInventory','avatarEquipped','chibiAvatar','avatarV4',
      'pet','petItems','gardenState','recents','favorites','dailyMissions','attendance'
    ].forEach(key => { try { s.remove(key); } catch (_) {} });
    writeMeta({});
    try {
      localStorage.removeItem(SHARED_SYNC_META_KEY);
      localStorage.removeItem(SYNC_LEASE_KEY);
    } catch (_) {}
  }

  let loggingOut=false;
  async function logout() {
    if (!account || loggingOut) return;
    const ownerId=identity(account);
    loggingOut=true;
    try {
      for(let n=0;syncing&&n<60;n++)await sleep(50);
      if(!account||identity(account)!==ownerId)return;
      if(!await syncNow()){
        window.alert('저장 확인이 필요해요. 아직 로그아웃되지 않았어요. 선생님에게 알려 주세요.');
        return;
      }
      if(!account||identity(account)!==ownerId||!ownsLocalState(account))return;
      const path=account.role==='teacher'?'/api/teacher/auth/logout':'/api/account/logout';
      const {response,body}=await api(path,{method:'POST',body:'{}'});
      if(!response.ok||!body?.ok)throw Error('logout_failed');
      if(!account||identity(account)!==ownerId||!ownsLocalState(account))return;
    } catch {
      window.alert('로그아웃을 확인하지 못했어요. 기기를 넘기기 전에 연결을 확인하고 다시 시도해 주세요.');
      return;
    } finally {
      loggingOut=false;
    }
    account = null;
    emitAccountChanged();
    economySummary = null;
    economySummaryLoaded = false;
    releaseLocalState();
    clearLocalAccountProgress();
    location.reload();
  }

  function ensureGuestAccount({publicRanking=true,signal}={}) {
    if(account)return Promise.resolve(true);
    if(guestPending)return guestPending;
    const task=async()=>{
      await initialSession;
      if(signal?.aborted||account)return !!account;
      if(!guestEnabled||!available||loggingOut)return false;
      // Re-read the cookie under the cross-tab lock; another tab may have
      // provisioned or logged in while this tab waited.
      await checkSession();
      if(signal?.aborted||account)return !!account;
      if(!guestEnabled||!available)return false;
      // An expired registered session must not cause an implicit conversion of
      // another student's data. Only migrate clearly unowned local progress.
      let local;
      try{
        if(localStorage.getItem(OWNER_KEY)||readMeta().loginId||readSharedSyncMeta().loginId)return false;
        local=collectState();
      }catch{return false;}
      const {response,body}=await api('/api/account/guest',{
        method:'POST',body:JSON.stringify({publicRanking}),signal
      });
      if(signal?.aborted)return false;
      if(response.status===409){await checkSession();return !!account;}
      if(!response.ok||!body.ok||!body.account?.guest)return false;
      if(account)return false;
      // Initialize the account and vault via the same isolation flow. Device
      // progress with no account owner can be kept; never import weekly events,
      // competitive results, another student's nickname or wardrobe ownership.
      account=body.account;
      const owner=account;
      restoreWardrobe(body);
      await resumeStudent(body);
      if(account!==owner||!ownsLocalState(owner))return false;
      if(local&&hasMeaningfulProgress(local)){
        applyCloudState({...body.state,profile:{...local.profile,nickname:owner.nickname},
          sproutPower:local.sproutPower,playHistory:local.playHistory,avatarV4:local.avatarV4});
        scheduleSync();
      }
      emitAccountChanged();
      renderSlot();
      return !!account;
    };
    const coordinated=async()=>{
      await initialSession;
      if(account||signal?.aborted)return !!account;
      if(navigator.locks?.request)
        return navigator.locks.request('kidscade-guest-create-v1',{mode:'exclusive',...(signal?{signal}:{})},task);
      const key='kc_guest_creation_lease_v1';
      for(let attempt=0;attempt<12&&!signal?.aborted;attempt++){
        if(claimFallbackSyncLease(key,false)){
          try{return await task();}finally{releaseFallbackSyncLease(key);}
        }
        await sleep(250);
      }
      return false; // fail open for gameplay, never for account creation
    };
    guestPending=coordinated().catch(()=>false).finally(()=>{guestPending=null;});
    return guestPending;
  }

  async function checkSession() {
    try {
      let { response, body } = await api('/api/account/me');
      guestEnabled=response.headers?.get?.('x-kidscade-guest')==='1';
      if (!response.ok || !body.ok) {
        const teacherSession = await api('/api/teacher/auth/me');
        if (teacherSession.response.status===401 && teacherSession.response.headers?.get?.('x-kidscade-google')==='1') {
          const modal=ensureModal();
          if(!modal.querySelector('[data-google-start]')){
            const button=document.createElement('button');
            button.type='button';
            button.className='kca-qr-start';
            button.dataset.googleStart='1';
            button.textContent='Google 계정으로 시작하기';
            button.onclick=async()=>{
              if(account)return;
              try{await (await import('/app/platform/google-student.js')).beginGoogle();}
              catch{button.textContent='Google 연결 실패 · 다시 시도';}
            };
            modal.querySelector('.kca-qr-start')?.after(button);
          }
        }
        if (teacherSession.response.status===401 && teacherSession.response.headers?.get?.('x-kidscade-invites')==='1') {
          const modal=ensureModal();
          if(!modal.querySelector('[data-class-join]')){
            const join=document.createElement('button');
            join.type='button';
            join.className='kca-qr-start';
            join.dataset.classJoin='1';
            join.textContent='학급 코드로 가입하기';
            join.onclick=()=>showJoin();
            modal.querySelector('.kca-qr-start')?.after(join);
          }
          const match=location.hash.match(/^#join=([A-Z2-9]{10})$/);
          if(match){
            history.replaceState(null,'',location.pathname+location.search);
            showJoin(match[1]);
          }
        }
        if (teacherSession.response.ok && teacherSession.body.ok && teacherSession.body.account) {
          response = teacherSession.response;
          body = teacherSession.body;
        }
      }
      if (response.status === 503 && ['account_schema_not_ready','account_secret_not_configured','account_database_not_configured','teacher_schema_not_ready'].includes(body.error)) {
        available = false;
        return;
      }
      if (!response.ok || !body.ok || !body.account) {
        account = null;
        emitAccountChanged();
        economySummary = null;
        economySummaryLoaded = false;
        renderSlot();
        return;
      }
      account = body.account;
      restoreWardrobe(body);
      emitAccountChanged();
      const joinHash=account.personal&&location.hash.match(/^#join=([A-Z2-9]{10})$/);
      if(joinHash){history.replaceState(null,'',location.pathname+location.search);}
      if (await resumeStudent(body)) { renderSlot(); if(joinHash)attachPersonalClass(joinHash[1]); return; }
      if(joinHash)attachPersonalClass(joinHash[1]);
      const meta = readMeta();
      const revision = Number(account.revision || 0);
      if (revision > 0 && (meta.loginId !== account.loginId || Number(meta.revision || -1) !== revision)) {
        applyCloudState(body.state || {});
        writeMeta({ loginId: account.loginId, revision });
        location.reload();
        return;
      }
      if (revision === 0 && hasMeaningfulProgress()) await syncNow();
      renderSlot();
      if (account.role !== 'teacher') loadEconomySummary();
    } catch (_) {
      renderSlot();
    }
  }

  function watchUi() {
    let attempts = 0;
    const timer = setInterval(() => {
      attempts += 1;
      if (renderSlot() || attempts > 100 || !available) clearInterval(timer);
    }, 200);
    const observer = new MutationObserver(() => renderSlot());
    observer.observe(document.body, { childList:true, subtree:true });
  }

  function start() {
    installStyles();
    ensureModal();
    watchUi();
    const qrToken = takeQrTokenFromLocation();
    if (qrToken) initialSession=loginWithQrToken(qrToken, { automatic:true });
    else initialSession=checkSession();
    document.addEventListener('kidscade:achievement-unlocked', scheduleSync);
    document.addEventListener('kidscade:achievements-changed', scheduleSync);
    document.addEventListener('kidscade:favorites-changed', scheduleSync);
    document.addEventListener('kidscade:recents-changed', scheduleSync);
    document.addEventListener('kidscade:profile-history-changed', scheduleSync);
    document.addEventListener('kidscade:storage-changed', scheduleSync);
    window.addEventListener('storage', event => {
      if (event.key === OWNER_KEY && account?.role === 'student' && !ownsLocalState(account)) {
        pauseStudentSync(account,'account_changed');
        return;
      }
      if (event.key?.startsWith(VAULT_PREFIX)) return;
      if (event.key === SHARED_SYNC_META_KEY || event.key === SYNC_LEASE_KEY || event.key === 'kc_guest_creation_lease_v1') return;
      scheduleSync();
    });
    document.addEventListener('kidscade:session-ended', releaseLocalState);
    window.addEventListener('online', scheduleSync);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && account?.role === 'student' && (syncTimer || syncing))
        checkpoint(account,collectState());
    });
    window.addEventListener('pagehide', () => {
      if (account?.role !== 'student' || !cloudBase || (!syncTimer && !syncing)) return;
      checkpoint(account,collectState());
    });
  }

  window.KidscadeAccount = Object.freeze({
    collectState,
    hasMeaningfulProgress,
    sync: syncNow,
    login: openLogin,
    ensureGuestAccount,
    get guestEnabled(){return guestEnabled;},
    get account() { return account; }
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once:true });
  else start();
})();
