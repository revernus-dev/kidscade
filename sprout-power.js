(() => {
  'use strict';

  const ENTRY_ID = 'kc-sprout-power-entry';
  const MODAL_ID = 'kc-sprout-power-modal';
  const STYLE_ID = 'kc-sprout-power-style';
  const PENDING_KEY = 'kc_sprout_power_pending_v1';
  const MAX_BATCH = 500;
  let loginId = '';
  let pending = 0;
  let flushing = false;
  let ranking = null;
  let mode = 'weekly';
  const games = Object.freeze({
    high_classroom_war_3d: {name:'교실전쟁 3D',rule:'한 판의 최고 점수'},
    math_pi_memory: {name:'원주율 외우기',rule:'도전 모드 연속 정답 자릿수'},
    high_seed_volleyball: {name:'씨앗 배구',rule:'7점·11점 CPU 경기 성과'},
    high_seed_fc_manager: {name:'풋살 히스토리그',rule:'리그 등급·순위·득실 차'},
    swipe_spelling: {name:'마춤뻡 뀌주',rule:'일반 20문제 첫 시도 정답 수'},
    high_bridge_builder: {name:'다리야 버텨줘!',rule:'40개 스테이지별 최고 별 합계'},
    math_quiz: {name:'사칙연산 퀴즈',rule:'30초 승급전 20문제 정답 수 · 동점은 시간'},
    fraction_quiz: {name:'약분과 통분 퀴즈',rule:'30초 승급전 20문제 정답 수 · 동점은 시간'},
    science_periodic_memory: {name:'원소주기율표 외우기',rule:'1~20번 표 채우기 · 동점은 시간'},
    math_timing_lcd: {name:'딱! 타임 LCD',rule:'클래식 10초 5회 평균 절대 오차 · 작을수록 우수'},
    high_gugudan_stairs: {name:'구구단 천국의 계단',rule:'어려움 2~9단 · 한 판 오른 계단 수'},
    tod_heaven_stairs: {name:'천국의 계단 콩콩!',rule:'어려움 모드 · 한 판 오른 계단 수'},
    trash_runner: {name:'달려라! 분리수거 트럭',rule:'한 판 정확히 분류한 쓰레기 수'},
    high_rhythm_dash: {name:'리듬 대시',rule:'일반 모드 16개 스테이지별 최고 진행률 합계 (최대 1600)'},
    music_neon_rift: {name:'NEON RIFT (네온 리프트)',rule:'24개 스테이지별 최고 진행률 합계 (최대 2400)'},
    high_seed_baseball: {name:'씨앗 베이스볼',rule:'타격·수비 보통 · 연습 제외 · CPU 승리 점수 차'},
    snake_math: {name:'혼합 계산 스네이크',rule:'도전 모드 한 판에서 해결한 목표 수'},
    world_flag_master: {name:"세계 국기 마스터",rule:"세계 · 표준 · 국기 찾기 15문제, 첫 정답 수 우선 · 동점은 시간"},
    korean_vocab: {name:"초등 어휘력 퀴즈",rule:"랭크 · 전체 분야/난이도 · 10초 제한 20문제, 정답 수 우선 · 동점은 시간"},
    hanja_test: {name:"한자 급수 테스트",rule:"1~8급 각각 25장 최고 정답 수 합계 (최대 200)"},
    kor_hand_twist_typing: {name:"손 꼬임 타자왕",rule:"일반 · 중간 난이도 · 30초 정확히 입력한 글자 수"},
    kor_typing_tadak: {name:"타닥타닥 한글 타자연습",rule:"짧은 문장 10개 무오류 완주 · 분당 자모 타수"},
    infinite_gugudan: {name:"무한 연산: 무한루",rule:"CPU 보통 · 구구단 2~9단 · 2분 라운드 · 승리 차 우선, 정답률"},
    patience_tower: {name:"인내의 탑",rule:"일반 싱글 · 연습/쉬움 제외 · 생명 소진 전 최고 높이"},
    western_quickdraw: {name:"정오의 결투",rule:"일반 솔로 · 현상범 10명 각각 5승 경기 최고 점수 차 합계 (최대 50)"}
  });
  let boardData=null;
  let requestVersion=0;
  function gameMode(){
    const id=document.getElementById('ksp-game')?.value;
    return mode==='games'&&Object.hasOwn(games,id)?id:null;
  }
  function boardSelection(){
    return {gameId:gameMode(),scope:document.getElementById('ksp-scope')?.value||'global',period:document.getElementById('ksp-period')?.value||'current'};
  }
  function scoreText(data,score,ticks){
    if(score==null)return '기록 없음';
    return (data.averageError?'±'+Number(score).toFixed(3):Number(score).toLocaleString('ko-KR'))+' '+data.unit+
      (Number.isInteger(ticks)?' · '+(ticks/10).toFixed(1)+'초':'');
  }
  function seasonRow(data,item){
    return `<div class="row${item.self?' self':''}"><div class="rank">${esc(badge(Number(item.rank)))}</div><div class="name">${esc(item.alias)}${item.self?'<small>나</small>':''}</div><div class="value">${esc(scoreText(data,item.score,item.ticks))}</div></div>`;
  }
  function filterGames(modal){
    const select=modal.querySelector('#ksp-game'),old=select.value;
    const term=modal.querySelector('#ksp-search').value.trim().toLowerCase();
    const entries=Object.entries(games).filter(([id,g])=>(g.name+' '+id).toLowerCase().includes(term));
    select.innerHTML=entries.map(([id,g])=>`<option value="${esc(id)}">${esc(g.name)}</option>`).join('');
    if(entries.some(([id])=>id===old))select.value=old;
    select.disabled=!entries.length;
    if(!entries.length)select.value='';
  }
  let flushTimer = 0;

  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  }[ch]));

  function account() { return window.KidscadeAccount?.account || null; }
  function isTeacher() { return account()?.role === 'teacher'; }
  function store() { return window.KidscadeStorage || null; }
  const guestKey='kc_guest_sprout_v1';
  const queuePrefix=guestKey+':event:';
  function device() {
    try {
      if(!localStorage.getItem(guestKey))localStorage.setItem(guestKey,crypto.randomUUID());
      return localStorage.getItem(guestKey);
    } catch { return ''; }
  }
  function guestPost(body) {
    return fetch('/api/guest/sprout-power',{method:'POST',credentials:'omit',keepalive:true,
      headers:{'content-type':'application/json'},body:JSON.stringify(body)});
  }
  async function sendGuest(key) {
    try {
      const event=JSON.parse(localStorage.getItem(key));
      if(!event)return;
      if(Date.now()-event.at>604800000 || (await guestPost(event)).ok)localStorage.removeItem(key);
    } catch { /* retry on reconnect */ }
  }
  async function retryGuest() {
    try {
      for(const key of Object.keys(localStorage).filter(k=>k.startsWith(queuePrefix)))await sendGuest(key);
    } catch {}
  }
  function guestEarn(delta) {
    const id=device();
    if(!id)return;
    const event=crypto.randomUUID();
    const key=queuePrefix+event;
    try {
      localStorage.setItem(guestKey+":power:"+id,String(currentPower()+delta));
      localStorage.setItem(key,JSON.stringify({device:id,event,delta,at:Date.now(),action:'earn'}));
      sendGuest(key);
    } catch {}
  }
  function currentPower() {
    if(!loginId && !account()?.loginId){
      try { return Number(localStorage.getItem(guestKey+":power:"+device()))||0; } catch { return 0; }
    }
    try { return Math.max(0, store()?.getInt?.('sproutPower', 0) || 0); } catch (_) { return 0; }
  }
  function setPower(value) {
    const next = Math.max(0, Math.floor(Number(value || 0)));
    try { store()?.setRaw?.('sproutPower', next); } catch (_) {}
    return next;
  }
  function levelFor(power) {
    const value = Math.max(0, Number(power || 0));
    return Math.max(1, Math.floor(Math.sqrt(value / 25)) + 1);
  }

  function loadPending(id) {
    try {
      const saved = JSON.parse(sessionStorage.getItem(PENDING_KEY) || '{}') || {};
      return saved.loginId === id ? Math.max(0, Math.floor(Number(saved.delta || 0))) : 0;
    } catch (_) { return 0; }
  }
  function savePending() {
    try {
      if (!loginId || pending <= 0) sessionStorage.removeItem(PENDING_KEY);
      else sessionStorage.setItem(PENDING_KEY, JSON.stringify({ loginId, delta: pending }));
    } catch (_) {}
  }

  function installStyles() {
    if (document.getElementById(STYLE_ID) || !document.head) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      #${ENTRY_ID}{margin:0;padding:11px}
      #${ENTRY_ID} .ksp-kicker{font-size:.6rem;font-weight:1000;letter-spacing:.08em;color:#8b5cf6;margin:0 0 7px 2px}
      #${ENTRY_ID} button{width:100%;min-height:54px;border:1px solid rgba(124,92,255,.28);border-radius:14px;padding:8px 11px;background:linear-gradient(135deg,#f3e8ff,#eef2ff);color:#5b21b6;font-size:.77rem;font-weight:1000;cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:8px;box-shadow:0 7px 16px rgba(124,92,255,.10)}
      #${ENTRY_ID} button:hover{transform:translateY(-1px);box-shadow:0 10px 20px rgba(124,92,255,.14)}
      #${ENTRY_ID} button span:last-child{font-size:.62rem;color:#6d4fd7;white-space:nowrap}
      body.dark-mode #${ENTRY_ID} button{background:linear-gradient(135deg,rgba(91,33,182,.38),rgba(49,46,129,.35));color:#ede9fe;border-color:rgba(196,181,253,.28)}
      #${MODAL_ID}{position:fixed;inset:0;z-index:32000;display:grid;place-items:center;padding:18px;background:rgba(15,23,42,.58);backdrop-filter:blur(8px)}
      #${MODAL_ID}.hidden{display:none!important}
      #${MODAL_ID} .card{width:min(470px,100%);max-height:calc(100dvh - 36px);overflow:auto;border-radius:24px;background:#fff;color:#334155;padding:20px;box-shadow:0 28px 70px rgba(15,23,42,.3)}
      body.dark-mode #${MODAL_ID} .card{background:#1e293b;color:#f8fafc}
      #${MODAL_ID} .head{display:flex;justify-content:space-between;gap:12px;align-items:flex-start}
      #${MODAL_ID} h2{margin:0;font-size:1.2rem;letter-spacing:-.04em}
      #${MODAL_ID} .sub{margin-top:4px;color:#64748b;font-size:.7rem;font-weight:800}
      body.dark-mode #${MODAL_ID} .sub{color:#cbd5e1}
      #${MODAL_ID} .close{width:38px;height:38px;border:0;border-radius:12px;background:#f1f5f9;color:#64748b;font-size:1rem;font-weight:1000;cursor:pointer}
      #${MODAL_ID} .mine{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:13px;padding:12px 13px;border-radius:14px;background:linear-gradient(135deg,#f5f3ff,#eef2ff);border:1px solid #ddd6fe}
      #${MODAL_ID} .mine strong{font-size:1.05rem;color:#6d28d9}
      #${MODAL_ID} .mine span{font-size:.65rem;font-weight:900;color:#7c3aed}
      #${MODAL_ID} .tabs{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:12px;padding:4px;border-radius:14px;background:#f8fafc}
      body.dark-mode #${MODAL_ID} .tabs{background:#0f172a}
      #${MODAL_ID} .tab{min-height:40px;border:0;border-radius:11px;background:transparent;color:#64748b;font-size:.72rem;font-weight:1000;cursor:pointer}
      #${MODAL_ID} .tab.active{background:#fff;color:#7c3aed;box-shadow:0 4px 12px rgba(15,23,42,.08)}
      body.dark-mode #${MODAL_ID} .tab.active{background:#334155;color:#ddd6fe}
      #${MODAL_ID} [hidden]{display:none!important}
      #${MODAL_ID} .game-controls{display:grid;gap:8px;margin-top:12px}
      #${MODAL_ID} .game-controls input,#${MODAL_ID} .game-controls select{box-sizing:border-box;width:100%;min-width:0;min-height:44px;border:1px solid #cbd5e1;border-radius:10px;padding:8px;background:#fff;color:#334155;font:inherit;font-size:.8rem}
      #${MODAL_ID} .filters{display:grid;grid-template-columns:1fr 1fr;gap:8px}
      #${MODAL_ID} .board-info{font-size:.75rem;line-height:1.55;overflow-wrap:anywhere}
      #${MODAL_ID} .board-actions{display:flex;flex-wrap:wrap;gap:8px}
      #${MODAL_ID} .board-actions button{flex:1;min-height:44px;border:1px solid #c4b5fd;border-radius:10px;background:#eef2ff;color:#5b21b6;font-weight:800;cursor:pointer}
      #${MODAL_ID} .list{display:grid;gap:7px;margin-top:13px}
      #${MODAL_ID} .row{display:grid;grid-template-columns:42px 1fr auto;gap:9px;align-items:center;min-height:46px;padding:8px 10px;border:1px solid #eef2f7;border-radius:13px;background:#fff}
      body.dark-mode #${MODAL_ID} .row{background:#263244;border-color:#334155}
      #${MODAL_ID} .row.self{border-color:#c4b5fd;background:#faf8ff}
      body.dark-mode #${MODAL_ID} .row.self{background:#312e55;border-color:#8b5cf6}
      #${MODAL_ID} .rank{font-size:.86rem;font-weight:1000;text-align:center}
      #${MODAL_ID} .name{min-width:0;font-size:.76rem;font-weight:1000;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      #${MODAL_ID} .name small{margin-left:5px;color:#7c3aed;font-size:.58rem}
      #${MODAL_ID} .value{font-size:.77rem;font-weight:1000;color:#6d28d9;white-space:nowrap}
      #${MODAL_ID} .divider{border-top:1px dashed #dbe1ea;margin:4px 0}
      #${MODAL_ID} .empty{padding:30px 12px;text-align:center;color:#94a3b8;font-size:.75rem;font-weight:900}
      #${MODAL_ID} .refresh{margin-top:11px;width:100%;min-height:40px;border:0;border-radius:12px;background:#eef2ff;color:#5b3fd1;font-weight:1000;cursor:pointer}
      #${MODAL_ID} .note{margin-top:12px;padding:9px 10px;border-radius:11px;background:#f8fafc;color:#64748b;font-size:.62rem;line-height:1.45;font-weight:750}
      body.dark-mode #${MODAL_ID} .note{background:#0f172a;color:#94a3b8}
      @media(max-width:620px){#${MODAL_ID}{place-items:end center;padding:0}#${MODAL_ID} .card{width:100%;max-height:80dvh;border-radius:24px 24px 0 0;padding:18px 16px calc(18px + env(safe-area-inset-bottom))}}
    `;
    document.head.appendChild(style);
  }

  function badge(rank) {
    return rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `${rank}위`;
  }
  function row(item,unit="") {
    return `<div class="row${item.self ? ' self' : ''}"><div class="rank">${esc(badge(Number(item.rank || 0)))}</div><div class="name">${esc(item.nickname || '새싹 게이머')}${item.self ? '<small>나</small>' : ''}</div><div class="value">${unit?"":"🌟 "}${Number(item.value || 0).toLocaleString('ko-KR')}${unit}</div></div>`;
  }

  function ensureModal() {
    installStyles();
    let modal = document.getElementById(MODAL_ID);
    if (modal) return modal;
    modal = document.createElement('div');
    modal.id = MODAL_ID;
    modal.className = 'hidden';
    modal.innerHTML = `
      <section class="card" role="dialog" aria-modal="true" aria-label="전체 새싹력 랭킹">
        <div class="head"><div><h2>🌟 전체 새싹력 랭킹</h2><div class="sub" id="ksp-sub">불러오는 중...</div></div><button class="close" type="button">✕</button></div>
        <div class="mine"><div><span>내 새싹력</span><strong id="ksp-mine">🌟 0</strong></div><span id="ksp-level">Lv.1</span></div>
        <div class="tabs" style="grid-template-columns:repeat(auto-fit,minmax(72px,1fr))"><button class="tab active" data-mode="weekly" type="button">🔥 이번 주</button><button class="tab" data-mode="total" type="button">🏆 누적</button><button type="button" class="tab" data-mode="games">게임별</button></div>
        <div class="game-controls" hidden>
          <input id="ksp-search" type="search" placeholder="게임 검색" aria-label="순위 게임 검색">
          <select id="ksp-game" aria-label="게임별 랭킹">${Object.entries(games).map(([id,g])=>`<option value="${esc(id)}">${esc(g.name)}</option>`).join('')}</select>
          <div class="filters">
            <select id="ksp-scope" aria-label="순위 범위"><option value="global">전체 이용자</option><option value="class">우리 반</option></select>
            <select id="ksp-period" aria-label="순위 시즌"><option value="current">이번 시즌</option><option value="previous">지난 시즌</option></select>
          </div>
          <div class="board-info" id="ksp-rule"></div>
          <div class="board-info" id="ksp-personal" aria-live="polite"></div>
          <div class="board-actions"><button id="ksp-join" type="button" hidden>이번 시즌 공개 순위 참가</button><button id="ksp-withdraw" type="button" hidden>모든 시즌 공개 순위에서 숨기기</button></div>
        </div>
        <div id="ksp-guest" class="note" hidden>30초 이상 플레이하면 이 브라우저의 익명 순위에 자동 참여해요. 로그인 기록과는 별개예요.
          <div class="board-actions"><button id="ksp-switch" type="button">새 익명 이용자로 시작</button><button id="ksp-login" type="button">로그인</button></div>
        </div>
        <div class="list" id="ksp-list"><div class="empty">랭킹을 불러오는 중...</div></div>
        <button class="refresh" id="ksp-refresh" type="button">새로고침</button>
        <div class="note">새싹력은 게임 도전·성취로 쌓이는 성장 기록이에요. 아이템을 구매해도 줄어들지 않아요.</div>
      </section>`;
    document.body.appendChild(modal);
    modal.querySelector('#ksp-login').onclick=()=>{close();window.KidscadeAccount?.login?.();};
    modal.querySelector('#ksp-switch').onclick=async()=>{
      const previous=device();
      if(!await window.KidscadeDialog?.confirm('이 브라우저에서 이전 익명 순위로 돌아갈 수 없어요. 게임 저장은 유지돼요.','새로 시작'))return;
      if(account()?.loginId||previous!==device())return;
      localStorage.setItem(guestKey,crypto.randomUUID());
      ranking=null;open();
    };
    modal.querySelector('.close')?.addEventListener('click', close);
    modal.addEventListener('click', event => { if (event.target === modal) close(); });
    modal.querySelectorAll('[data-mode]').forEach(button => button.addEventListener('click', () => {
      const next=button.dataset.mode;
      if(next===mode)return;
      mode=next;
      requestVersion++;
      boardData=null;
      render();
      if(mode==='games'||!ranking)refresh();
    }));
    for(const id of ['#ksp-game','#ksp-scope','#ksp-period'])modal.querySelector(id)?.addEventListener('change',()=>refresh());
    modal.querySelector('#ksp-search')?.addEventListener('input',()=>{
      const before=gameMode();filterGames(modal);
      if(before!==gameMode())refresh();
    });
    async function changeParticipation(enabled) {
      const owner=loginId, version=requestVersion;
      if(!owner || owner!==account()?.loginId)return;
      const note=enabled
        ? '이번 시즌 순위 지원 게임의 기록을 무작위 별명으로 공개할까요? 실명과 학교는 공개되지 않아요.'
        : '모든 시즌 공개 순위에서 내 기록을 숨길까요? 개인 기록은 유지돼요.';
      const accepted=await window.KidscadeDialog?.confirm(note,enabled?'참여하기':'숨기기');
      if(accepted && version===requestVersion && owner===loginId && owner===account()?.loginId && modal.isConnected)
        return refresh(enabled);
    }
    modal.querySelector('#ksp-join')?.addEventListener('click',()=>changeParticipation(true));
    modal.querySelector('#ksp-withdraw')?.addEventListener('click',()=>changeParticipation(false));
    modal.querySelector('#ksp-refresh')?.addEventListener('click',()=>refresh());
    return modal;
  }

  function render() {
    const modal = ensureModal();
    modal.querySelectorAll('[data-mode]').forEach(button => button.classList.toggle('active', button.dataset.mode === mode));
    const mine = loginId ? currentPower() : ranking?.total?.self?.value || 0;
    const mineEl = modal.querySelector('#ksp-mine');
    const levelEl = modal.querySelector('#ksp-level');
    if (mineEl) mineEl.textContent = '🌟 ' + mine.toLocaleString('ko-KR');
    if (levelEl) levelEl.textContent = 'Lv.' + levelFor(mine);
    const list = modal.querySelector('#ksp-list');
    if (!list) return;
    modal.querySelector('.game-controls').hidden=mode!=='games';
    modal.querySelector('.mine').style.display=mode==='games'?'none':'';
    modal.querySelector('.note:last-child').hidden=mode==='games';
    if(mode==='games'){
      const gameId=gameMode(),selection=boardSelection();
      const data=boardData?.gameId===gameId&&boardData?.scope===selection.scope&&boardData?.period===selection.period?boardData:null;
      modal.querySelector('#ksp-sub').textContent=gameId?games[gameId].name+' · '+(data?data.season.title+' · '+data.participantCount+'명':'시즌 순위'):'검색 결과 없음';
      modal.querySelector('#ksp-rule').textContent=gameId?'경쟁 기준: '+games[gameId].rule:'';
      modal.querySelector('#ksp-personal').textContent=data?
        (data.self?'내 순위 '+data.self.rank+'위 · ':'')+'개인 시즌 최고: '+scoreText(data,data.personalBest,data.personalTicks)+' / 역대 최고: '+scoreText(data,data.lifetimeBest,data.lifetimeTicks):'';
      modal.querySelector('#ksp-join').hidden=!data||data.competitionDisabled||data.participating;
      modal.querySelector('#ksp-withdraw').hidden=!data||!data.hasParticipation;
      const message=!gameId?'검색 조건에 맞는 게임이 없어요.':!data?'기록을 불러오는 중…':data.competitionDisabled?'학급 설정으로 공개 경쟁이 꺼져 있어요.':selection.scope==='class'&&!data.classAvailable?'학급 연결 후 우리 반 순위를 볼 수 있어요.':!data.top?.length?'아직 참가 기록이 없어요.':'';
      if(message){list.innerHTML='<div class="empty">'+esc(message)+'</div>';return;}
      const rows=data.top.slice(0,50);
      let html=rows.map(item=>seasonRow(data,item)).join('');
      if(data.self&&!rows.some(x=>x.self))html+='<div class="divider"></div>'+seasonRow(data,data.self);
      list.innerHTML=html;
      return;
    }
    if (!ranking) {
      list.innerHTML = '<div class="empty">랭킹을 불러오는 중...</div>';
      return;
    }
    const sub = modal.querySelector('#ksp-sub');
    if (sub) sub.textContent = `전체 이용자 · ${ranking.memberCount || 0}명`;
    const bucket = mode === 'total' ? ranking.total : ranking.weekly;
    const top = Array.isArray(bucket?.top) ? bucket.top : [];
    if (!top.length || top.every(item => Number(item.value || 0) === 0)) {
      list.innerHTML = `<div class="empty">${mode === 'weekly' ? '아직 이번 주 새싹력 기록이 없어요.' : '아직 새싹력 기록이 없어요.'}</div>`;
      return;
    }
    let html = top.map(item=>row(item)).join('');
    if (bucket?.self && !top.some(item => item.self)) html += `<div class="divider"></div>${row(bucket.self)}`;
    list.innerHTML = html;
  }

  function entry() {
    installStyles();
    const host = document.querySelector('.kc-myspace-inner');
    let el = document.getElementById(ENTRY_ID);
    if (!host) {
      el?.remove();
      return;
    }
    if (!el) {
      el = document.createElement('section');
      el.id = ENTRY_ID;
      el.className = 'kc-side-card ksp-sidebar-card';
      el.setAttribute('aria-label', '새싹력 랭킹');
      const avatar = host.querySelector('.kc-side-card.avatar-shell');
      const record = document.getElementById('kc-local-profile-card');
      if (record?.parentElement === host) host.insertBefore(el, record);
      else if (avatar?.nextSibling) host.insertBefore(el, avatar.nextSibling);
      else host.appendChild(el);
    }
    const value = currentPower();
    const meta = loginId
      ? `Lv.${levelFor(value)} · ${value.toLocaleString('ko-KR')} ›`
      : '익명 순위 보기 ›';
    if(el.dataset.summary===meta)return;
    el.dataset.summary=meta;
    el.innerHTML = `<div class="ksp-kicker">RANKING</div><button type="button"><span>🌟 새싹력 · 게임 랭킹</span><span>${meta}</span></button>`;
    el.querySelector('button')?.addEventListener('click', () => {

      open();
    });
  }

  async function refresh(enabled) {
    const list = ensureModal().querySelector('#ksp-list');
    const owner=loginId, version=++requestVersion;
    const guest=owner?'':device();
    const current=()=>version===requestVersion && owner===loginId && owner===(account()?.loginId||'') && (owner||guest===device());
    try {
      if(mode==='games'){
        boardData=null;
        render();
        const selection=boardSelection();
        if(!owner||isTeacher()||!selection.gameId)return;
        const options={cache:'no-store',credentials:'same-origin',headers:{'x-kidscade-login':owner}};
        if(typeof enabled==='boolean'){
          options.method='POST';options.headers['content-type']='application/json';
          options.body=JSON.stringify({enabled});
        }
        const response=await fetch('/api/account/game-records/leaderboard?'+new URLSearchParams(selection),options);
        const data=await response.json();
        if(!current())return;
        if(!response.ok||!data.ok||data.gameId!==selection.gameId||data.scope!==selection.scope||data.period!==selection.period)throw Error('ranking unavailable');
        boardData=data;
        render();return;
      }
      if(!owner)await retryGuest();
      const response = !owner ? await guestPost({action:'ranking',device:guest}) : await fetch('/api/account/sprout-power-ranking', { credentials:'same-origin', cache:'no-store' });
      const body = await response.json().catch(() => ({}));
      if(!current())return;
      if (!response.ok || !body.ok) {
        const message = body.error === 'sprout_power_schema_not_ready' ? '새싹력 서버를 준비 중이에요.' :
          ['not_authenticated','session_expired'].includes(body.error) ? '로그인한 뒤 랭킹을 볼 수 있어요.' : '랭킹을 불러오지 못했어요.';
        if (list) list.innerHTML = `<div class="empty">${esc(message)}</div>`;
        return;
      }
      ranking = body;
      render();
    } catch (_) {
      if (!current())return;
      if (list) list.innerHTML = '<div class="empty">네트워크 연결을 확인해 주세요.</div>';
    }
  }

  function open() {
    const modal = ensureModal();
    modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    mode='weekly';boardData=null;
    modal.querySelector('#ksp-search').value='';filterGames(modal);
    modal.querySelector('#ksp-game').value=Object.keys(games)[0];
    modal.querySelector('#ksp-scope').value='global';
    modal.querySelector('#ksp-period').value='current';
    modal.querySelector('[data-mode="games"]').hidden=isTeacher()||!loginId;
    modal.querySelector('#ksp-guest').hidden=!!loginId;
    render();refresh();
  }
  function close() {
    requestVersion++;boardData=null;
    const modal=document.getElementById(MODAL_ID);
    if(!modal||modal.classList.contains('hidden'))return;
    modal.classList.add('hidden');
    document.body.style.overflow = '';
  }

  function scheduleFlush() {
    clearTimeout(flushTimer);
    flushTimer = setTimeout(flush, 450);
  }
  async function flush() {
    if (!loginId || isTeacher() || flushing || pending <= 0 || account()?.loginId !== loginId) return;
    const amount = Math.min(MAX_BATCH, pending);
    flushing = true;
    try {
      const response = await fetch('/api/account/sprout-power-earned', {
        method:'POST',
        credentials:'same-origin',
        headers:{ 'content-type':'application/json' },
        body:JSON.stringify({ delta:amount })
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok || !body.ok) return;
      pending = Math.max(0, pending - amount);
      savePending();
      if (pending > 0) scheduleFlush();
    } catch (_) {
      // Keep the local pending amount and retry next time the page is active.
    } finally {
      flushing = false;
    }
  }

  function earn(amount, reason = '키즈케이드 활동') {
    const delta = Math.max(0, Math.min(500, Math.floor(Number(amount || 0))));
    if (!delta) return { ok:false, power:currentPower(), delta:0 };
    const power = loginId ? setPower(currentPower() + delta) : currentPower() + delta;
    if (!loginId && !account()?.loginId) guestEarn(delta);
    if (loginId && loginId===account()?.loginId && !isTeacher()) {
      pending += delta;
      savePending();
      scheduleFlush();
    }
    entry();
    document.dispatchEvent(new CustomEvent('kidscade:sprout-power-earned', { detail:{ delta, power, reason:String(reason || '') } }));
    return { ok:true, power, delta };
  }

  let checkedDay='', checking=false, retryAfter=0;
  async function checkSeasonAttendance(){
    const owner=loginId;
    if(!owner||isTeacher()||checking||document.hidden||Date.now()<retryAfter)return;
    const day=new Date(Date.now()+9*3600000).toISOString().slice(0,10);
    if(checkedDay===day)return;
    checking=true;
    retryAfter=Date.now()+300000;
    try {
      const response=await fetch('/api/account/game-records/shop',{
        method:'POST',credentials:'same-origin',cache:'no-store',
        headers:{'Content-Type':'application/json','x-kidscade-login':owner},
        body:JSON.stringify({action:'attendance'})
      });
      if(!response.ok)return;
      const result=await response.json();
      if(!result.ok||owner!==account()?.loginId||owner!==loginId)return;
      checkedDay=day;
      if(result.delta>0)window.KidscadeActivity?.record?.('attendance',{
        title:'출석 보상',summary:'+'+result.delta+' SP',place:'시즌 상점',
        dedupeKey:'attendance-'+result.day, confirmedSP:true
      });
    } catch { /* Retry on a later visit or after reconnecting. */ }
    finally { checking=false; }
  }

  function poll() {
    const nextLogin = String(account()?.loginId || '');
    if (nextLogin !== loginId) {
      requestVersion++;
      boardData=null;
      mode='weekly';
      close();
      loginId = nextLogin;
      checkedDay='';
      retryAfter=0;
      checkSeasonAttendance();
      ranking = null;
      pending = loginId && !isTeacher() ? loadPending(loginId) : 0;
      if (!loginId) close();
      entry();
      if (pending > 0) scheduleFlush();
      return;
    }
    entry();
  }

  function start() {
    poll();
    retryGuest();
    window.addEventListener("online",retryGuest);
    window.addEventListener("storage",e=>{if(e.key===guestKey&&!loginId){ranking=null;close();}});
    document.addEventListener('kidscade:account-changed',poll);
    setInterval(poll, 700);
    window.addEventListener('online', () => { scheduleFlush(); checkSeasonAttendance(); });
    document.addEventListener('visibilitychange', () => {
      checkSeasonAttendance();
      if (document.visibilityState === 'visible' && pending > 0) scheduleFlush();
    });
  }

  window.KidscadeSproutPower = Object.freeze({ earn, get:currentPower, open, refresh, levelFor });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once:true });
  else start();
})();
