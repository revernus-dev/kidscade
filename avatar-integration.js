/* Kidscade avatar studio integration: V4 stable static main-card preview. */
(function () {
  'use strict';

  const V4_STUDIO_URL = 'avatar-v4.html?mode=account';
  const V4_CODE_KEY = 'kidscade_avatar_v4';
  const CHIBI_STUDIO_URL = '/teacher/character-3d-studio.html?mode=account';
  let activeStudioMode = 'v4';
  const canUseChibi = () => window.KidscadeAccount?.account?.role === 'teacher';
  const PREVIEW_KEY = 'kidscade-avatar-studio-preview';
  const PREVIEW_VERSION_KEY = 'kidscade-avatar-studio-preview-version';
  let overlay = null;
  let frame = null;
  let previewObserver = null;
  let liveRaf = 0;
  let liveImg = null;
  let liveShadow = null;
  let previewSuspended = false;
  let mediaGuardDoc = null;
  function externalGameActive() {
    const gameModal = document.getElementById('game-modal');
    const worldOverlay = document.getElementById('kidscade-life-world-overlay');
    return Boolean(
      (gameModal && !gameModal.classList.contains('hidden')) ||
      worldOverlay?.classList.contains('open')
    );
  }

  function studioPreviewShouldBeSilent() {
    return externalGameActive() && !overlay?.classList.contains('open');
  }

  function installMediaGuard() {
    let doc = null;
    try { doc = frame?.contentDocument || null; } catch (_) {}
    if (!doc || mediaGuardDoc === doc) return;
    mediaGuardDoc = doc;
    const stopHiddenMedia = event => {
      if (!studioPreviewShouldBeSilent()) return;
      const media = event.target;
      if (!media || !/^(AUDIO|VIDEO)$/.test(media.tagName || '')) return;
      try {
        if (!media.dataset.kcPreviewMuted) media.dataset.kcPreviewMuted = media.muted ? '1' : '0';
        media.muted = true;
        media.pause?.();
      } catch (_) {}
    };
    doc.addEventListener('play', stopHiddenMedia, true);
    doc.addEventListener('playing', stopHiddenMedia, true);
  }

  function silenceStudioMedia() {
    installMediaGuard();
    let doc = null;
    try { doc = frame?.contentDocument || null; } catch (_) {}
    if (!doc) return;
    doc.querySelectorAll('audio,video').forEach(media => {
      try {
        if (!media.dataset.kcPreviewMuted) media.dataset.kcPreviewMuted = media.muted ? '1' : '0';
        media.muted = true;
        media.pause?.();
      } catch (_) {}
    });
  }

  function restoreStudioMedia() {
    let doc = null;
    try { doc = frame?.contentDocument || null; } catch (_) {}
    if (!doc) return;
    doc.querySelectorAll('audio[data-kc-preview-muted],video[data-kc-preview-muted]').forEach(media => {
      try {
        media.muted = media.dataset.kcPreviewMuted === '1';
        delete media.dataset.kcPreviewMuted;
      } catch (_) {}
    });
  }

  function setPreviewSuspended(next) {
    next = Boolean(next);
    if (previewSuspended === next) {
      if (next) silenceStudioMedia();
      return;
    }
    previewSuspended = next;
    if (next) {
      silenceStudioMedia();
    } else {
      restoreStudioMedia();
    }
  }

  function v4Code() {
    try {
      const code=localStorage.getItem(V4_CODE_KEY);
      return typeof code==='string'&&/^(?:[0-9a-f]{9}|x[0-9a-n]{2}[0-9a-f][0-9a-n][0-9a-f][0-9a-n][0-9a-f]{3}[0-7])$/.test(code)?code:'000000000';
    } catch (_) { return '000000000'; }
  }
  const v4Version=code=>'pixel-v4.3:'+code;
  const v4Shop=Object.freeze({
    version:'pixel-v4.3',
    getPreviewDataURL:()=>window.KidscadeAvatarV4?.frame(v4Code(),'stand',0)||'',
    renderPreviewFrame:(mode,time,options)=>window.KidscadeAvatarV4?.frame(v4Code(),mode,time,options)||''
  });
  async function refreshV4Preview() {
    const code=v4Code(),runtime=window.KidscadeAvatarV4;
    if(!runtime)return '';
    try{
      await runtime.init();
      if(v4Code()!==code)return '';
      const data=runtime.frame(code,'stand',0);
      if(!isPreviewData(data))return '';
      window.KidscadeAvatarShop=v4Shop;
      if(localStorage.getItem(PREVIEW_KEY)!==data)localStorage.setItem(PREVIEW_KEY,data);
      if(localStorage.getItem(PREVIEW_VERSION_KEY)!==v4Version(code))localStorage.setItem(PREVIEW_VERSION_KEY,v4Version(code));
      ensurePreviewLayer();
      if(externalGameActive())showPlayerPortrait();
      return data;
    }catch(_){return ''}
  }
  function showPlayerPortrait() {
    const header=document.querySelector('#game-modal .modal-header');
    if(!header)return;
    const data=storedPreview();
    let img=header.querySelector('.kc-game-portrait');
    if(!data){img?.remove();return}
    if(!img){
      img=document.createElement('img');
      img.className='kc-game-portrait';img.alt='';
      img.style.cssText='width:34px;height:34px;object-fit:cover;object-position:center 18%;border-radius:50%;background:#e2efdb;flex:none;margin-right:7px;pointer-events:none';
      header.prepend(img);
    }
    if(img.src!==data)img.src=data;
    document.dispatchEvent(new CustomEvent('kidscade:portrait-ready'));
  }
  document.addEventListener('kidscade:account-changed',()=>document.querySelector('.kc-game-portrait')?.remove());
  document.addEventListener('kidscade:game-portrait',showPlayerPortrait);
  let victoryTimer;
  document.addEventListener('kidscade:portrait-win',()=>{
    const img=document.querySelector('#game-modal .kc-game-portrait');
    const runtime=window.KidscadeAvatarV4;
    if(!img||!externalGameActive()||!runtime?.ready||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
    try{
      const frame=runtime.frame(v4Code(),'victory',0.3);
      if(!isPreviewData(frame))return;
      img.src=frame;
      clearTimeout(victoryTimer);
      victoryTimer=setTimeout(()=>{if(img.isConnected&&externalGameActive())showPlayerPortrait()},1300);
    }catch{ /* game result processing must not depend on optional artwork */ }
  });
  function ownedSummary() {
    return '새싹 옷장 V4.5 · 180종';
  }

  function equippedSummary() {
    const code=v4Code(),runtime=window.KidscadeAvatarV4;
    const parts=code&&runtime?.decode(code);
    return parts?runtime.groups[3][parts[3]+1]+' · '+runtime.groups[5][parts[5]+1]:'교복 · 운동화 · 자 · 교과서';
  }

  function isPreviewData(data) {
    return typeof data === 'string' && data.startsWith('data:image/png');
  }

  function storedPreview() {
    try {
      const data = localStorage.getItem(PREVIEW_KEY) || '';
      if (!isPreviewData(data)) return '';
      const code=v4Code();
      if (localStorage.getItem(PREVIEW_VERSION_KEY) !== v4Version(code)) return '';
      return data;
    } catch (_) {
      return '';
    }
  }

  function ensureGuestDefaultPreview() { return refreshV4Preview(); }
  function installStyles() {
    if (document.getElementById('kidscade-avatar-live-style')) return;
    const style = document.createElement('style');
    style.id = 'kidscade-avatar-live-style';
    style.textContent = `
      #kidscade-avatar-studio-overlay{position:fixed;left:-10000px;top:0;width:16px;height:16px;z-index:30000;background:rgba(18,14,28,.82);backdrop-filter:blur(9px);opacity:0;pointer-events:none;overflow:hidden;padding:0;box-sizing:border-box}
      #kidscade-avatar-studio-overlay.open{left:0;top:0;width:100vw;height:100vh;opacity:1;pointer-events:auto;overflow:visible;padding:12px;display:grid;grid-template-rows:auto minmax(0,1fr)}
      #kidscade-avatar-studio-bar{max-width:1420px;width:100%;margin:0 auto;background:#2d2640;color:white;border-radius:18px 18px 0 0;padding:10px 12px 10px 16px;box-sizing:border-box;display:flex;align-items:center;justify-content:space-between;gap:10px;box-shadow:0 12px 30px rgba(0,0,0,.22)}
      #kidscade-avatar-studio-bar .kc-avatar-mode-nav{display:flex;align-items:center;gap:5px;padding:4px;border-radius:14px;background:rgba(255,255,255,.12)}
      #kidscade-avatar-studio-bar .kc-avatar-mode-nav button{border:0;border-radius:11px;min-width:76px;min-height:37px;padding:7px 15px;background:transparent;color:#f2eaff;font-size:.84rem;font-weight:900;cursor:pointer}
      #kidscade-avatar-studio-bar .kc-avatar-mode-nav button[aria-pressed=true]{background:#fffaf4;color:#4a2e76;box-shadow:0 4px 12px rgba(22,10,52,.15)}
      #kidscade-avatar-studio-bar .kc-avatar-mode-nav button:disabled{opacity:.46;cursor:not-allowed}
      @media(max-width:600px){#kidscade-avatar-studio-bar{flex-wrap:wrap!important;gap:8px!important}#kidscade-avatar-studio-bar .kc-avatar-mode-nav{order:3;width:100%;justify-content:center}#kidscade-avatar-studio-bar .kc-avatar-mode-nav button{flex:1}}
      #kidscade-avatar-studio-bar strong{font-size:1rem}#kidscade-avatar-studio-bar span{font-size:.76rem;opacity:.8;margin-left:8px}
      #kidscade-avatar-studio-close{border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.12);color:#fff;border-radius:12px;padding:9px 14px;font-weight:900;cursor:pointer}
      #kidscade-avatar-studio-frame{display:block;max-width:1420px;width:100%;height:100%;margin:0 auto;border:0;border-radius:0 0 18px 18px;background:#f8f5fa;box-shadow:0 16px 40px rgba(0,0,0,.28)}
      #avatar-plaza-preview > :not(#kidscade-deluxe-avatar-preview):not(#avatar-open-btn){display:none!important}
      #kidscade-deluxe-avatar-preview .kidscade-avatar-live-stage{position:absolute;inset:0;overflow:hidden;border-radius:inherit;pointer-events:none}
      #kidscade-deluxe-avatar-preview .kidscade-avatar-live-img{position:absolute;left:50%;bottom:-1%;width:min(78%,240px);height:92%;object-fit:contain;image-rendering:pixelated;image-rendering:crisp-edges;transform-origin:50% 92%;filter:drop-shadow(0 12px 12px rgba(38,26,56,.16))}
      #kidscade-deluxe-avatar-preview .kidscade-avatar-live-shadow{position:absolute;left:50%;bottom:5.5%;width:30%;height:8px;border-radius:50%;background:rgba(52,42,65,.14);filter:blur(2px);transform:translateX(-50%);transform-origin:center}
      #kidscade-deluxe-avatar-preview .kidscade-avatar-empty{position:absolute;inset:0;display:grid;place-items:center;font-weight:900;color:#756c86;font-size:.85rem}
      #avatar-plaza-preview .avatar-preview-edit{position:absolute!important;right:12px!important;bottom:12px!important;left:auto!important;top:auto!important;z-index:80!important;display:inline-flex!important;align-items:center;justify-content:center;min-height:40px!important;width:auto!important;padding:0 16px!important;border:2px solid rgba(255,255,255,.92)!important;border-radius:999px!important;background:linear-gradient(135deg,#8b5cf6 0%,#a855f7 48%,#ec4899 100%)!important;color:#fff!important;font-size:.74rem!important;font-weight:1000!important;letter-spacing:-.01em!important;box-shadow:0 9px 20px rgba(83,51,145,.32),inset 0 1px 0 rgba(255,255,255,.22)!important;pointer-events:auto!important;opacity:1!important;visibility:visible!important;transition:transform .16s ease,box-shadow .16s ease!important}
      #avatar-plaza-preview .avatar-preview-edit:hover{transform:translateY(-2px)!important;box-shadow:0 13px 26px rgba(83,51,145,.38),inset 0 1px 0 rgba(255,255,255,.24)!important}
      @media(max-width:700px){#kidscade-avatar-studio-overlay{padding:0}#kidscade-avatar-studio-bar{border-radius:0;padding:8px 10px}#kidscade-avatar-studio-bar span{display:none}#kidscade-avatar-studio-frame{border-radius:0}}
      @media(prefers-reduced-motion:reduce){#kidscade-deluxe-avatar-preview .kidscade-avatar-live-img{transition:none!important}}
    `;
    document.head.appendChild(style);
  }

  function purgeLegacyPreview(host, keep) {
    for (const child of [...host.children]) {
      if (child !== keep && child.id !== 'avatar-open-btn') child.remove();
    }
  }

  function ensurePreviewEditButton(host) {
    if (!host) return null;
    let button = host.querySelector('#avatar-open-btn');
    if (!button) {
      button = document.createElement('button');
      button.id = 'avatar-open-btn';
      button.type = 'button';
      button.className = 'avatar-open-btn avatar-preview-edit';
      host.appendChild(button);
    }
    button.classList.add('avatar-open-btn','avatar-preview-edit');
    if (button.textContent !== '👕 꾸미기') button.textContent = '👕 꾸미기';
    button.setAttribute('aria-label','내 캐릭터 꾸미기');
    return button;
  }

  function hideBrokenPreview(layer) {
    if (liveImg) {
      liveImg.style.display = 'none';
      liveImg.style.transform = 'translateX(-50%)';
    }
    if (liveShadow) liveShadow.style.display = 'none';
    const empty = layer?.querySelector('.kidscade-avatar-empty');
    if (empty) empty.style.display = 'grid';
  }

  let sceneOwner,sceneTimer,sceneRequest=0,currentScene;
  function paintHomeScene(scene){
    currentScene=scene;
    clearTimeout(sceneTimer);
    const stage=document.querySelector('#kidscade-deluxe-avatar-preview .kidscade-avatar-live-stage');
    if(!scene){if(stage){stage.style.background='';delete stage.dataset.landscape;}return}
    if(stage)import('/app/platform/season-shop.js').then(mod=>{
      if(currentScene===scene)mod.paintScene(stage,scene);
    }).catch(()=>{});
    if(scene.expires){
      const remaining=scene.expires-Date.now();
      if(remaining<=0)return paintHomeScene(null);
      sceneTimer=setTimeout(()=>paintHomeScene(remaining>2147483647?scene:{tile:0}),Math.min(remaining,2147483647));
    }
  }
  async function refreshHomeScene(){
    const account=window.KidscadeAccount?.account;
    const login=account?.role==='student'?account.loginId:null;
    if(login===sceneOwner)return;
    const version=++sceneRequest;
    sceneOwner=login;
    paintHomeScene(null);
    if(!login)return;
    try{
      const res=await fetch('/api/account/game-records/shop',{headers:{'x-kidscade-login':login,'x-kidscade-outfit':'1'},cache:'no-store'});
      const data=await res.json();
      if(version===sceneRequest&&res.ok)paintHomeScene(data.items.find(i=>i.worn&&i.tile!=null));
    }catch{/* Keep the local portrait available offline. */}
  }
  document.addEventListener('kidscade:account-changed',refreshHomeScene);
  document.addEventListener('kidscade:scene-change',e=>{
    if(sceneOwner&&sceneOwner===window.KidscadeAccount?.account?.loginId){
      ++sceneRequest;
      paintHomeScene(e.detail);
    }
  });
  function ensurePreviewLayer() {
    const host = document.getElementById('avatar-plaza-preview');
    if (!host) return;
    host.style.position = 'relative';
    ensurePreviewEditButton(host);
    let layer = host.querySelector('#kidscade-deluxe-avatar-preview');
    if (!layer) {
      layer = document.createElement('div');
      layer.id = 'kidscade-deluxe-avatar-preview';
      Object.assign(layer.style, {
        position: 'absolute', inset: '0', zIndex: '20', pointerEvents: 'none',
        borderRadius: 'inherit', overflow: 'hidden',
        background: 'linear-gradient(180deg,rgba(255,255,255,.06),rgba(124,92,255,.03))'
      });
      layer.innerHTML = `
        <div class="kidscade-avatar-live-stage">
          <div class="kidscade-avatar-live-shadow"></div>
          <img class="kidscade-avatar-live-img" alt="" draggable="false">
          <div class="kidscade-avatar-empty">👤 캐릭터를 꾸며보세요</div>
        </div>`;
      host.appendChild(layer);
      paintHomeScene(currentScene);
    }
    refreshHomeScene();
    purgeLegacyPreview(host, layer);
    const editButton = ensurePreviewEditButton(host);
    if (editButton && editButton !== host.lastElementChild) host.appendChild(editButton);
    liveImg = layer.querySelector('.kidscade-avatar-live-img');
    liveShadow = layer.querySelector('.kidscade-avatar-live-shadow');
    const empty = layer.querySelector('.kidscade-avatar-empty');
    const data = storedPreview();

    if (liveImg && liveImg.dataset.kidscadeErrorGuard !== '1') {
      liveImg.dataset.kidscadeErrorGuard = '1';
      liveImg.addEventListener('error', () => {
        try {
          const current = liveImg?.getAttribute('src') || '';
          if (current && current === localStorage.getItem(PREVIEW_KEY)) {
            localStorage.removeItem(PREVIEW_KEY);
            localStorage.removeItem(PREVIEW_VERSION_KEY);
          }
        } catch (_) {}
        liveImg?.removeAttribute('src');
        hideBrokenPreview(layer);
        setTimeout(() => ensureGuestDefaultPreview().then(ensurePreviewLayer).catch(() => {}), 0);
      });
    }

    if (!data && liveImg?.getAttribute('src')) liveImg.removeAttribute('src');
    if (data && liveImg && liveImg.getAttribute('src') !== data) liveImg.src = data;
    const hasImage = !!liveImg?.getAttribute('src');
    if (liveImg) liveImg.style.display = hasImage ? 'block' : 'none';
    if (liveShadow) liveShadow.style.display = hasImage ? 'block' : 'none';
    if (empty) {
      empty.style.display = hasImage ? 'none' : 'grid';
      const signedIn=!!window.KidscadeAccount?.account;
      const message=signedIn?'내 캐릭터 · 꾸미기에서 다시 불러오기':'로그인하면 내 캐릭터를 저장할 수 있어요';
      if(empty.textContent!==message)empty.textContent=message;
    }

    const summary = document.getElementById('avatar-collection-summary');
    const collectionText = ownedSummary();
    if (summary && summary.textContent !== collectionText) summary.textContent = collectionText;
    const equipped = document.getElementById('avatar-equipped-summary');
    const equippedText = equippedSummary();
    if (equipped && equipped.textContent !== equippedText) equipped.textContent = equippedText;
  }

  function watchPreview() {
    const host = document.getElementById('avatar-plaza-preview');
    if (!host || previewObserver) return;
    previewObserver = new MutationObserver(() => queueMicrotask(ensurePreviewLayer));
    previewObserver.observe(host, { childList: true });
  }

  function closeStudio() {
    if (!overlay) return;
    if (activeStudioMode === '3d' || activeStudioMode === 'v4') {
      // Reclaim the 3D WebGL context immediately on close (shared iPads).
      frame?.setAttribute('src','about:blank');
      activeStudioMode = 'v4';
      overlay.querySelectorAll('[data-kc-avatar-mode]').forEach(button=>
        button.setAttribute('aria-pressed',String(button.dataset.kcAvatarMode==='v4'))
      );
    }
    overlay.classList.remove('open');
    overlay.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = overlay.dataset.prevOverflow || '';
  }

  function buildOverlay() {
    if (overlay) return;
    installStyles();
    overlay = document.createElement('div');
    overlay.id = 'kidscade-avatar-studio-overlay';
    overlay.setAttribute('aria-hidden', 'true');
    overlay.innerHTML = `
      <div id="kidscade-avatar-studio-bar">
        <div><strong>내 캐릭터 꾸미기</strong></div>
        <div class="kc-avatar-mode-nav" role="group" aria-label="캐릭터 종류">
          <button type="button" data-kc-avatar-mode="v4" aria-pressed="true">새싹 캐릭터</button>
          <button type="button" data-kc-avatar-mode="3d" aria-pressed="false" hidden style="display:none">3D Chibi</button>
        </div>
        <button id="kidscade-avatar-studio-close" type="button">닫기 ✕</button>
      </div>
      <iframe id="kidscade-avatar-studio-frame" title="새싹 옷장" src="about:blank"></iframe>`;
    document.body.appendChild(overlay);
    frame = overlay.querySelector('#kidscade-avatar-studio-frame');
    overlay.querySelector('#kidscade-avatar-studio-close').addEventListener('click', closeStudio);
    overlay.querySelectorAll('[data-kc-avatar-mode]').forEach(button=>
      button.addEventListener('click',()=>changeStudioMode(button.dataset.kcAvatarMode))
    );
    overlay.addEventListener('pointerdown', e => { if (e.target === overlay) closeStudio(); });
    frame.addEventListener('load', () => { mediaGuardDoc = null; });
    syncChibiAccess();
  }

  function syncChibiAccess() {
    const button = overlay?.querySelector('[data-kc-avatar-mode="3d"]');
    const allowed = canUseChibi();
    if (button) { button.hidden = !allowed; button.style.display = allowed ? '' : 'none'; }
    if (!allowed && activeStudioMode === '3d') {
      changeStudioMode('v4');
      closeStudio();
    }
  }
  document.addEventListener('kidscade:account-changed', syncChibiAccess);

  function changeStudioMode(mode) {
    if (mode === '2d') mode = 'v4';
    if (mode !== '3d' && mode !== 'v4') return false;
    if (mode === '3d' && !canUseChibi()) return false;
    buildOverlay();
    const src=frame?.getAttribute('src')||'';
    if (mode !== activeStudioMode ||
        (!src||src.startsWith('about:blank'))) {
      activeStudioMode = mode;
      const nextSrc=mode === '3d' ? CHIBI_STUDIO_URL : V4_STUDIO_URL;
      // The original pixel avatar lazy-loader may still own initial iframe
      // activation. Point its deferred source at the requested mode too.
      if(frame.dataset.kidscadeDeferred==='1')frame.dataset.kidscadeDeferredSrc=nextSrc;
      frame.src = nextSrc;
    }
    overlay.querySelectorAll('[data-kc-avatar-mode]').forEach(button=>{
      const chosen=button.dataset.kcAvatarMode===mode;
      button.setAttribute('aria-pressed',String(chosen));
      button.classList.toggle('active',chosen);
    });
    frame.title=mode==='3d'?'3D Chibi 캐릭터 꾸미기':'캐릭터 꾸미기';
    return true;
  }

  function openStudio(mode='v4') {
    if (mode === '3d' && !canUseChibi()) mode = 'v4';
    buildOverlay();
    if (!changeStudioMode(mode)) return;
    setPreviewSuspended(false);
    overlay.dataset.prevOverflow = document.body.style.overflow || '';
    document.body.style.overflow = 'hidden';
    overlay.classList.add('open');
    overlay.setAttribute('aria-hidden', 'false');
  }

  document.addEventListener('visibilitychange',()=>{
    const blocked=studioPreviewShouldBeSilent();
    setPreviewSuspended(blocked);
  });
  function startLivePreview() {
    // The lobby/profile card is a diagnostic-quality static preview.
    // Do not swap pose PNGs or apply sub-pixel walk/jump transforms here:
    // on mobile Safari that made the 128px pixel avatar visibly tremble.
    if (liveRaf) cancelAnimationFrame(liveRaf);
    liveRaf = 0;
    ensurePreviewLayer();
    if (liveImg) liveImg.style.transform = 'translateX(-50%)';
    if (liveShadow) {
      liveShadow.style.transform = 'translateX(-50%) scale(1)';
      liveShadow.style.opacity = '.95';
    }
  }

  document.addEventListener('click', event => {
    const button = event.target.closest?.('#avatar-open-btn');
    if (!button) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    openStudio();
  }, true);

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && overlay?.classList.contains('open')) {
      event.preventDefault();
      event.stopImmediatePropagation();
      closeStudio();
    }
  }, true);

  window.addEventListener('message', event => {
    if (event.origin !== location.origin || event.source !== frame?.contentWindow) return;
    if (event.data?.type === 'kidscade:avatar-switch-mode') {
      changeStudioMode(event.data.mode);
      return;
    }
    if (activeStudioMode === 'v4' && event.data?.type === 'kidscade:avatar-v4-launch-goal') {
      if(!overlay?.classList.contains('open'))return;
      const {slot,option}=event.data;
      const reward=window.KidscadeAvatarRewards?.getReward?.(slot,option);
      const game=reward&&window.KidscadeGames?.get?.(reward.gameId);
      if(!game||game.disabled||!game.href||game.href==='#'||typeof window.KidscadePlay?.open!=='function')return;
      // Use the existing launcher and its normal session/permission checks, never an arbitrary URL.
      closeStudio();
      try{
        const result=window.KidscadePlay.open(game.id);
        if(!result?.opened){openStudio();window.alert('지금은 게임을 열 수 없어요. 잠시 후 다시 도전해 주세요.')}
      }catch{openStudio();window.alert('게임을 열지 못했어요. 다시 시도해 주세요.')}
      return;
    }
    if (activeStudioMode === 'v4' && event.data?.type === 'kidscade:avatar-v4-save') {
      const code=event.data.code,source=event.source;
      if(typeof code!=='string'||!/^(?:[0-9a-f]{9}|x[0-9a-n]{2}[0-9a-f][0-9a-n][0-9a-f][0-9a-n][0-9a-f]{3}[0-7])$/.test(code)||!overlay?.classList.contains('open'))return;
      const runtime=window.KidscadeAvatarV4;
      const identity=()=>{const a=window.KidscadeAccount?.account;return a?a.role+':'+a.loginId:''};
      const owner=identity();
      // Render before persisting; a failed atlas must not replace the old preview.
      Promise.resolve().then(async()=>{
        await runtime.init();
        if(source!==frame?.contentWindow||activeStudioMode!=='v4'||!overlay?.classList.contains('open')||identity()!==owner)return;
        if(!runtime.decode(code)?.every((j,i)=>window.KidscadeAvatarRewards?.canWear?.(i,j)??j<(i<6?2:1)))throw new Error('locked outfit');
        if(!isPreviewData(runtime.frame(code,'stand',0)))throw new Error('V4 render failed');
        const storage=window.KidscadeStorage;
        if(storage){if(!storage.setRaw('avatarV4',code))throw new Error('save unavailable')}
        else localStorage.setItem(V4_CODE_KEY,code);
        const data=await refreshV4Preview();
        source.postMessage({type:'kidscade:avatar-v4-result',ok:!!data},location.origin);
      }).catch(()=>{try{source.postMessage({type:'kidscade:avatar-v4-result',ok:false},location.origin)}catch(_){}});
      return;
    }
  });

  window.KidscadeAvatarStudio = Object.freeze({
    open: openStudio,
    close: closeStudio,
    get mode(){return activeStudioMode;},
    get frame(){return frame;}
  });

  function onV4StorageChange(){
    void refreshV4Preview().then(ensurePreviewLayer);
  }
  document.addEventListener('kidscade:storage-changed',event=>{
    if(event.detail?.key===V4_CODE_KEY)onV4StorageChange();
  });
  window.addEventListener('storage', event => {
    if(event.key===V4_CODE_KEY){onV4StorageChange();return}
    if (event.key === PREVIEW_KEY || event.key === PREVIEW_VERSION_KEY) ensurePreviewLayer();
  });

  document.addEventListener('DOMContentLoaded', () => {
    installStyles();
    buildOverlay();
    setTimeout(async () => {
      // Keep the edit button and a visible fallback even before the atlas is ready.
      ensurePreviewLayer();
      watchPreview();
      await ensureGuestDefaultPreview().catch(() => '');
      startLivePreview();
    }, 0);
  });
})();
