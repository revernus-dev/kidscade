((factory) => {
  const root = typeof window !== 'undefined' ? window : null;
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.KidscadeGameLauncher = Object.freeze(api);
})(() => {
  'use strict';

  const DEFAULT_MIN_REWARD_SECONDS = 30;

  function makePlayEventId() {
    if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
    const bytes = new Uint8Array(16);
    if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(bytes);
    else for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }

  function finiteNumber(value, fallback = 0) {
    const number = Number(value);
    return Number.isFinite(number) ? number : fallback;
  }

  function calculateReward(seconds, minRewardSeconds = DEFAULT_MIN_REWARD_SECONDS) {
    const sessionSec = Math.max(0, Math.floor(finiteNumber(seconds)));
    const threshold = Math.max(0, Math.floor(finiteNumber(minRewardSeconds, DEFAULT_MIN_REWARD_SECONDS)));
    const eligible = sessionSec >= threshold;
    const sessionMin = Math.floor(sessionSec / 60);
    const durationText = sessionMin > 0 ? `${sessionMin}분 ${sessionSec % 60}초` : `${sessionSec}초`;

    if (!eligible) {
      return {
        eligible: false,
        sessionSec,
        sessionMin,
        durationText,
        rewardPower: 0
      };
    }

    const rewardPower = sessionMin > 0 ? Math.max(2, sessionMin * 2) : 1;

    return {
      eligible: true,
      sessionSec,
      sessionMin,
      durationText,
      rewardPower
    };
  }

  function getCardValue(card, datasetName, attributeName) {
    return card?.dataset?.[datasetName] || card?.getAttribute?.(attributeName) || '';
  }

  function shouldIgnoreEvent(event) {
    const target = event?.target;
    if (!target) return false;
    if (target.closest) return Boolean(target.closest('.fav-star, .cert-btn'));
    return Boolean(target?.classList?.contains?.('fav-star') || target?.classList?.contains?.('cert-btn'));
  }

  function open(event, cardElement, bridge = {}) {
    if (shouldIgnoreEvent(event)) return { handled: false, opened: false, reason: 'card-action' };
    event?.preventDefault?.();

    if (bridge.canLaunch && !bridge.canLaunch(event)) {
      return { handled: true, opened: false, reason: 'navigation-not-ready' };
    }
    if (bridge.getSession?.()?.id) {
      return { handled: true, opened: false, reason: 'session-active' };
    }
    if (bridge.isLaunchPending?.()) {
      return { handled: true, opened: false, reason: 'launch-pending' };
    }

    const gameId = String(getCardValue(cardElement, 'id', 'data-id') || '');
    if (!gameId) return { handled: true, opened: false, reason: 'missing-id' };

    const game = bridge.getGame?.(gameId) || null;
    const originCard = bridge.getCard?.(gameId) || cardElement;
    const disabled = Boolean(
      game?.disabled ||
      originCard?.classList?.contains?.('disabled') ||
      originCard?.getAttribute?.('aria-disabled') === 'true'
    );
    if (disabled) {
      bridge.playSound?.('click');
      bridge.alert?.('열심히 준비 중인 게임입니다! 조금만 기다려주세요 😊');
      return { handled: true, opened: false, reason: 'disabled' };
    }

    const href = String(game?.href || originCard?.getAttribute?.('href') || '').trim();
    if (!href || href === '#') {
      bridge.playSound?.('click');
      bridge.alert?.('게임 파일을 찾지 못했습니다. 관리자에게 알려주세요.');
      return { handled: true, opened: false, reason: 'missing-href' };
    }

    const category = String(game?.category || getCardValue(originCard, 'category', 'data-category') || 'all');
    const title = String(game?.title || originCard?.querySelector?.('.game-title')?.textContent || '게임');
    let activatedSession = null;

    const activate = () => {
      if (activatedSession) return activatedSession;

      const startedAt = finiteNumber(bridge.now?.(), Date.now());

      // Keep anonymous analytics IDs separate from student profile history.
      activatedSession = { id: gameId, category, title, href, startedAt,
        playEventId: makePlayEventId(), profileEventId: makePlayEventId() };
      bridge.startSession?.(activatedSession);
      bridge.remember?.(gameId);
      bridge.updateModalTitle?.(`진행 중: ${title}`);
      bridge.afterOpen?.(activatedSession);
      if (typeof window !== 'undefined') {
        if (typeof document !== 'undefined' && typeof CustomEvent === 'function') document.dispatchEvent?.(new CustomEvent('kidscade:game-portrait'));
        window.KidscadeIntervals?.game?.(title);
        try { window.KidscadeAchievements?.recordPlayedGame?.(gameId, startedAt); } catch (_) {}
        window.KidscadeActivity?.record?.('start', {
          title: title + ' 플레이 시작', place: title, gameId
        });
      }
      return activatedSession;
    };

    bridge.playSound?.('open');

    if (bridge.deferLaunch === true && typeof bridge.openModal === 'function') {
      bridge.openModal({
        game: game || {
          id: gameId,
          title,
          href,
          category
        },
        href,
        title,
        titleText: `준비: ${title}`,
        onStart: activate,
        startedTitle: () => `진행 중: ${title}`
      });
      return { handled: true, opened: true, pending: true, session: null };
    }

    const session = activate();
    bridge.openModal?.({
      game,
      ...session,
      titleText: `진행 중: ${title}`
    });

    return { handled: true, opened: true, pending: false, session };
  }

  function close(bridge = {}) {
    const closedAt = finiteNumber(bridge.now?.(), Date.now());
    const session = bridge.getSession?.() || null;
    let sessionSec = 0;
    let reward = null;

    // Close/reset the iframe first so shared game audio is stopped before
    // the lobby close chime is played.
    bridge.closeModal?.();
    if (typeof window !== 'undefined') window.KidscadeIntervals?.game?.('');
    bridge.playSound?.('close');

    try {
      if (!session || finiteNumber(session.startedAt) <= 0) {
        return { handled: true, sessionSec: 0, reward: null };
      }

      sessionSec = Math.max(0, Math.floor((closedAt - finiteNumber(session.startedAt)) / 1000));
      reward = calculateReward(sessionSec, bridge.minRewardPlaySec);
      // Analytics must be independent of rewards, local storage.
      if (reward.eligible) {
        try { bridge.recordPlay?.(session, reward.sessionSec); }
        catch (statsError) { console.warn('[KidscadeGameLauncher] stats enqueue failed:', statsError); }
      }
      bridge.checkpointPlayTime?.(closedAt);

      if (reward.eligible) {
        const earned = bridge.addSproutPower?.(reward.rewardPower, `게임 도전 · ${session.title} · ${reward.durationText}`);
        if (typeof window !== 'undefined') {
          try {
            window.KidscadeActivity?.record?.('play', {
              title: session.title + ' 플레이 완료',
              summary: reward.durationText + ' 플레이' + (earned?.ok ? ' · 새싹력 +' + earned.delta : ''),
              place: session.title, gameId: session.id
            });
          } catch (activityError) {
            console.warn('[KidscadeGameLauncher] local activity write failed:', activityError);
          }
          try {
            window.KidscadeProfileHistory?.recordSession?.({
              eventId: session.profileEventId,
              id: session.id,
              category: session.category,
              seconds: reward.sessionSec
            });
            window.KidscadeProfileHistory?.renderBrowserUI?.();
          } catch (profileError) {
            console.warn('[KidscadeGameLauncher] local profile history write failed:', profileError);
          }
        }
      } else if (sessionSec > 0) {
        bridge.showToast?.(`학습시간 ${sessionSec}초는 저장했어요. 새싹력과 미션은 ${Math.max(0, Math.floor(finiteNumber(bridge.minRewardPlaySec, DEFAULT_MIN_REWARD_SECONDS)))}초 이상 플레이하면 인정돼요.`);
      }

      return { handled: true, sessionSec, reward };
    } catch (error) {
      console.error('[KidscadeGameLauncher] close lifecycle failed:', error);
      bridge.showToast?.('게임은 닫혔지만 기록 정리 중 문제가 생겼어요. 다음 실행은 정상적으로 시작할 수 있습니다.');
      return { handled: true, sessionSec, reward, error };
    } finally {
      bridge.resetSession?.();
      bridge.syncBadges?.();
      bridge.afterClose?.({ session, sessionSec, reward });
    }
  }

  // Read back the existing persisted state around dispatch; never award here.
  function captureResultAwards(detail, activeGameId, dispatch, achievements, rewards) {
    const gameId = detail?.gameId, token = detail?.resultViewToken;
    const pilot = ['high_seed_volleyball','swipe_spelling','high_bridge_builder','high_seed_fc_manager','math_pi_memory','high_classroom_war_3d','science_periodic_memory','math_timing_lcd'].includes(gameId);
    const result = detail?.event === 'result' && detail.status === 'completed';
    const milestone = detail?.event === 'milestone' && ((gameId === 'high_bridge_builder' && detail.name === 'bridge_crossing') || (['high_classroom_war_3d','math_timing_lcd'].includes(gameId) && detail.name === 'wardrobe_goal'));
    const eligible = pilot && gameId === activeGameId && (result || milestone) &&
      typeof token === 'string' && /^[a-zA-Z0-9-]{1,80}$/.test(token);
    let before;
    if (eligible) {
      try { before = achievements?.loadAchievementState?.(); } catch (_) {}
    }
    dispatch();
    if (!before) return null;
    try {
      const after = achievements.loadAchievementState();
      const unlocked = [];
      for (const [id, record] of Object.entries(after.unlocked || {})) {
        if (Object.hasOwn(before.unlocked || {}, id) || !(record?.unlockedAt > 0)) continue;
        const def = achievements.getDefinition(id);
        if (!def || def.enabled === false || ![gameId,'kidscade'].includes(def.gameId)) continue;
        unlocked.push({id, title:String(def.title || '새 업적'), icon:String(def.icon || '🏆')});
      }
      const reward = rewards?.getGameReward?.(gameId);
      const status = state => rewards.inspect(reward.slot,reward.option,{
        achievementState:state,definitionFor:achievements.getDefinition
      }).status;
      const item = reward && status(before) !== 'candidate' && status(after) === 'candidate'
        ? {label:reward.label,slot:reward.slot,option:reward.option} : null;
      return unlocked.length || item ? {token,unlocked,item} : null;
    } catch (_) { return null; }
  }

  return Object.freeze({
    captureResultAwards,
    DEFAULT_MIN_REWARD_SECONDS,
    calculateReward,
    open,
    close
  });
});
