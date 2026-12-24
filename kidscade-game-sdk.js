((factory) => {
  const root = typeof window !== 'undefined' ? window : null;
  const api = factory(root);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) {
    root.KidscadeGame = api;
    api.autoInit();
  }
})(root => {
  'use strict';

  const VERSION = 1;
  const STORAGE_PREFIX = 'kidscade_game_v1:';
  const EVENT_TYPE = 'kidscade:game-event';
  const ERROR_TYPE = 'kidscade:game-error';
  const CLOSE_TYPE = 'kidscade:close-game';
  const STYLE_ID = 'kidscade-game-shell-style';
  const DEFAULTS = Object.freeze({
    id: '',
    title: '',
    shell: false,
    restart: true,
    mute: true,
    pauseable: false,
    orientation: 'any'
  });

  let options = { ...DEFAULTS };
  let initialized = false;
  let startedAt = 0;
  let paused = false;
  let ended = false;
  let muted = false;
  let menuOpen = false;
  let pauseHandlers = null;
  const cleanupHandlers = new Set();
  let exitLifecycleInstalled = false;
  let errorReportingInstalled = false;
  let shellMountPending = false;

  const now = () => root?.performance?.now?.() ?? Date.now();
  const cleanToken = value => String(value || '').trim().toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '');
  const finite = value => Number.isFinite(Number(value)) ? Number(value) : null;
  const RESULT_SCOPES = new Set(['match','session','run','stage','shift','mission','campaign','creation']);
  const RESULT_STATUSES = new Set(['completed','failed','abandoned']);
  const RESULT_OUTCOMES = new Set(['win','loss','draw','clear','fail']);
  const cleanEventToken = value => String(value || '').trim().toLowerCase().replace(/[^a-z0-9._-]+/g, '');

  function storageKey(id, name) {
    const gameId = cleanToken(id);
    const field = cleanToken(name);
    if (!gameId || !field) throw new Error('KidscadeGame storage requires game id and field name.');
    return `${STORAGE_PREFIX}${gameId}:${field}`;
  }

  function localStorageSafe() {
    try { return root?.localStorage || null; } catch (_) { return null; }
  }

  function readJson(key, fallback = null) {
    try {
      const raw = localStorageSafe()?.getItem(key);
      return raw === null || raw === undefined ? fallback : JSON.parse(raw);
    } catch (_) {
      return fallback;
    }
  }

  function writeJson(key, value) {
    try {
      localStorageSafe()?.setItem(key, JSON.stringify(value));
      return true;
    } catch (_) {
      return false;
    }
  }

  function parentOrigin() {
    try { return root?.location?.origin || '*'; } catch (_) { return '*'; }
  }

  function embedded() {
    try { return Boolean(root?.parent && root.parent !== root); } catch (_) { return false; }
  }

  function post(type, detail = {}) {
    const payload = {
      type,
      version: VERSION,
      gameId: options.id || '',
      detail: { ...detail, gameId: options.id || '' }
    };
    if (embedded()) {
      try {
        root.parent.postMessage(payload, parentOrigin());
        return true;
      } catch (_) {}
    }
    try {
      root?.document?.dispatchEvent(new CustomEvent(type, { detail: payload.detail }));
      return true;
    } catch (_) {
      return false;
    }
  }

  function emit(name, detail = {}) {
    const payload = { event: name, ...detail };
    post(EVENT_TYPE, payload);
    try {
      root?.document?.dispatchEvent(new CustomEvent(`kidscade:game-${name}`, {
        detail: { ...payload, gameId: options.id || '' }
      }));
    } catch (_) {}
    return payload;
  }

  function cleanErrorMessage(value) {
    return String(value?.message || value || '').replace(/\s+/g, ' ').trim().slice(0, 180);
  }

  function ignorableError(message) {
    return /ResizeObserver loop|AbortError|play\(\) request was interrupted|not allowed by the user agent/i.test(String(message || ''));
  }

  function reportError(error, errorOptions = {}) {
    const message = cleanErrorMessage(error);
    if (!message || ignorableError(message)) return false;
    const code = String(errorOptions.code || 'GAME_ERROR').toUpperCase().replace(/[^A-Z0-9_-]+/g, '_').slice(0, 32) || 'GAME_ERROR';
    post(ERROR_TYPE, {
      code,
      fatal: errorOptions.fatal !== false,
      message
    });
    return true;
  }

  function installErrorReporting() {
    if (errorReportingInstalled || !root?.addEventListener) return false;
    errorReportingInstalled = true;
    root.addEventListener('error', event => {
      if (!event?.error) return;
      reportError(event.error, { code:'RUNTIME_ERROR', fatal:true });
    });
    root.addEventListener('unhandledrejection', event => {
      reportError(event?.reason, { code:'UNHANDLED_REJECTION', fatal:true });
    });
    return true;
  }

  function currentAudioSettings() {
    try {
      return root?.KidscadeAudio?.getSettings?.() || { muted };
    } catch (_) {
      return { muted };
    }
  }

  function applyMuted(value, { emitEvent = true } = {}) {
    muted = Boolean(value);
    try {
      if (root?.KidscadeAudio?.setMuted) muted = Boolean(root.KidscadeAudio.setMuted(muted));
    } catch (_) {}
    try {
      root?.document?.querySelectorAll?.('audio,video').forEach(media => { media.muted = muted; });
    } catch (_) {}
    if (emitEvent) {
      try {
        root?.document?.dispatchEvent(new CustomEvent('kidscade:mute-changed', {
          detail: { muted, gameId: options.id || '' }
        }));
      } catch (_) {}
      emit('mute', { muted });
    }
    syncShell();
    return muted;
  }

  function setMuted(value) {
    return applyMuted(value);
  }

  function toggleMuted() {
    return setMuted(!muted);
  }

  function sound(key, soundOptions = {}) {
    return root?.KidscadeAudio?.play?.(key, soundOptions) || Promise.resolve({ ok:false, reason:'audio-manager-unavailable' });
  }

  function start(detail = {}) {
    if (!startedAt || ended) startedAt = now();
    ended = false;
    paused = false;
    emit('start', detail);
    syncShell();
    return state();
  }

  function pause(detail = {}) {
    if (paused) return state();
    paused = true;
    try { pauseHandlers?.pause?.(); } catch (_) {}
    emit('pause', detail);
    syncShell();
    return state();
  }

  function resume(detail = {}) {
    if (!paused) return state();
    paused = false;
    try { pauseHandlers?.resume?.(); } catch (_) {}
    emit('resume', detail);
    syncShell();
    return state();
  }

  function togglePause() {
    return paused ? resume({ source:'shell' }) : pause({ source:'shell' });
  }

  function registerPauseHandlers(handlers = {}) {
    pauseHandlers = {
      pause: typeof handlers.pause === 'function' ? handlers.pause : null,
      resume: typeof handlers.resume === 'function' ? handlers.resume : null
    };
    options.pauseable = Boolean(pauseHandlers.pause || pauseHandlers.resume);
    syncShell();
    return options.pauseable;
  }

  function installExitLifecycle() {
    if (exitLifecycleInstalled || !root?.addEventListener) return false;
    exitLifecycleInstalled = true;
    root.addEventListener('kidscade:game-exit', event => {
      dispose(event?.detail || {});
    });
    return true;
  }

  function registerCleanup(handler) {
    if (typeof handler !== 'function') return () => {};
    installExitLifecycle();
    cleanupHandlers.add(handler);
    return () => cleanupHandlers.delete(handler);
  }

  function dispose(detail = {}) {
    try { pauseHandlers?.pause?.(); } catch (_) {}
    for (const handler of [...cleanupHandlers]) {
      try { handler(detail); } catch (_) {}
    }
    cleanupHandlers.clear();
    try {
      root?.document?.querySelectorAll?.('audio,video').forEach(media => {
        try { media.pause?.(); } catch (_) {}
      });
    } catch (_) {}
    try { root?.speechSynthesis?.cancel?.(); } catch (_) {}
    paused = true;
    ended = true;
    syncShell();
    return true;
  }

  function bestRecord() {
    if (!options.id) return null;
    return readJson(storageKey(options.id, 'best'), null);
  }

  function score(value, scoreOptions = {}) {
    const numeric = finite(value);
    if (numeric === null) return { score:null, best:bestRecord()?.value ?? null, improved:false };
    const higherIsBetter = scoreOptions.higherIsBetter !== false;
    const previous = bestRecord();
    const previousValue = finite(previous?.value);
    const improved = previousValue === null || (higherIsBetter ? numeric > previousValue : numeric < previousValue);
    const next = improved
      ? { value:numeric, at:Date.now(), unit:String(scoreOptions.unit || ''), higherIsBetter }
      : previous;
    if (improved && options.id) writeJson(storageKey(options.id, 'best'), next);
    emit('score', { score:numeric, best:next?.value ?? numeric, improved, unit:String(scoreOptions.unit || '') });
    return { score:numeric, best:next?.value ?? numeric, improved };
  }

  function normalizeResultInput(detail = {}) {
    const rawScope = cleanEventToken(detail.scope);
    const scope = RESULT_SCOPES.has(rawScope) ? rawScope : '';
    const rawStatus = cleanEventToken(detail.status || 'completed');
    const status = RESULT_STATUSES.has(rawStatus) ? rawStatus : 'completed';
    const rawOutcome = cleanEventToken(detail.outcome ?? detail.result);
    const outcome = RESULT_OUTCOMES.has(rawOutcome) ? rawOutcome : '';
    return { scope, status, outcome };
  }

  function result(detail = {}) {
    const normalized = normalizeResultInput(detail);
    if (!normalized.scope) {
      console.warn?.('[KidscadeGame] result scope is missing or unsupported.');
      return false;
    }
    const scoreResult = Object.hasOwn(detail, 'score') ? score(detail.score, detail.scoreOptions || {}) : null;
    const elapsedMs = startedAt ? Math.max(0, now() - startedAt) : 0;
    const closesSession = detail.endsSession === true ||
      (detail.endsSession !== false && ['match','session','run','shift','mission','campaign'].includes(normalized.scope));
    if (closesSession) {
      ended = true;
      paused = false;
    }
    emit('result', {
      ...detail,
      scope:normalized.scope,
      status:normalized.status,
      outcome:normalized.outcome || null,
      scoreResult,
      elapsedMs:Math.round(elapsedMs)
    });
    syncShell();
    return {
      ...state(),
      scope:normalized.scope,
      status:normalized.status,
      outcome:normalized.outcome || null,
      scoreResult,
      elapsedMs
    };
  }

  function milestone(name, detail = {}) {
    const milestoneName = cleanEventToken(name);
    if (!milestoneName) return false;
    emit('milestone', { ...detail, name:milestoneName });
    return true;
  }

  function gameOver(detail = {}) {
    ended = true;
    paused = false;
    const scoreResult = Object.hasOwn(detail, 'score') ? score(detail.score, detail.scoreOptions || {}) : null;
    const elapsedMs = startedAt ? Math.max(0, now() - startedAt) : 0;
    emit('game-over', { ...detail, scoreResult, elapsedMs:Math.round(elapsedMs) });
    syncShell();
    return { ...state(), scoreResult, elapsedMs };
  }

  function cleanAchievementId(value) {
    return String(value || '').trim().toLowerCase().replace(/[^a-z0-9._-]+/g, '');
  }

  function achievement(id, detail = {}) {
    const achievementId = cleanAchievementId(id);
    if (!achievementId) return false;
    emit('achievement', { ...detail, achievementId, action:'unlock' });
    return true;
  }

  function achievementProgress(id, value, detail = {}) {
    const achievementId = cleanAchievementId(id);
    const numeric = finite(value);
    if (!achievementId || numeric === null) return false;
    emit('achievement', { ...detail, achievementId, action:'progress', value:numeric });
    return true;
  }

  function achievementIncrement(id, amount = 1, detail = {}) {
    const achievementId = cleanAchievementId(id);
    const numeric = finite(amount);
    if (!achievementId || numeric === null) return false;
    emit('achievement', { ...detail, achievementId, action:'increment', amount:Math.max(0, numeric) });
    return true;
  }

  function restart() {
    emit('restart', { source:'shell' });
    if (typeof options.onRestart === 'function') {
      options.onRestart();
      closeMenu();
      return true;
    }
    try {
      root?.location?.reload?.();
      return true;
    } catch (_) {
      return false;
    }
  }

  function exit() {
    emit('exit', { source:'shell' });
    if (embedded()) {
      post(CLOSE_TYPE, {});
      return true;
    }
    try {
      if (root?.history?.length > 1) {
        root.history.back();
        return true;
      }
    } catch (_) {}
    return false;
  }

  function state() {
    return Object.freeze({
      version:VERSION,
      id:options.id,
      title:options.title,
      started:Boolean(startedAt),
      startedAt,
      paused,
      pauseable:Boolean(pauseHandlers?.pause && pauseHandlers?.resume),
      ended,
      muted,
      embedded:embedded(),
      best:bestRecord()?.value ?? null
    });
  }

  function addStyles() {
    if (!root?.document || root.document.getElementById(STYLE_ID)) return;
    const style = root.document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      #kidscade-game-shell{position:fixed;right:max(10px,env(safe-area-inset-right));bottom:max(10px,env(safe-area-inset-bottom));z-index:2147483000;--kcgs-font:Pretendard,"Apple SD Gothic Neo","Noto Sans KR",system-ui,"맑은 고딕",sans-serif;font-family:var(--kcgs-font)}
      #kidscade-game-shell *{box-sizing:border-box}
      .kcgs-open{min-width:54px;height:44px;padding:0 13px;border:1px solid rgba(255,255,255,.28);border-radius:14px;background:rgba(15,23,42,.88);color:#fff;font:900 12px/1 var(--kcgs-font);box-shadow:0 8px 22px rgba(0,0,0,.22);backdrop-filter:blur(12px);cursor:pointer}
      .kcgs-panel{position:absolute;right:0;bottom:50px;width:min(270px,calc(100vw - 20px));padding:12px;border:1px solid rgba(148,163,184,.3);border-radius:18px;background:rgba(15,23,42,.96);color:#fff;box-shadow:0 18px 50px rgba(0,0,0,.35);backdrop-filter:blur(16px)}
      .kcgs-panel[hidden]{display:none!important}
      .kcgs-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px}
      .kcgs-title{min-width:0;font-size:12px;font-weight:950;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .kcgs-close{flex:none;width:44px;height:44px;border:0;border-radius:9px;background:rgba(255,255,255,.09);color:#fff;font-size:16px;cursor:pointer}
      .kcgs-grid{display:grid;grid-template-columns:1fr 1fr;gap:7px}
      .kcgs-btn{min-height:44px;padding:8px;border:1px solid rgba(255,255,255,.12);border-radius:12px;background:rgba(255,255,255,.08);color:#fff;font:850 12px/1.15 var(--kcgs-font);cursor:pointer}
      .kcgs-btn:hover{background:rgba(255,255,255,.14)}
      .kcgs-btn.danger{grid-column:1/-1;background:rgba(239,68,68,.18);border-color:rgba(248,113,113,.25)}
      .kcgs-btn[hidden]{display:none!important}
      @media(max-width:560px){#kidscade-game-shell{right:max(7px,env(safe-area-inset-right));bottom:max(7px,env(safe-area-inset-bottom))}.kcgs-open{padding:0 11px}}
    `;
    root.document.head?.appendChild(style);
  }

  function shellElement() {
    return root?.document?.getElementById('kidscade-game-shell') || null;
  }

  function syncShell() {
    const shell = shellElement();
    if (!shell) return;
    const muteButton = shell.querySelector('[data-kcgs="mute"]');
    const pauseButton = shell.querySelector('[data-kcgs="pause"]');
    if (muteButton) {
      const settings = currentAudioSettings();
      muteButton.textContent = settings.muted || muted ? '🔇 소리 켜기' : '🔊 소리 끄기';
      muteButton.hidden = options.mute === false;
    }
    if (pauseButton) {
      pauseButton.textContent = paused ? '▶ 계속하기' : 'Ⅱ 잠시 멈춤';
      pauseButton.hidden = !options.pauseable;
    }
  }

  function closeMenu() {
    const panel = shellElement()?.querySelector('.kcgs-panel');
    if (panel) panel.hidden = true;
    menuOpen = false;
  }

  function openMenu() {
    const panel = shellElement()?.querySelector('.kcgs-panel');
    if (panel) panel.hidden = false;
    menuOpen = true;
  }

  function scheduleShellMount() {
    if (!root?.document || shellMountPending || shellElement() || options.shell === false) return false;
    shellMountPending = true;
    const mount = () => {
      shellMountPending = false;
      mountShell();
    };
    if (root.document.readyState === 'loading') {
      root.document.addEventListener?.('DOMContentLoaded', mount, { once:true });
    } else {
      root.setTimeout?.(mount, 0);
    }
    return true;
  }

  function mountShell() {
    if (!root?.document || options.shell === false || shellElement()) return false;
    if (!root.document.body) {
      scheduleShellMount();
      return false;
    }
    shellMountPending = false;
    addStyles();
    const shell = root.document.createElement('div');
    shell.id = 'kidscade-game-shell';
    shell.innerHTML = `
      <button class="kcgs-open" type="button" aria-label="게임 메뉴 열기">☰ 메뉴</button>
      <div class="kcgs-panel" hidden>
        <div class="kcgs-head"><div class="kcgs-title"></div><button class="kcgs-close" type="button" aria-label="게임 메뉴 닫기">×</button></div>
        <div class="kcgs-grid">
          <button class="kcgs-btn" data-kcgs="pause" type="button" hidden>Ⅱ 잠시 멈춤</button>
          <button class="kcgs-btn" data-kcgs="mute" type="button">🔊 소리 끄기</button>
          <button class="kcgs-btn" data-kcgs="restart" type="button">↻ 다시 시작</button>
          <button class="kcgs-btn danger" data-kcgs="exit" type="button">게임 나가기</button>
        </div>
      </div>
    `;
    shell.querySelector('.kcgs-title').textContent = options.title || '게임 메뉴';
    shell.querySelector('.kcgs-open').addEventListener('click', () => menuOpen ? closeMenu() : openMenu());
    shell.querySelector('.kcgs-close').addEventListener('click', closeMenu);
    shell.querySelector('[data-kcgs="pause"]').addEventListener('click', togglePause);
    shell.querySelector('[data-kcgs="mute"]').addEventListener('click', toggleMuted);
    shell.querySelector('[data-kcgs="restart"]').addEventListener('click', restart);
    shell.querySelector('[data-kcgs="exit"]').addEventListener('click', exit);
    root.document.body.appendChild(shell);
    syncShell();
    return true;
  }

  function init(input = {}) {
    options = {
      ...DEFAULTS,
      ...options,
      ...input,
      id: cleanToken(input.id ?? options.id),
      title: String(input.title ?? options.title ?? '').trim()
    };
    if (!options.id) console.warn?.('[KidscadeGame] game id is missing.');
    initialized = true;
    muted = Boolean(currentAudioSettings().muted);
    try { root?.document?.documentElement?.setAttribute('data-kidscade-game', options.id || 'unknown'); } catch (_) {}
    if (options.orientation && options.orientation !== 'any') {
      try { root?.document?.documentElement?.setAttribute('data-kidscade-orientation', options.orientation); } catch (_) {}
    }
    installErrorReporting();
    installExitLifecycle();
    if (options.shell) mountShell();
    emit('ready', { title:options.title, orientation:options.orientation });
    return api;
  }

  function autoInit() {
    if (!root?.document) return;
    const script = root.document.currentScript ||
      Array.from(root.document.scripts || []).find(item => /(?:^|\/)kidscade-game-sdk\.js(?:\?|$)/.test(item.src || ''));
    if (!script?.dataset?.gameId || initialized) return;
    init({
      id:script.dataset.gameId,
      title:script.dataset.title || root.document.title || '',
      shell:script.dataset.shell !== 'false',
      restart:script.dataset.restart !== 'false',
      mute:script.dataset.mute !== 'false',
      orientation:script.dataset.orientation || 'any'
    });
  }

  // Explicit game hooks: only completed runs, never local lifetime scores.
  let seasonRun=null,seasonRevision=0,seasonListener=false,seasonNote=null;
  function seasonAccount(){
    try{const a=root?.parent?.KidscadeAccount?.account;return a?.role==='student'&&a.loginId?a.loginId:null;}catch(_){return null;}
  }
  function invalidateSeason(){
    seasonRevision++;seasonRun=null;
    try{seasonNote?.remove();}catch(_){}
    seasonNote=null;
  }
  function beginSeasonRun(eligible=true){
    invalidateSeason();
    if(!seasonListener&&root){
      try{
        const doc=root.parent.document;
        let last=seasonAccount();
        const changed=()=>{const next=seasonAccount();if(next!==last){last=next;invalidateSeason();}};
        doc.addEventListener('kidscade:account-changed',changed);
        root.addEventListener('pagehide',()=>{doc.removeEventListener('kidscade:account-changed',changed);invalidateSeason();seasonListener=false;},{once:true});
        seasonListener=true;
      }catch(_){return;}
    }
    const owner=seasonAccount();
    if(eligible&&owner&&options.id)seasonRun={owner,gameId:options.id,revision:seasonRevision};
  }
  async function finishSeasonRun(value,details,target){
    const run=seasonRun;seasonRun=null;
    if(!run||run.owner!==seasonAccount()||!Number.isSafeInteger(value)||value<0)return false;
    const valid=()=>run.revision===seasonRevision&&run.owner===seasonAccount();
    function message(text){
      if(!valid()||!target?.isConnected)return;
      try{
        if(!seasonNote){seasonNote=root.document.createElement('p');seasonNote.setAttribute('role','status');seasonNote.style.cssText='font-size:0.85rem;margin:8px 0;line-height:1.45';target.after(seasonNote);}
        seasonNote.textContent=text;
      }catch(_){}
    }
    message('시즌 기록 저장 중…');
    try{
      const response=await root.fetch('/api/account/game-records/submit',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json','x-kidscade-login':run.owner},body:JSON.stringify({gameId:run.gameId,metric:'performance',mode:'season_run_v1',loginId:run.owner,value,details})});
      const data=await response.json();
      const ok=response.ok&&data.ok;
      message(ok?'시즌 기록 저장 완료':'시즌 기록을 저장하지 못했어요.');
      return !!ok;
    }catch(_){message('시즌 기록을 저장하지 못했어요.');return false;}
  }

  const api = Object.freeze({
    VERSION,
    STORAGE_PREFIX,
    EVENT_TYPE,
    ERROR_TYPE,
    CLOSE_TYPE,
    cleanToken,
    storageKey,
    init,
    autoInit,
    mountShell,
    start,
    pause,
    resume,
    togglePause,
    registerPauseHandlers,
    registerCleanup,
    dispose,
    sound,
    reportError,
    setMuted,
    toggleMuted,
    score,
    result,
    milestone,
    gameOver,
    achievement,
    achievementProgress,
    achievementIncrement,
    bestRecord,
    beginSeasonRun,
    finishSeasonRun,
    restart,
    exit,
    state
  });
  return api;
});
