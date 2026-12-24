(() => {
  'use strict';

  const STYLE_ID = 'kidscade-information-architecture-style';
  const PROFILE_IDENTITY_ID = 'kc-profile-identity';
  const MOBILE_SIGNATURE = 'profile-search-v3';
  let bodyObserver = null;
  let profileModeObserver = null;
  let syncQueued = false;

  function addStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      /* =========================================================
         Kidscade information architecture pass
         모바일은 게임 / 내 프로필 / 찾기 세 경로만 유지합니다.
         ========================================================= */
      .kc-side-card.avatar-shell .kc-side-head { padding-bottom: 7px !important; }
      .kc-side-card.avatar-shell .kc-eyebrow { color:#7c5cff !important; }
      .kc-side-card.avatar-shell .kc-side-title { margin-bottom:0 !important; }

      #${PROFILE_IDENTITY_ID} {
        margin-top: 8px;
        padding: 10px 11px;
        border-radius: 15px;
        background: linear-gradient(135deg, rgba(124,92,255,.10), rgba(236,72,153,.08));
        border: 1px solid rgba(124,92,255,.15);
      }
      #${PROFILE_IDENTITY_ID} .kc-profile-id-top {
        display:flex;
        align-items:center;
        justify-content:space-between;
        gap:8px;
      }
      #${PROFILE_IDENTITY_ID} .kc-profile-id-label {
        font-size:.64rem;
        color:var(--kc-muted,#64748b);
        font-weight:900;
      }
      #${PROFILE_IDENTITY_ID} .kc-profile-id-name {
        min-width:0;
        margin-top:2px;
        font-size:1rem;
        line-height:1.2;
        font-weight:1000;
        color:var(--kc-ink,#1f2937);
        overflow:hidden;
        text-overflow:ellipsis;
        white-space:nowrap;
      }
      #${PROFILE_IDENTITY_ID} .kc-profile-id-note {
        margin-top:4px;
        color:var(--kc-muted,#64748b);
        font-size:.62rem;
        line-height:1.35;
        font-weight:750;
      }
      #${PROFILE_IDENTITY_ID} .kc-profile-id-edit {
        flex:none;
        min-height:34px;
        border:1px solid rgba(124,92,255,.18);
        border-radius:999px;
        padding:0 11px;
        background:linear-gradient(135deg,#ffffff 0%,#f8f3ff 100%);
        color:#7c3aed;
        box-shadow:0 5px 12px rgba(91,33,182,.08);
        font-size:.63rem;
        font-weight:1000;
        cursor:pointer;
        transition:transform .16s ease,box-shadow .16s ease,border-color .16s ease;
      }
      #${PROFILE_IDENTITY_ID} .kc-profile-id-edit:hover {
        transform:translateY(-1px);
        border-color:rgba(124,92,255,.34);
        box-shadow:0 8px 16px rgba(91,33,182,.12);
      }
      body.dark-mode #${PROFILE_IDENTITY_ID} {
        background:linear-gradient(135deg,rgba(124,92,255,.18),rgba(236,72,153,.12));
        border-color:rgba(196,181,253,.18);
      }
      body.dark-mode #${PROFILE_IDENTITY_ID} .kc-profile-id-edit { background:#2d3748; color:#ddd6fe; }

      .avatar-plaza-actions {
        grid-template-columns:1fr !important;
        gap:7px !important;
      }
      .avatar-plaza-actions #btn-open-shop {
        position:relative;
        width:100% !important;
        min-width:0 !important;
        min-height:50px !important;
        margin:0 !important;
        border-radius:16px !important;
        padding:0 42px 0 13px !important;
        border:1px solid rgba(245,158,11,.28) !important;
        background:linear-gradient(135deg,#fff9e8 0%,#fffdf8 56%,#fff2df 100%) !important;
        color:#9a6813 !important;
        box-shadow:0 8px 18px rgba(180,120,20,.10) !important;
        font-size:.72rem !important;
        font-weight:1000 !important;
        text-align:left !important;
        overflow:visible !important;
        transition:transform .16s ease,box-shadow .16s ease,border-color .16s ease !important;
      }
      .avatar-plaza-actions #btn-open-shop:hover {
        transform:translateY(-2px) !important;
        border-color:rgba(245,158,11,.45) !important;
        box-shadow:0 12px 24px rgba(180,120,20,.16) !important;
      }
      .avatar-plaza-actions #btn-open-shop .kc-world-main {
        display:flex;
        align-items:center;
        gap:7px;
        min-width:0;
      }
      .avatar-plaza-actions #btn-open-shop .kc-world-icon {
        font-size:1.2rem;
        filter:drop-shadow(0 3px 5px rgba(96,80,20,.08));
      }
      .avatar-plaza-actions #btn-open-shop .kc-world-copy {
        min-width:0;
        display:grid;
        gap:1px;
      }
      .avatar-plaza-actions #btn-open-shop .kc-world-title {
        font-size:.74rem;
        line-height:1.1;
        font-weight:1000;
      }
      .avatar-plaza-actions #btn-open-shop .kc-world-meta {
        font-size:.53rem;
        line-height:1.2;
        font-weight:850;
        color:#a56d23;
        overflow:hidden;
        text-overflow:ellipsis;
        white-space:nowrap;
      }
      .avatar-plaza-actions #btn-open-shop .kc-world-arrow {
        position:absolute;
        right:11px;
        top:50%;
        transform:translateY(-50%);
        width:24px;
        height:24px;
        display:grid;
        place-items:center;
        border-radius:50%;
        background:linear-gradient(135deg,#ffd994,#ffb65e);
        color:#fff;
        font-size:1rem;
        font-weight:1000;
        box-shadow:0 4px 10px rgba(217,119,6,.18);
      }
      body.dark-mode .avatar-plaza-actions #btn-open-shop {
        background:linear-gradient(135deg,#44371b,#2c313b) !important;
        color:#fde68a !important;
      }

      /* 기존 임시 프로필 카드는 '프로필'이 아니라 '플레이 기록' 역할만 맡습니다. */
      #kc-local-profile-card {
        border-radius:20px !important;
        box-shadow:none !important;
      }
      #kc-local-profile-card .kph-head { margin-bottom:8px !important; }
      #kc-local-profile-card .kph-edit { display:none !important; }
      #kc-local-profile-card .kph-kicker { color:#64748b !important; }
      #kc-local-profile-card .kph-name { font-size:.92rem !important; }
      #kc-local-profile-card .kph-note { font-size:.62rem !important; }


      @media (max-width:940px) {
        .kc-side-card.avatar-shell { scroll-margin-top:12px; }
        #kc-local-profile-card { scroll-margin-top:12px; }

        /* 모바일 메인은 게임만 보여주고 프로필은 하단 탭에서만 엽니다. */
        body:not([data-kc-mobile-section]) .kc-myspace,
        body[data-kc-mobile-section="games"] .kc-myspace { display:none !important; }
        body[data-kc-mobile-section="profile"] .kc-arcade { display:none !important; }
        body[data-kc-mobile-section="profile"] .kc-myspace {
          display:block !important;
          order:0 !important;
        }
        .kc-mobile-nav { grid-template-columns:repeat(3,minmax(0,1fr)) !important; }
      }

      @media (max-width:620px) {
        .kc-side-card.avatar-shell .kc-side-head { padding:8px 10px 2px !important; }
        #${PROFILE_IDENTITY_ID} { padding:8px 9px; margin-top:6px; }
        #${PROFILE_IDENTITY_ID} .kc-profile-id-note { display:none; }
        .avatar-plaza-actions { grid-template-columns:1fr 1fr !important; gap:6px !important; }
        .avatar-plaza-actions #avatar-open-btn,
        .avatar-plaza-actions #btn-open-shop { min-height:42px !important; font-size:.67rem !important; }
      }
    `;
    document.head.appendChild(style);
  }

  function profileApi() {
    return window.KidscadeProfileHistory || null;
  }

  function getNickname() {
    try {
      return profileApi()?.loadProfile?.()?.nickname || '새싹 게이머';
    } catch (_) {
      return '새싹 게이머';
    }
  }

  function editNickname() {
    const api = profileApi();
    if (!api?.updateNickname) return;
    const current = getNickname();
    const value = window.prompt('Kidscade에서 사용할 닉네임을 입력하세요. (최대 12자)', current);
    if (value === null) return;
    const clean = api.sanitizeNickname?.(value) || String(value || '').trim().slice(0, 12);
    if (!clean) {
      window.alert('닉네임을 한 글자 이상 입력해 주세요.');
      return;
    }
    api.updateNickname(clean);
    scheduleSync();
  }

  function ensureProfileIdentity() {
    const shell = document.querySelector('.kc-side-card.avatar-shell');
    const head = shell?.querySelector('.kc-side-head');
    if (!shell || !head) return false;

    const eyebrow = head.querySelector('.kc-eyebrow');
    const title = head.querySelector('.kc-side-title');
    if (eyebrow && eyebrow.textContent !== 'PROFILE') eyebrow.textContent = 'PROFILE';
    if (title && title.textContent !== '내 프로필') title.textContent = '내 프로필';
    shell.setAttribute('aria-label', '내 프로필');

    let identity = document.getElementById(PROFILE_IDENTITY_ID);
    if (!identity) {
      identity = document.createElement('div');
      identity.id = PROFILE_IDENTITY_ID;
      identity.innerHTML = `
        <div class="kc-profile-id-top">
          <div style="min-width:0">
            <div class="kc-profile-id-label">게스트 프로필</div>
            <div class="kc-profile-id-name" data-kc-profile-name>새싹 게이머</div>
          </div>
          <button class="kc-profile-id-edit" type="button">닉네임 수정</button>
        </div>
        <div class="kc-profile-id-note">계정 없이 이 브라우저에 저장돼요. 나중에 계정을 만들면 기록을 이어갈 수 있어요.</div>
      `;
      head.appendChild(identity);
      identity.querySelector('.kc-profile-id-edit')?.addEventListener('click', editNickname);
    }

    const name = identity.querySelector('[data-kc-profile-name]');
    const account = window.KidscadeAccount?.account;
    const nickname = account?.nickname || getNickname();
    if (name && name.textContent !== nickname) name.textContent = nickname;
    const label = identity.querySelector('.kc-profile-id-label');
    const labelText = account ? 'MY CHARACTER' : '게스트 프로필';
    if (label && label.textContent !== labelText) label.textContent = labelText;

    return true;
  }

  // Reparent the original nodes, never duplicate IDs, login listeners, or portrait state.
  // Search/classic home and the mobile profile tab retain the original sidebar.
  function syncHomeProfile() {
    const body = document.body;
    const sidebar = document.querySelector('.kc-side-card.avatar-shell');
    const head = sidebar?.querySelector('.kc-side-head');
    const card = document.getElementById('kc-home-profile-card');
    const identity = document.getElementById(PROFILE_IDENTITY_ID);
    const plaza = document.getElementById('avatar-plaza');
    const gate = document.getElementById('kc-account-profile-gate');
    if (!body || !sidebar || !head || !identity || !plaza) return;
    const mobileProfile = window.innerWidth <= 940 &&
      (body.dataset.kcMobileSection === 'profile' || body.dataset.kcGuestMobileSection === 'profile');
    const docked = Boolean(card && body.classList.contains('kc-home-v2-ready') &&
      body.dataset.kcHomeMode === 'home' && !mobileProfile);

    const identityHost = docked ? card : head;
    const plazaHost = docked ? card : sidebar;
    if (identity.parentElement !== identityHost) identityHost.prepend(identity);
    if (plaza.parentElement !== plazaHost) {
      if (docked) card.appendChild(plaza);
      else head.after(plaza);
    }
    if (gate && gate.parentElement !== plazaHost) plaza.after(gate);
    body.classList.toggle('kc-home-profile-docked', docked);

    if (card && card.dataset.kcProfileBound !== '1') {
      card.dataset.kcProfileBound = '1';
      card.addEventListener('click', event => {
        const preview = event.target.closest?.('#avatar-plaza-preview');
        if (!preview || event.target.closest?.('button, a, input')) return;
        preview.querySelector('#avatar-open-btn')?.click();
      });
    }
  }

  function showcaseSeason(date = new Date()) {
    const month = Number(new Intl.DateTimeFormat('en-US', { timeZone:'Asia/Seoul', month:'numeric' }).format(date));
    return month >= 3 && month <= 5 ? 'spring' : month >= 6 && month <= 8 ? 'summer' :
      month >= 9 && month <= 11 ? 'autumn' : 'winter';
  }

  // A native disclosure keeps the original account controls and their handlers.
  // Only the recommended home uses the compact menu; the full profile stays unchanged.
  function syncShowcaseMenu() {
    const identity = document.getElementById(PROFILE_IDENTITY_ID);
    const card = document.getElementById('kc-home-profile-card');
    if (!identity || !card) return;
    const docked = identity.parentElement === card;
    const season = showcaseSeason();
    if (card.dataset.kcShowcaseSeason !== season) card.dataset.kcShowcaseSeason = season;
    const signedIn = Boolean(window.KidscadeAccount?.account);
    const top = identity.querySelector('.kc-profile-id-top');
    const edit = identity.querySelector('.kc-profile-id-edit');
    const slot = document.getElementById('kc-account-slot');
    let menu = identity.querySelector('.kc-showcase-account');
    const compact = docked && signedIn && Boolean(slot && top && edit);
    if (compact) {
      if (!menu) {
        menu = document.createElement('details');
        menu.className = 'kc-showcase-account';
        menu.innerHTML = '<summary aria-label="계정 메뉴" title="계정 메뉴">계정 <span aria-hidden="true">⌄</span></summary><div class="kc-showcase-account-panel"></div>';
        identity.appendChild(menu);
        menu.addEventListener('keydown', event => {
          if (event.key !== 'Escape' || !menu.open) return;
          event.stopPropagation();
          menu.open = false;
          menu.querySelector('summary')?.focus();
        });
      }
      const panel = menu.querySelector('.kc-showcase-account-panel');
      if (edit.parentElement !== panel) panel.appendChild(edit);
      if (slot.parentElement !== panel) panel.appendChild(slot);
    } else if (menu) {
      if (edit && top && edit.parentElement !== top) top.appendChild(edit);
      if (slot && slot.parentElement !== identity) identity.appendChild(slot);
      menu.remove();
    }
    const gate = document.getElementById('kc-account-profile-gate');
    const title = gate?.querySelector('.kpg-title');
    const copy = gate?.querySelector('.kpg-copy');
    const titleText = docked ? '나만의 캐릭터 만들기' : '게스트 아바타로 바로 체험 중';
    const copyText = docked ? '로그인하면 캐릭터와 게임 기록을 저장할 수 있어요. 게스트 꾸미기도 가능해요.' :
      '기본 아바타가 바로 제공돼요. 위의 👕 꾸미기에서 로그인 없이 조합을 확인할 수 있고, 변경 내용은 이 브라우저에 임시 저장돼요.';
    if (title && title.textContent !== titleText) title.textContent = titleText;
    if (copy && copy.textContent !== copyText) copy.textContent = copyText;
  }

  // Keep the original nodes and event handlers, but remove the desktop home sidebar.
  // Search/library and the mobile profile tab keep the original profile layout.
  function syncHomeSidebar() {
    const card = document.getElementById('kc-home-profile-card');
    const sidebar = document.querySelector('.kc-myspace-inner');
    const shell = sidebar?.querySelector('.avatar-shell');
    const arcade = document.querySelector('.kc-arcade');
    if (!card || !sidebar || !shell || !arcade) return;
    const docked = document.body.classList.contains('kc-home-profile-docked');
    let tools = card.querySelector('.kc-home-profile-tools');
    let footer = document.getElementById('kc-home-footer');
    if (docked) {
      if (!tools) {
        tools = document.createElement('div');
        tools.className = 'kc-home-profile-tools';
        card.appendChild(tools);
      }
      if (!footer) {
        footer = document.createElement('footer');
        footer.id = 'kc-home-footer';
        arcade.appendChild(footer);
      }
      const profile = document.querySelector('.kc-profile-row');
      const achievement = document.getElementById('kc-achievement-entry');
      const rank = document.getElementById('kc-sprout-power-entry');
      const stats = document.getElementById('kc-live-stats');
      const credits = document.querySelector('.kc-credits');
      for (const node of [profile, achievement, rank]) {
        if (node && node.parentElement !== tools) tools.appendChild(node);
      }
      if (stats && stats.parentElement !== footer) footer.prepend(stats);
      if (stats?.classList.contains('kc-stats-sidebar')) stats.classList.remove('kc-stats-sidebar');
      if (credits && credits.parentElement !== footer) footer.appendChild(credits);
    } else {
      const profile = tools?.querySelector('.kc-profile-row');
      const achievement = tools?.querySelector('#kc-achievement-entry');
      const rank = tools?.querySelector('#kc-sprout-power-entry');
      const credits = footer?.querySelector('.kc-credits');
      const stats = footer?.querySelector('#kc-live-stats');
      if (profile) shell.appendChild(profile);
      if (achievement) shell.appendChild(achievement);
      if (rank) shell.after(rank);
      if (credits) sidebar.appendChild(credits);
      if (stats) {
        const list = document.getElementById('game-list');
        if (window.innerWidth > 940) {
          stats.classList.add('kc-stats-sidebar');
          sidebar.insertBefore(stats, credits || null);
        } else if (list?.parentElement) list.before(stats);
        else sidebar.appendChild(stats);
      }
      tools?.remove();
      footer?.remove();
    }
  }

  function normalizePlayRecordCard() {
    const card = document.getElementById('kc-local-profile-card');
    if (!card) return false;
    card.classList.add('kc-side-card', 'kc-play-record-card');
    card.setAttribute('aria-label', '나의 플레이 기록');
    const kicker = card.querySelector('.kph-kicker');
    const name = card.querySelector('.kph-name');
    const note = card.querySelector('.kph-note');
    if (kicker && kicker.textContent !== 'PLAY RECORD') kicker.textContent = 'PLAY RECORD';
    if (name && name.textContent !== '나의 플레이 기록') name.textContent = '나의 플레이 기록';
    if (note && note.textContent !== '30초 이상 플레이한 기록을 이 브라우저에 저장해요.') {
      note.textContent = '30초 이상 플레이한 기록을 이 브라우저에 저장해요.';
    }
    return true;
  }

  function setMobileActive(name) {
    document.querySelectorAll('.kc-mobile-nav-btn').forEach(button => {
      button.classList.toggle('active', button.dataset.mobileNav === name);
    });
  }

  function ensureMobileNav() {
    const nav = document.querySelector('.kc-mobile-nav');
    if (!nav) return false;

    if (nav.dataset.iaSignature !== MOBILE_SIGNATURE) {
      nav.dataset.iaSignature = MOBILE_SIGNATURE;
      nav.setAttribute('aria-label', 'Kidscade 주요 메뉴');
      nav.innerHTML = `
        <button class="kc-mobile-nav-btn active" type="button" data-mobile-nav="games"><span class="kc-mobile-nav-icon">🎮</span>홈</button>
        <button class="kc-mobile-nav-btn" type="button" data-mobile-nav="profile"><span class="kc-mobile-nav-icon">👤</span>내 프로필</button>
        <button class="kc-mobile-nav-btn" type="button" data-mobile-nav="search"><span class="kc-mobile-nav-icon">🔎</span>찾기</button>
      `;
      document.body.dataset.kcMobileSection ||= 'games';
    }

    if (nav.dataset.iaBound !== '1') {
      nav.dataset.iaBound = '1';
      nav.addEventListener('click', event => {
        const button = event.target.closest('.kc-mobile-nav-btn');
        if (!button) return;
        const target = button.dataset.mobileNav;
        setMobileActive(target);
        if (target === 'games') {
          document.body.dataset.kcMobileSection = 'games';
          if (document.body.dataset.kcProfileAccess === 'guest') document.body.dataset.kcGuestMobileSection = 'games';
          if (window.KidscadeHomeV2?.showHome) window.KidscadeHomeV2.showHome();
          else document.querySelector('.kc-arcade')?.scrollIntoView({ behavior:'smooth', block:'start' });
        } else if (target === 'profile') {
          document.body.dataset.kcMobileSection = 'profile';
          window.scrollTo({ top:0, behavior:'smooth' });
          document.getElementById(PROFILE_IDENTITY_ID)?.classList.add('kc-profile-id-highlight');
          window.setTimeout(() => document.getElementById(PROFILE_IDENTITY_ID)?.classList.remove('kc-profile-id-highlight'), 800);
        } else if (target === 'search') {
          document.body.dataset.kcMobileSection = 'games';
          const search = document.getElementById('game-search-input');
          search?.scrollIntoView({ behavior:'smooth', block:'center' });
          window.setTimeout(() => search?.focus(), 220);
        }
      });
    }
    return true;
  }

  function removeLegacyWording() {
    const sideTitle = document.querySelector('.kc-side-card.avatar-shell .kc-side-title');
    if (sideTitle && sideTitle.textContent !== '내 프로필') sideTitle.textContent = '내 프로필';
  }

  function sync() {
    syncQueued = false;
    addStyles();
    ensureProfileIdentity();
    syncHomeProfile();
    syncShowcaseMenu();
    syncHomeSidebar();
    normalizePlayRecordCard();
    ensureMobileNav();
    removeLegacyWording();
  }

  function scheduleSync() {
    if (syncQueued) return;
    syncQueued = true;
    window.requestAnimationFrame(sync);
  }

  function attachBodyObserver() {
    if (bodyObserver || !document.body) return;
    bodyObserver = new MutationObserver(scheduleSync);
    bodyObserver.observe(document.body, { childList:true, subtree:true, characterData:true });
    // Observe only the body navigation state, not every attribute in the lobby.
    profileModeObserver = new MutationObserver(scheduleSync);
    profileModeObserver.observe(document.body, { attributes:true, attributeFilter:[
      'data-kc-home-mode', 'data-kc-mobile-section', 'data-kc-guest-mobile-section',
      'data-kc-profile-access', 'class'
    ] });
  }

  function init() {
    addStyles();
    let attempts = 0;
    const timer = window.setInterval(() => {
      attempts += 1;
      sync();
      if (document.querySelector('.kc-lobby') || attempts >= 100) {
        if (document.querySelector('.kc-lobby')) attachBodyObserver();
        if (attempts >= 100 || document.querySelector('.kc-mobile-nav')) window.clearInterval(timer);
      }
    }, 200);

    window.addEventListener('pageshow', scheduleSync);
    window.addEventListener('resize', scheduleSync, { passive:true });
    document.addEventListener('kidscade:profile-history-changed', scheduleSync);
    document.addEventListener('kidscade:dashboard-rendered', scheduleSync);
    document.addEventListener('kidscade:catalog-ready', scheduleSync);
    document.addEventListener('kidscade:account-changed', () => {
      const menu = document.querySelector('.kc-showcase-account');
      if (menu?.open) menu.open = false;
      scheduleSync();
    });
    document.addEventListener('kidscade:home-layout-changed', scheduleSync);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once:true });
  else init();
})();
