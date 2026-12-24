((factory) => {
  const root = typeof window !== 'undefined' ? window : null;
  const api = factory(root);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.KidscadeDailyUI = Object.freeze(api);
})(root => {
  'use strict';

  let attendancePending = false;

  const dailyApi = context => context?.daily || root?.KidscadeDaily || null;
  const activityApi = context => context?.activity || root?.KidscadeActivity || null;
  const sproutApi = context => context?.sproutPower || root?.KidscadeSproutPower || null;
  const docApi = context => context?.document || root?.document || null;

  function getMissionState(context = {}) {
    const daily = dailyApi(context);
    if (!daily?.getMissionState) return null;
    return daily.getMissionState(context.categoryNames || {});
  }

  const missionPower = mission => Math.max(5, Math.round(Number(mission.reward || 0) / 5));

  function renderDailyMissions(context = {}) {
    const doc = docApi(context);
    const box = doc?.getElementById?.('sook-mission-list');
    if (!box) return false;
    const state = getMissionState(context);
    if (!state || !Array.isArray(state.missions)) return false;

    box.innerHTML = '';
    state.missions.forEach(mission => {
      const done = Boolean(mission.claimed || mission.progress >= mission.goal);
      const card = doc.createElement('div');
      card.className = `sook-mission-card ${done ? 'done' : ''}`;
      card.innerHTML = `<div class="mission-title">${mission.icon} ${mission.title}</div><div class="mission-desc">${mission.desc}<br>완료 보상: 새싹력 +${missionPower(mission)}</div><div class="mission-progress">${mission.claimed ? '완료!' : `${Math.min(mission.progress, mission.goal)} / ${mission.goal}`}</div>`;
      box.appendChild(card);
    });

    const completed = state.missions.filter(mission => mission.claimed || mission.progress >= mission.goal).length;
    const total = Math.max(1, state.missions.length);
    const sideCount = doc.getElementById('sidebar-mission-count');
    const sideFill = doc.getElementById('sidebar-mission-fill');
    const sideNote = doc.getElementById('sidebar-mission-note');
    if (sideCount) sideCount.textContent = `${completed} / ${state.missions.length}`;
    if (sideFill) sideFill.style.width = `${(completed / total) * 100}%`;
    if (sideNote) sideNote.textContent = completed >= state.missions.length
      ? '오늘의 미션 완료! 멋지게 해냈어요.'
      : `미션 ${state.missions.length - completed}개가 남았어요. 완료하면 새싹력을 받아요.`;
    return true;
  }

  function updateMissionProgress(category, gameId, context = {}) {
    const daily = dailyApi(context);
    if (!daily?.advanceMissions) return { ok:false, completed:[] };
    const completed = daily.advanceMissions(category, context.categoryNames || {}).completed || [];

    completed.forEach(mission => {
      const power = missionPower(mission);
      if (!sproutApi(context)?.earn?.(power, '일일 미션 · ' + mission.title)?.ok) return;
      context.showToast?.(`${mission.title} 완료! 새싹력 +${power}`, true);
      activityApi(context)?.record?.('mission', {
        title: mission.title + ' 완료!',
        summary: '새싹력 +' + power,
        place: '오늘의 미션',
        gameId: gameId || ''
      });
    });

    renderDailyMissions(context);
    return { ok:true, completed };
  }

  function checkAttendance(context = {}) {
    const daily = dailyApi(context);
    if (attendancePending) return { ok:false, reason:'pending' };
    const claimed = daily?.isAttendanceClaimed?.() ?? false;
    if (claimed) return { ok:false, reason:'already-claimed' };

    attendancePending = true;
    try {
      daily?.markAttendanceClaimed?.();
      activityApi(context)?.record?.('attendance', {
        title: '오늘의 출석 완료!',
        summary: '출석 확인',
        place: '키즈케이드',
        dedupeKey: 'attendance-' + new Date().toLocaleDateString('sv-SE')
      });
      return { ok:true };
    } finally {
      attendancePending = false;
    }
  }

  function isAttendancePending() {
    return attendancePending;
  }

  return Object.freeze({
    getMissionState,
    renderDailyMissions,
    updateMissionProgress,
    checkAttendance,
    isAttendancePending
  });
});
