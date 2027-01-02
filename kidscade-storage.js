(() => {
  'use strict';

  // The retired per-game energy boost should not linger in student browsers.
  try { localStorage.removeItem('kidscade_game_play_limits'); } catch (_) {}

  const SAVE_SCHEMA_VERSION = 1;

  // Site-wide and shared subsystem state. Physical key names stay unchanged so
  // existing students keep their current local saves during the migration.
  const KEYS = Object.freeze({
    saveVersion: 'kidscade_save_version',
    sproutPower: 'kidscade_sprout_power',
    favorites: 'kidscade_favs',
    recents: 'kidscade_recents',
    age: 'kidscade_age',
    homeLayout: 'kidscade_home_layout',
    darkMode: 'kidscade_darkmode',
    claimedRanks: 'kidscade_claimed_ranks',
    petItems: 'kidscade_pet_items',
    pet: 'kidscade_pet',
    dailyMissions: 'kidscade_daily_missions',
    attendance: 'kidscade_attendance',
    playtimeSeconds: 'kidscade_playtime_sec',
    legacyPlaytimeMinutes: 'kidscade_playtime',
    audioSettings: 'kidscade_audio_settings_v1',
    avatarInventory: 'kidscade_avatar_inventory',
    avatarEquipped: 'kidscade_avatar_equipped',
    chibiAvatar: 'kidscade_chibi_avatar_v1',
    avatarV4: 'kidscade_avatar_v4',
    petCanvas: 'kidscade_sook_canvas_pet',
    gardenState: 'kidscade_garden_v1',
    languageSound: 'kidscade_language_sound',
    languageVolume: 'kidscade_language_volume',
    lifeLegacy: 'kidscade_life_v1',
    lifeWorldLegacy: 'kidscade_life_world',
    lifeWorldV1: 'kidscade_life_world_v1',
    worldV2: 'kidscade_world_v2',
    seedWorldMeta: 'kidscade_seed_world_meta_v1',
    anonymousClientId: 'kidscade_anon_client_id',
    statsVisitWeek: 'kidscade_stats_visit_week',
    serverStatsCache: 'kidscade_stats_cache_v1',
    statsPendingPlays: 'kidscade_stats_pending_plays_v1',
    profile: 'kidscade_profile_v1',
    playHistory: 'kidscade_play_history_v1',
    activityFeed: 'kidscade_activity_feed_v1',
    achievements: 'kidscade_achievements_v1',
  });

  // Existing namespaced saves owned by one game. They are catalogued separately
  // from shared state so a future D1 sync can choose whether to upload them.
  const GAME_KEYS = Object.freeze({
    oneLifeSaveV1: 'kidscade_one_life_save_v1',
    oneLifeHistoryV1: 'kidscade_one_life_history_v1',
    oneLifeHistoryTotalV1: 'kidscade_one_life_history_total_v1',
    aquariumSave: 'kidscade_aquarium_v1',
    byeokrandoSave: 'kidscade_byeokrando_v1',
    byeokrandoTutorialV2: 'kidscade_byeokrando_tutorial_v2',
    byeokrandoTradeIntelV1: 'kidscade_byeokrando_trade_intel_v1',
    musicStudioSave: 'kidscade_music_studio_v2',
    timingExact10Local: 'kidscade_timing_exact10_local_v1',
    omokArenaSave: 'kidscade_omok_arena_v1',
    internalMedicineSave: 'kidscade_internal_medicine_v1',
    schoolSurvivalSave: 'kidscade_school_survival_v2',
    worldAudioSettings: 'kidscade_world_audio_v1',
    wordchainRoomId: 'kidscade_wordchain_room_id',
    wordchainV2Session: 'kidscade_wordchain_v2_session',
    towerV2Session: 'kidscade_tower_v2_session',
    quarantineTutorialSeen: 'kidscade_quarantine17_tutorial_seen',
    quarantineBestV2: 'kidscade_quarantine17_best_v2',
    gugudanSettings: 'kidscade_gugudan_settings_v1',
    gugudanWins: 'kidscade_gugudan_wins_v1',
    gugudanHighScore: 'kidscade_gugudan_high_score_v1',
    labWaterSortBestMoves: 'kidscade_labWaterSortBestMoves',
    labWaterSortMarkers: 'kidscade_labWaterSortMarkers',
    topKingRecord: 'kidscade_top_king_record_v1',
    topKingDuels: 'kidscade_top_king_duels_v1',
    metroPlannerSave: 'kidscade_metro_planner_v1',
    disasterCityBestSeconds: 'kidscade_disaster_city_best_seconds',
    folkloreNightSave: 'kidscade_folklore_night_v1',
    bodyLabTutorialSeen: 'kidscade_body_lab_tutorial_v2',
    bodyBoxingTutorialSeen: 'kidscade_body_boxing_tutorial_v1',
    legacyGamePlayLimits: 'kidscade_game_play_limits',
    bridgeScribbleHelpSeen: 'kidscade_bridge_scribble_help_v2',
    speakJjoayoProgress: 'kidscade_speak_jjoayo_progress_v1',
    fractionSmithBest: 'kidscade_fraction_smith_best_v1',
    fractionSmithProgress: 'kidscade_fraction_smith_progress_v2',
    mafiaPassPlaySave: 'kidscade_mafia_passplay_v1',
    cubeArchitectWorldSave: 'kidscade_cube_architect_world_v1',
    // Preserve the exact physical keys previously used by the Cube Architect world saves.
    cubeArchitectWorldSaveV2: 'cubeArchitectWorldSaveV2',
    cubeArchitectWorldSaveV3: 'cubeArchitectWorldSaveV3',
    cubeArchitectWorldSaveV4_survival: 'cubeArchitectWorldSaveV4_survival',
    cubeArchitectWorldSaveV4_creative: 'cubeArchitectWorldSaveV4_creative',
    driverLicenseBest: 'kidscade_driver_license_best_v1',
    bodySlow3dTutorial: 'kidscade_body_slow3d_tutorial',
    driftSurvivalSaveV2: 'kidscade_drift_v2_save',
    driftSurvivalEndingsV2: 'kidscade_drift_endings_v2',
    perfectPitchSave: 'kidscade_perfect_pitch_v1',
    rhythmDashExtremeSave: 'kidscade_rhythm_dash_extreme_v1',
    storyBuilderSave: 'kidscade_story_builder_v1',
    takoyakiHolesSave: 'kidscade_takoyaki_holes_v1',
    pitchMelodiesV1: 'kidscade_pitch_melodies_v1',
    pitchVoiceV1: 'kidscade_pitch_voice_v1',
    vocalRangeV1: 'kidscade_vocal_range_v1',
    weathercasterBest: 'kidscade_weathercaster_best_v1',
    weathercasterVoice: 'kidscade_weathercaster_voice_v1',
    hanjaSelectedGrade: 'kidscade_hanja_selected_grade_v1',
    hanjaCardPoints: 'kidscade_hanja_card_points_v1',
    bunsikTycoonProgressV1: 'kidscade_bunsik_tycoon_progress_v1',
    teacherCampaignV2: 'kidscade_teacher_campaign_v2',
    teacherSoundMutedV1: 'kidscade_teacher_sound_muted_v1',
    unificationPresentationSaveV1: 'kidscade_unification_presentation_v1',
    juiceFarmV3: 'kidscade_juice_farm_v3',
    wordSiegeDictionary: 'kidscade_word_siege_discovered_v1',
    wordSiegeBest: 'kidscade_word_siege_best_v1',
    wordSiegeStages: 'kidscade_word_siege_stage_v1',
    moleculeWorkshopProgress: 'kidscade_molecule_workshop_progress_v1',
    teacherCampaign: 'kidscade_teacher_campaign_v1',
    squidBridgeRecord: 'kidscade_squid_bridge_v1',
    dalgonaTraceRecord: 'kidscade_dalgona_trace_v1',
    squidSurvivalRecord: 'kidscade_squid_survival_v1',
    squidSurvivalVersus: 'kidscade_squid_survival_versus_v1',
    squidPassPlay: 'kidscade_squid_passplay_v1',
    squidRedlightRecord: 'kidscade_squid_mini_redlight_v1',
    squidTugRecord: 'kidscade_squid_mini_tug_v1',
    squidMarblesRecord: 'kidscade_squid_mini_marbles_v1',
    squidFinalRecord: 'kidscade_squid_mini_final_v1',
    probabilityDiceBest: 'kidscade_dice_survival_best_v1',
  });

  // Dynamic namespaces are prefixes, not concrete localStorage records.
  const PREFIXES = Object.freeze({
    localIntervals: 'kidscade_local_intervals_v1:',
    localTitle: 'kidscade_local_title_v1:',
    languageV3: 'kidscade_language_v3_',
    gameSdkV1: 'kidscade_game_v1:',
    gameSdkV2: 'kidscade_game_v2:',
    muhanruRainBest: 'kidscade_muhanru_rain_best_'
  });

  function getStorage() {
    try {
      if (typeof localStorage === 'undefined') return null;
      const probe = '__kidscade_storage_probe__';
      localStorage.setItem(probe, '1');
      localStorage.removeItem(probe);
      return localStorage;
    } catch (_) {
      return null;
    }
  }

  function resolveKey(nameOrKey) {
    if (Object.prototype.hasOwnProperty.call(KEYS, nameOrKey)) return KEYS[nameOrKey];
    if (Object.prototype.hasOwnProperty.call(GAME_KEYS, nameOrKey)) return GAME_KEYS[nameOrKey];
    const value = String(nameOrKey || '');
    if (value.startsWith('kidscade_')) return value;
    throw new Error(`Unknown Kidscade storage key: ${value}`);
  }

  // Recognized by the namespace audit for cleanup only. Never exposed as active keys.
  const RETIRED_LOBBY_KEYS = Object.freeze(['kidscade_coins','kidscade_inventory','kidscade_equipped','kidscade_daily_reward_claimed']);
  function isRegisteredPhysicalKey(key) {
    const value = String(key || '');
    if (RETIRED_LOBBY_KEYS.includes(value)) return true;
    if (Object.values(KEYS).includes(value) || Object.values(GAME_KEYS).includes(value)) return true;
    return Object.values(PREFIXES).some(prefix => value.startsWith(prefix));
  }

  function getRaw(nameOrKey, fallback = null) {
    const storage = getStorage();
    if (!storage) return fallback;
    const value = storage.getItem(resolveKey(nameOrKey));
    return value === null ? fallback : value;
  }

  function setRaw(nameOrKey, value) {
    const storage = getStorage();
    if (!storage) return false;
    const key = resolveKey(nameOrKey);
    storage.setItem(key, String(value));
    emitChange(key, value);
    return true;
  }

  function remove(nameOrKey) {
    const storage = getStorage();
    if (!storage) return false;
    const key = resolveKey(nameOrKey);
    storage.removeItem(key);
    emitChange(key, null);
    return true;
  }

  function getJson(nameOrKey, fallback) {
    const raw = getRaw(nameOrKey, null);
    if (raw === null) return fallback;
    try {
      const parsed = JSON.parse(raw);
      return parsed ?? fallback;
    } catch (error) {
      console.warn(`[KidscadeStorage] 손상된 저장값: ${resolveKey(nameOrKey)}`, error);
      return fallback;
    }
  }

  function setJson(nameOrKey, value) {
    return setRaw(nameOrKey, JSON.stringify(value));
  }

  function getInt(nameOrKey, fallback = 0) {
    const value = Number.parseInt(getRaw(nameOrKey, ''), 10);
    return Number.isFinite(value) ? value : fallback;
  }

  function getBool(nameOrKey, fallback = false) {
    const value = getRaw(nameOrKey, null);
    if (value === null) return fallback;
    return value === 'true' || value === '1';
  }

  function emitChange(key, value) {
    if (typeof document === 'undefined' || typeof CustomEvent === 'undefined') return;
    document.dispatchEvent(new CustomEvent('kidscade:storage-changed', {
      detail: { key, value }
    }));
  }

  function ensureSaveVersion() {
    const current = getInt('saveVersion', 0);
    if (current < SAVE_SCHEMA_VERSION) setRaw('saveVersion', SAVE_SCHEMA_VERSION);
    return SAVE_SCHEMA_VERSION;
  }

  const api = Object.freeze({
    schemaVersion: SAVE_SCHEMA_VERSION,
    keys: KEYS,
    gameKeys: GAME_KEYS,
    prefixes: PREFIXES,
    resolveKey,
    isRegisteredPhysicalKey,
    getRaw,
    setRaw,
    remove,
    getJson,
    setJson,
    getInt,
    getBool,
    ensureSaveVersion
  });

  if (typeof window !== 'undefined') window.KidscadeStorage = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;

  // Retired lobby wallet and shop only. Preserve V4, game saves and season purchases.
  try {
    for (const key of [...RETIRED_LOBBY_KEYS,
      'kidscade_avatar_inventory','kidscade_avatar_equipped',
      'kidscade-avatar-v3','kidscade-pixel-avatar-v1','kidscade-avatar-shop-v2','kidscade-avatar-v2']) {
      localStorage.removeItem(key);
    }
    if (!localStorage.getItem('kidscade-avatar-studio-preview-version')?.startsWith('pixel-v4.3:')) {
      localStorage.removeItem('kidscade-avatar-studio-preview');
      localStorage.removeItem('kidscade-avatar-studio-preview-version');
    }
  } catch (_) { /* Storage may be unavailable in a private tab. */ }
  ensureSaveVersion();
})();
