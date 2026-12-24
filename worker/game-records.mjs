import {isPersonalClass,isGuestAccount,GUEST_PUBLIC,GUEST_PRIVATE} from './personal-accounts.mjs';
import {background,shop,wornItem,attendancePoints} from './season-shop.mjs';
import {seasonAt,seasonProfile,expansionIds,timedBase as TIMED_BASE} from './seasons.mjs';
import {authorizeTeacherAccess} from './teacher-auth.mjs';
import {overallSkills,skillFor,piDetails,pilotDefinition} from './skill-ranks.mjs';
const JSON_HEADERS = Object.freeze({
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'same-origin'
});

const SESSION_COOKIE = 'kc_session';
const CLASSROOM_WAR_GAME_ID = 'high_classroom_war_3d';
const CLASSROOM_WAR_METRIC = 'score';
const CLASSROOM_WAR_MODE = 'v4';
const TIMING_GAME_ID = 'math_timing_lcd';
const TIMING_EXACT_METRIC = 'exact_10_hits';
const TIMING_EXACT_MODE = 'classic_v1';
const TIMING_EXACT_COOLDOWN_MS = 8000;

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...JSON_HEADERS, ...headers }
  });
}

function bytesToHex(bytes) {
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}

async function sha256(value) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(value)));
  return bytesToHex(new Uint8Array(digest));
}

function parseCookies(request) {
  const header = request.headers.get('cookie') || '';
  const out = {};
  header.split(';').forEach(part => {
    const index = part.indexOf('=');
    if (index < 0) return;
    const key = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    if (key) out[key] = value;
  });
  return out;
}

async function parseJson(request) {
  const type = request.headers.get('content-type') || '';
  if (!type.toLowerCase().includes('application/json')) throw new Error('json-required');
  return request.json();
}

async function requireStudent(request, env) {
  if (!env.DB) return { response: json({ ok: false, error: 'account_database_not_configured' }, 503) };
  const token = parseCookies(request)[SESSION_COOKIE] || '';
  if (!/^[0-9a-f]{64}$/i.test(token)) return { response: json({ ok: false, error: 'not_authenticated' }, 401) };
  const tokenHash = await sha256(token);
  const row = await env.DB.prepare(`
    SELECT a.id AS student_id, a.login_id, a.class_id, a.nickname, a.disabled,
           c.name AS class_name, c.class_code,
           s.expires_at
    FROM student_sessions s
    JOIN student_accounts a ON a.id = s.student_id
    JOIN kidscade_classes c ON c.id = a.class_id
    WHERE s.token_hash = ?
  `).bind(tokenHash).first();
  if (!row || row.disabled) return { response: json({ ok: false, error: 'not_authenticated' }, 401) };
  if (!row.expires_at || new Date(row.expires_at).getTime() <= Date.now()) {
    await env.DB.prepare('DELETE FROM student_sessions WHERE token_hash = ?').bind(tokenHash).run();
    return { response: json({ ok: false, error: 'session_expired' }, 401) };
  }
  return { row };
}

function integer(value, min, max, fallback = NaN) {
  const n = Math.floor(Number(value));
  return Number.isFinite(n) && n >= min && n <= max ? n : fallback;
}

export function computeClassroomWarScore(details = {}) {
  const survivalTenths = integer(details.survivalTenths, 0, 144000);
  const kills = integer(details.kills, 0, 200000);
  const bossKills = integer(details.bossKills, 0, 20000);
  const hazardsDestroyed = integer(details.hazardsDestroyed, 0, 50000);
  const maxArmy = integer(details.maxArmy, 1, 99999);
  if (![survivalTenths, kills, bossKills, hazardsDestroyed, maxArmy].every(Number.isFinite)) return null;
  if (bossKills > kills) return null;
  return Math.floor(
    survivalTenths +
    kills * 18 +
    bossKills * 260 +
    hazardsDestroyed * 75 +
    maxArmy / 20
  );
}

function normalizeClassroomWarDetails(raw = {}) {
  const survivalTenths = integer(raw.survivalTenths, 0, 144000);
  const kills = integer(raw.kills, 0, 200000);
  const bossKills = integer(raw.bossKills, 0, 20000);
  const hazardsDestroyed = integer(raw.hazardsDestroyed, 0, 50000);
  const maxArmy = integer(raw.maxArmy, 1, 99999);
  if (![survivalTenths, kills, bossKills, hazardsDestroyed, maxArmy].every(Number.isFinite)) return null;
  // v4 reset starts at 48 s. Subsequent bosses are at least 28 s apart.
  if (bossKills > kills || (bossKills>0 && survivalTenths < 479+(bossKills-1)*280)) return null;
  return {
    survivalTenths,
    kills,
    bossKills,
    hazardsDestroyed,
    maxArmy,
    period: Math.floor((survivalTenths / 10) / 30) + 1
  };
}

export function normalizeExact10Details(raw = {}) {
  const targetHundredths = integer(raw.targetHundredths, 0, 9999);
  const elapsedHundredths = integer(raw.elapsedHundredths, 0, 9999);
  if (targetHundredths !== 1000 || elapsedHundredths !== 1000) return null;
  return { targetHundredths, elapsedHundredths };
}


function timedDetails(gameId,d){
  if(!d||!Number.isInteger(d.ticks)||d.ticks<1||d.ticks>36000)return null;
  if(gameId==='science_periodic_memory'){
    if(d.mode!=='table'||d.range!==20||!Array.isArray(d.answers)||d.answers.length!==20)return null;
    const asked=new Set();let correct=0;
    for(const pair of d.answers){
      if(!Array.isArray(pair)||pair.length!==2||!pair.every(n=>Number.isInteger(n)&&n>=1&&n<=20)||asked.has(pair[0]))return null;
      asked.add(pair[0]);if(pair[0]===pair[1])correct++;
    }
    return {correct,ticks:d.ticks};
  }
  return d.mode==='rank'&&d.total===20&&d.timeLimit===30&&d.quizType==='word'&&Number.isInteger(d.correct)&&d.correct>=0&&d.correct<=20&&d.ticks<=6000?{correct:d.correct,ticks:d.ticks}:null;
}
function timedScore(d){return d.correct*TIMED_BASE+36000-d.ticks;}
function decodeTimed(value){return value==null?{score:null,ticks:null}:{score:Math.floor(value/TIMED_BASE),ticks:36000-value%TIMED_BASE};}

const TIMING_SERIES_MAX=44995;
function timingSeriesDetails(d){
  if(!d||d.mode!=='classic'||d.targetHundredths!==1000||!Array.isArray(d.attempts)||d.attempts.length!==5||!d.attempts.every(n=>Number.isInteger(n)&&n>=0&&n<=9999))return null;
  return {attempts:d.attempts.slice(),error:d.attempts.reduce((sum,n)=>sum+Math.abs(n-1000),0)};
}
// Challenge rewards use validated season bests and remain independent of skill rank.
export function normalizeSeasonExpansion(gameId,d){
  if(!d||d.completed!==true)return null;
  const bounded=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
  if(gameId==='high_gugudan_stairs'||gameId==='tod_heaven_stairs'){
    return d.difficulty==='HARD'&&bounded(d.steps,100000)?{score:d.steps}:null;
  }
  if(gameId==='trash_runner')return d.lives===0&&bounded(d.correct,100000)?{score:d.correct}:null;
  if(gameId==='snake_math')return d.mode==='challenge'&&d.lives===0&&bounded(d.goals,10000)?{score:d.goals}:null;
  if(gameId==='high_rhythm_dash'||gameId==='music_neon_rift'){
    const max=gameId==='high_rhythm_dash'?16:24;
    return d.practice===false&&Number.isInteger(d.stage)&&d.stage>=1&&d.stage<=max&&bounded(d.progress,100)?{stage:d.stage,score:d.progress}:null;
  }
  if(gameId==='high_seed_baseball'){
    return d.difficulty==='normal'&&d.fieldDifficulty==='normal'&&d.training===false&&Number.isInteger(d.inning)&&d.inning>=3&&d.inning<=6&&bounded(d.player,500)&&bounded(d.cpu,500)&&d.player>d.cpu?{score:d.player-d.cpu}:null;
  }
  if(gameId==='world_flag_master'||gameId==='korean_vocab'){
    const eligible=gameId==='world_flag_master'?d.mode===3&&d.continent==='world'&&d.difficulty==='standard'&&d.total===15:d.mode==='rank'&&d.category==='all'&&d.level==='all'&&d.timeLimit===10&&d.total===20;
    return eligible&&bounded(d.correct,d.total)&&Number.isInteger(d.ticks)&&d.ticks>=1&&d.ticks<=36000?{score:timedScore(d)}:null;
  }
  if(gameId==='hanja_test')return Number.isInteger(d.stage)&&d.stage>=1&&d.stage<=8&&d.total===25&&bounded(d.correct,25)?{stage:d.stage,score:d.correct}:null;
  if(gameId==='kor_hand_twist_typing'){
    if(d.mode!=='normal'||d.difficulty!=='medium'||d.seconds!==30||!bounded(d.laps,100)||!Number.isInteger(d.phraseLength)||d.phraseLength<1||d.phraseLength>200||!bounded(d.extra,d.phraseLength))return null;
    const score=d.laps*d.phraseLength+d.extra;
    return score<=1000?{score}:null;
  }
  if(gameId==='kor_typing_tadak'){
    if(d.mode!=='sentence'||d.lesson!==0||d.total!==10||d.errors!==0||!Number.isInteger(d.strokes)||d.strokes<10||d.strokes>5000||!Number.isInteger(d.ms)||d.ms<1000||d.ms>3600000)return null;
    const score=Math.round(d.strokes*60000/d.ms);
    return score<=1000?{score}:null;
  }
  if(gameId==='infinite_gugudan'){
    if(d.mode!=='cpu'||d.cpu!=='normal'||d.skill!=='gugudan'||d.table!=='all'||d.roundLimit!==2||d.wins!==2||!bounded(d.opponentWins,1)||!bounded(d.correct,3000)||d.correct===0||!bounded(d.wrong,3000))return null;
    return {score:(2-d.opponentWins)*101+Math.round(100*d.correct/(d.correct+d.wrong))};
  }
  if(gameId==='patience_tower')return d.practice===false&&d.easy===false&&d.duel===false&&d.hearts===0&&bounded(d.height,100000)?{score:d.height}:null;
  if(gameId==='western_quickdraw')return d.mode==='solo'&&d.difficulty==='normal'&&Number.isInteger(d.stage)&&d.stage>=1&&d.stage<=10&&d.playerWins===5&&bounded(d.opponentWins,4)?{stage:d.stage,score:5-d.opponentWins}:null;
  return null;
}
function definitionFor(gameId, metric, mode) {
  if(metric==='performance'&&mode==='season_run_v1'&&expansionIds.has(gameId)){
    return {personal:true,strategy:'best',stages:['high_rhythm_dash','music_neon_rift','hanja_test','western_quickdraw'].includes(gameId),normalizeDetails:d=>normalizeSeasonExpansion(gameId,d),computeValue:d=>d.score};
  }
  if(gameId===TIMING_GAME_ID&&metric==='performance'&&mode==='classic5_error_v1'){
    return {personal:true,strategy:'best',normalizeDetails:timingSeriesDetails,computeValue:d=>TIMING_SERIES_MAX-d.error};
  }
  if(metric==='performance'&&((['math_quiz','fraction_quiz'].includes(gameId)&&mode==='rank_accuracy_time_v2')||(gameId==='science_periodic_memory'&&mode==='table20_time_v1'))){
    return {personal:true,strategy:'best',normalizeDetails:d=>timedDetails(gameId,d),computeValue:timedScore};
  }
  if(['math_quiz','fraction_quiz'].includes(gameId)&&metric==='performance'&&mode==='rank_accuracy_v1'){
    return {personal:true,strategy:'best',normalizeDetails:d=>d.mode==='rank'&&d.total===20&&d.timeLimit===30&&d.quizType==='word'&&Number.isInteger(d.correct)&&d.correct>=0&&d.correct<=20?{correct:d.correct}:null,computeValue:d=>d.correct};
  }
  const pilot=pilotDefinition(gameId,metric,mode);
  if(pilot)return pilot;
  if(gameId==='math_pi_memory' && metric==='digits' && mode==='challenge_v1'){
    return {normalizeDetails:piDetails,computeValue:d=>d.count,strategy:'best',personal:true};
  }
  if (gameId === CLASSROOM_WAR_GAME_ID && metric === CLASSROOM_WAR_METRIC && mode === CLASSROOM_WAR_MODE) {
    return {
      normalizeDetails: normalizeClassroomWarDetails,
      computeValue: computeClassroomWarScore,
      strategy: 'best'
    };
  }
  if (gameId === TIMING_GAME_ID && metric === TIMING_EXACT_METRIC && mode === TIMING_EXACT_MODE) {
    return {
      normalizeDetails: normalizeExact10Details,
      computeValue: () => 1,
      strategy: 'sum',
      cooldownMs: TIMING_EXACT_COOLDOWN_MS
    };
  }
  return null;
}

function parseDetails(value) {
  if (!value) return {};
  if (typeof value === 'object') return value;
  try { return JSON.parse(String(value)); } catch (_) { return {}; }
}

export function rankGameRecordRows(rows, selfId) {
  return [...rows]
    .map(row => ({
      studentId: String(row.student_id || ''),
      nickname: String(row.nickname || '새싹 게이머').slice(0, 12),
      value: Math.max(0, Math.floor(Number(row.value || 0))),
      details: parseDetails(row.details_json),
      achievedAt: row.achieved_at || null
    }))
    .sort((a, b) =>
      b.value - a.value ||
      String(a.achievedAt || '').localeCompare(String(b.achievedAt || '')) ||
      a.nickname.localeCompare(b.nickname, 'ko') ||
      a.studentId.localeCompare(b.studentId)
    )
    .map((row, index) => ({
      rank: index + 1,
      nickname: row.nickname,
      value: row.value,
      details: row.details,
      achievedAt: row.achievedAt,
      self: row.studentId === selfId
    }));
}

async function submitRecord(request, env) {
  const auth = await requireStudent(request, env);
  if (auth.response) return auth.response;

  let body;
  try { body = await parseJson(request); } catch (_) { return json({ ok: false, error: 'invalid_json' }, 400); }

  const gameId = String(body?.gameId || '').trim();
  const metric = String(body?.metric || '').trim();
  let mode = String(body?.mode || 'default').trim();
  const definition = definitionFor(gameId, metric, mode);
  if (!definition) return json({ ok: false, error: 'unsupported_game_record' }, 400);

  if((definition.personal || Object.hasOwn(body,'loginId')) && (!body.loginId || body.loginId!==auth.row.login_id)){
    return json({ok:false,error:'account_changed'},409);
  }
  const details = definition.normalizeDetails(body?.details || {});
  if (!details) return json({ ok: false, error: 'invalid_record_details' }, 400);
  const computedValue = definition.computeValue(details);
  if (!Number.isFinite(computedValue) || computedValue < 0) {
    return json({ ok: false, error: 'invalid_record_value' }, 400);
  }

  if(definition.stages)mode+='_'+details.stage;
  const submittedValue = definition.pilot ? computedValue : integer(body?.value, 0, 1000000000);
  if (!Number.isFinite(submittedValue) || submittedValue !== computedValue) {
    return json({ ok: false, error: 'record_value_mismatch', expected: computedValue }, 400);
  }

  const existing = await env.DB.prepare(`
    SELECT value, updated_at FROM game_records
    WHERE student_id = ? AND game_id = ? AND metric = ? AND mode = ?
  `).bind(auth.row.student_id, gameId, metric, mode).first();

  const previousBest = existing ? Math.max(0, Number(existing.value || 0)) : null;
  const nowDate = new Date();
  const now = nowDate.toISOString();

  // Legacy consumers retain their existing response and score validation.
  const receipt=definition.pilot||(body.resultReceipt===true&&(
    ['math_pi_memory',CLASSROOM_WAR_GAME_ID].includes(gameId)||
    (['math_quiz','fraction_quiz','science_periodic_memory','math_timing_lcd'].includes(gameId)&&boardMode(gameId)?.[0]===mode)
  ));
  let counted=true, pilotSnapshots=null;
  if (definition.strategy === 'sum') {
    const previousUpdatedAt = existing?.updated_at ? new Date(existing.updated_at).getTime() : 0;
    if (previousUpdatedAt && Number.isFinite(previousUpdatedAt) && nowDate.getTime() - previousUpdatedAt < Number(definition.cooldownMs || 0)) {
      return json({
        ok: true,
        accepted: false,
        duplicate: true,
        improved: false,
        previousBest,
        best: previousBest ?? 0,
        details,
        achievedAt: existing?.updated_at || now
      });
    }

    const addition=await env.DB.prepare(`
      INSERT INTO game_records (
        student_id, game_id, metric, mode, value, details_json, achieved_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(student_id, game_id, metric, mode) DO UPDATE SET
        value = game_records.value + excluded.value,
        details_json = excluded.details_json,
        achieved_at = excluded.achieved_at,
        updated_at = excluded.updated_at
      WHERE game_records.updated_at <= ?
    `).bind(
      auth.row.student_id,
      gameId,
      metric,
      mode,
      submittedValue,
      JSON.stringify(details),
      now,
      now,
      new Date(nowDate.getTime()-definition.cooldownMs).toISOString()
    ).run();
    counted=addition.meta?.changes!==0;
  } else {
    const improved = previousBest === null || submittedValue > previousBest;
    const season=seasonAt(nowDate.getTime());
    const writes=[env.DB.prepare(`
      INSERT INTO season_bests(student_id,season,game_id,mode,value) VALUES(?,?,?,?,?)
      ON CONFLICT(student_id,season,game_id,mode) DO UPDATE SET value=excluded.value
      WHERE excluded.value>season_bests.value
    `).bind(auth.row.student_id,season.id,gameId,mode,submittedValue)];
    // Anonymous players publish under a season-scoped random alias only after
    // a validated ranked result. The reserved private label persists opt-out.
    // Re-check the label in SQL so a simultaneous withdrawal wins.
    const rankedMode=boardMode(gameId)?.[0];
    const rankedResult=rankedMode&&(rankedMode===mode||
      (rankedMode.endsWith('*')&&mode.startsWith(rankedMode.slice(0,-1))));
    if(env.KIDSCADE_GUEST_ACCOUNTS==='1'&&isGuestAccount(auth.row)&&rankedResult){
      writes.push(env.DB.prepare(`
        INSERT INTO season_leaderboard_optins(student_id,season,alias)
        SELECT a.id,?,? FROM student_accounts a JOIN kidscade_classes c ON c.id=a.class_id
        WHERE a.id=? AND a.disabled=0 AND c.id LIKE 'personal:%' AND c.name=?
        ON CONFLICT(student_id,season) DO NOTHING
      `).bind(season.id,'새싹-'+crypto.randomUUID().replaceAll('-','').slice(0,12).toUpperCase(),
        auth.row.student_id,GUEST_PUBLIC));
    }
    if(gameId===CLASSROOM_WAR_GAME_ID&&!isPersonalClass(auth.row.class_id)){
      // Store the class at play time. Moving class must never move leaderboard points.
      writes.push(env.DB.prepare(`
        INSERT INTO season_class_scores(class_id,season,student_id,score)
        SELECT class_id,?,id,? FROM student_accounts WHERE id=? AND class_id=? AND disabled=0
        AND NOT EXISTS(SELECT 1 FROM hidden_class_rankings WHERE class_id=?)
        ON CONFLICT(class_id,season,student_id) DO UPDATE SET score=excluded.score
        WHERE excluded.score>season_class_scores.score
      `).bind(season.id,submittedValue,auth.row.student_id,auth.row.class_id,auth.row.class_id));
    }
    if (improved) {
      writes.push(env.DB.prepare(`
        INSERT INTO game_records (
          student_id, game_id, metric, mode, value, details_json, achieved_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(student_id, game_id, metric, mode) DO UPDATE SET
          value = excluded.value,
          details_json = excluded.details_json,
          achieved_at = excluded.achieved_at,
          updated_at = excluded.updated_at
        WHERE excluded.value > game_records.value
      `).bind(
        auth.row.student_id,
        gameId,
        metric,
        mode,
        submittedValue,
        JSON.stringify(details),
        now,
        now
      ));
    }
    // Commit personal, seasonal and class-at-play records atomically.
    const classProjection=isPersonalClass(auth.row.class_id)?null:env.DB.prepare(`
        INSERT INTO season_game_class_bests(class_id,season,game_id,student_id,mode,value)
        SELECT class_id,?,?,id,?,? FROM student_accounts
        WHERE id=? AND class_id=? AND disabled=0
          AND NOT EXISTS(SELECT 1 FROM hidden_class_rankings WHERE class_id=?)
        ON CONFLICT(class_id,season,game_id,student_id,mode) DO UPDATE SET value=excluded.value
        WHERE excluded.value>season_game_class_bests.value
      `).bind(season.id,gameId,mode,submittedValue,auth.row.student_id,auth.row.class_id,auth.row.class_id);
    // D1 batch is transactional. Read both snapshots within the same batch as
    // the existing best-record writes, not in independent network requests.
    const save=async(projection,withRank=true)=>{
      const statements=projection?[...writes,projection]:writes;
      if(!receipt)return env.DB.batch(statements);
      const snapshot=()=>pilotResultSnapshot(env.DB,auth.row.student_id,gameId,metric,definition,season.id,withRank,mode);
      const rows=await env.DB.batch([snapshot(),...statements,snapshot()]);
      const before=rows?.[0]?.results?.[0],after=rows?.at(-1)?.results?.[0];
      if(before&&after)pilotSnapshots={before,after};
      return rows;
    };
    try{
      try{
        await save(classProjection);
      }catch(error){
        // A failed D1 batch rolls back all statements. On a staged migration,
        // retry without the unavailable public projections, not on other errors.
        const reason=String(error?.message);
        if(receipt&&/no such table: (?:main\.)?season_leaderboard_optins\b/i.test(reason)){
          try{await save(classProjection,false);}
          catch(e){
            if(!classProjection||!/no such table: (?:main\.)?(?:season_game_class_bests|hidden_class_rankings)\b/i.test(String(e?.message)))throw e;
            await save(null,false);
          }
        }else{
          if(!/no such table: (?:main\.)?(?:season_game_class_bests|hidden_class_rankings)\b/i.test(reason)||(!classProjection&&!receipt))throw error;
          await save(null,false);
        }
      }
    }catch(error){
      // The pre-season classroom game must still save if code arrives before D1 migrations.
      // Never retry a currency/accumulation operation or mask a real write failure.
      if(gameId!==CLASSROOM_WAR_GAME_ID ||
        !/no such table: (?:main\.)?(?:season_bests|season_class_scores|hidden_class_rankings)\b/i.test(String(error?.message)))throw error;
      if(improved)await writes.at(-1).run();
    }
  }

  let resultReceipt={};
  if(receipt&&pilotSnapshots){
    const season=seasonAt(nowDate.getTime());
    const {before,after}=pilotSnapshots;
    const points=row=>seasonProfile(season,row.seasonBest==null?[]:[
      {season:season.id,game_id:gameId,best:row.seasonBest}
    ]).records.find(r=>r.id===gameId)?.sp;
    const seasonSP=points(after),previousSP=points(before);
    resultReceipt={previousBest:before.best,previousSkill:skillFor(gameId,before.best),
      seasonSP,earnedSP:Number.isFinite(seasonSP)&&Number.isFinite(previousSP)?Math.max(0,seasonSP-previousSP):undefined,
      seasonRank:after.rank??null,previousSeasonRank:before.rank??null};
    const spec=boardMode(gameId);
    if(spec?.[2]&&spec[0]===mode){
      const decode=value=>spec[2]==='error'
        ?(value==null?null:{averageError:(TIMING_SERIES_MAX-value)/500})
        :(value==null?null:decodeTimed(value));
      resultReceipt.seasonRecord=decode(after.seasonBest);
      resultReceipt.previousSeasonRecord=decode(before.seasonBest);
      resultReceipt.seasonImproved=after.seasonBest!=null&&(before.seasonBest==null||after.seasonBest>before.seasonBest);
    }
    if(definition.pilot)return json({ok:true,best:after.best,skill:skillFor(gameId,after.best),seasonEnd:season.end,...resultReceipt});
  }
  if(definition.pilot){
    const best=await personalBest(env.DB,auth.row.student_id,gameId,metric,definition);
    return json({ok:true,best,skill:skillFor(gameId,best),seasonEnd:seasonAt(nowDate.getTime()).end});
  }
  const saved = await env.DB.prepare(`
    SELECT value, details_json, achieved_at
    FROM game_records
    WHERE student_id = ? AND game_id = ? AND metric = ? AND mode = ?
  `).bind(auth.row.student_id, gameId, metric, mode).first();

  const savedValue = pilotSnapshots?.after.best??Math.max(0, Number(saved?.value || submittedValue));
  const improved = (definition.strategy === 'sum' && counted) || (savedValue===submittedValue && (previousBest===null || submittedValue>previousBest));
  return json({
    ok: true,
    accepted: counted,
    duplicate: !counted,
    improved: counted && improved,
    previousBest,
    seasonEnd:seasonAt(nowDate.getTime()).end,
    best: savedValue,
    skill: skillFor(gameId,savedValue),
    details: parseDetails(saved?.details_json || JSON.stringify(details)),
    achievedAt: saved?.achieved_at || now,
    ...resultReceipt
  });
}

export function pilotResultSnapshot(db,student,game,metric,definition,season,withRank=true,recordMode='pilot_v1'){
  const mode=definition.stages?'pilot_v1_[0-9]*':recordMode;
  const rankSql=withRank?`WITH eligible AS (
    SELECT a.id FROM student_accounts a
    JOIN season_leaderboard_optins o ON o.student_id=a.id AND o.season=?
    WHERE a.id=? AND a.disabled=0
      AND NOT EXISTS(SELECT 1 FROM hidden_class_rankings h WHERE h.class_id=a.class_id)
  ), scores AS (
    SELECT r.student_id,SUM(r.value) AS score
    FROM season_bests r
    JOIN season_leaderboard_optins o ON o.student_id=r.student_id AND o.season=r.season
    JOIN student_accounts a ON a.id=r.student_id AND a.disabled=0
    WHERE r.season=? AND r.game_id=? AND r.mode GLOB ?
      AND EXISTS(SELECT 1 FROM eligible)
      AND NOT EXISTS(SELECT 1 FROM hidden_class_rankings h WHERE h.class_id=a.class_id)
    GROUP BY r.student_id
  ) `:'';
  const rank=withRank?`(SELECT 1+COUNT(*) FROM scores
    WHERE score>(SELECT score FROM scores WHERE student_id=?))`:'NULL';
  const sql=rankSql+`SELECT
    (SELECT SUM(value) FROM game_records WHERE student_id=? AND game_id=? AND metric=? AND mode GLOB ?) AS best,
    (SELECT SUM(value) FROM season_bests WHERE student_id=? AND season=? AND game_id=? AND mode GLOB ?) AS seasonBest,
    `+(withRank?`CASE WHEN EXISTS(SELECT 1 FROM scores WHERE student_id=?) THEN ${rank} ELSE NULL END`:rank)+' AS rank';
  return db.prepare(sql).bind(...(withRank?[season,student,season,game,mode]:[]),
    student,game,metric,mode,student,season,game,mode,...(withRank?[student,student]:[]));
}

async function personalBest(db,student,game,metric,definition){
  // Up to 40 tiny rows, one maximum per stage. Repeated clears cannot inflate the sum.
  const query=definition.stages
    ? "SELECT SUM(value) AS value FROM game_records WHERE student_id=? AND game_id=? AND metric=? AND mode GLOB 'pilot_v1_[0-9]*'"
    : "SELECT value FROM game_records WHERE student_id=? AND game_id=? AND metric=? AND mode='pilot_v1'";
  return (await db.prepare(query).bind(student,game,metric).first())?.value??null;
}

async function getRanking(request, env) {
  const auth = await requireStudent(request, env);
  if (auth.response) return auth.response;

  const url = new URL(request.url);
  const gameId = String(url.searchParams.get('gameId') || '').trim();
  const metric = String(url.searchParams.get('metric') || '').trim();
  const mode = String(url.searchParams.get('mode') || 'default').trim();
  const expected=request.headers.get('x-kidscade-login');
  if(expected!==null&&expected!==auth.row.login_id)return json({ok:false,error:'account_changed'},409);
  const definition=definitionFor(gameId,metric,mode);
  if (!definition) {
    return json({ ok: false, error: 'unsupported_game_record' }, 400);
  }

  if(definition.personal){
    if(request.headers.get('x-kidscade-login')!==auth.row.login_id)return json({ok:false,error:'account_changed'},409);
    if(definition.pilot){
      const best=await personalBest(env.DB,auth.row.student_id,gameId,metric,definition);
      const owner=gameId==='high_seed_fc_manager'?await sha256('league/'+auth.row.student_id):undefined;
      return json({ok:true,best,skill:skillFor(gameId,best),owner});
    }
    const row=await env.DB.prepare('SELECT value FROM game_records WHERE student_id=? AND game_id=? AND metric=? AND mode=?')
      .bind(auth.row.student_id,gameId,metric,mode).first();
    return json({ok:true,best:row?.value??null,skill:skillFor(gameId,row?.value)});
  }
  if(await hidden(env.DB,auth.row.class_id)){
    return json({ok:true,competitionDisabled:true,top:[],self:null});
  }
  const result = await env.DB.prepare(`
    SELECT a.id AS student_id,
           a.nickname,
           r.value,
           r.details_json,
           r.achieved_at
    FROM game_records r
    JOIN student_accounts a ON a.id = r.student_id
    WHERE a.class_id = ?
      AND a.disabled = 0
      AND r.game_id = ?
      AND r.metric = ?
      AND r.mode = ?
  `).bind(auth.row.class_id, gameId, metric, mode).all();

  const rows = result?.results || [];
  const ranked = rankGameRecordRows(rows, auth.row.student_id);
  if(gameId===CLASSROOM_WAR_GAME_ID){
    for(const row of ranked)row.skill=skillFor(gameId,row.value);
  }
  const classCountRow = await env.DB.prepare(`
    SELECT COUNT(*) AS count
    FROM student_accounts
    WHERE class_id = ? AND disabled = 0
  `).bind(auth.row.class_id).first();

  return json({
    ok: true,
    gameId,
    metric,
    mode,
    className: auth.row.class_name || '',
    memberCount: Math.max(0, Number(classCountRow?.count || 0)),
    participantCount: ranked.length,
    top: ranked.slice(0, 10),
    self: ranked.find(row => row.self) || null
  });
}

const seasonBoardGames = Object.freeze({
  high_classroom_war_3d: ['v4','점'],
  math_pi_memory: ['challenge_v1','자리'],
  high_seed_volleyball: ['pilot_v1','점'],
  high_seed_fc_manager: ['pilot_v1','점'],
  swipe_spelling: ['pilot_v1','문제'],
  high_bridge_builder: ['pilot_v1_*','별'],
  math_quiz: ['rank_accuracy_time_v2','문제',true],
  fraction_quiz: ['rank_accuracy_time_v2','문제',true],
  science_periodic_memory: ['table20_time_v1','문제',true],
  math_timing_lcd: ['classic5_error_v1','초','error'],
  high_gugudan_stairs: ['season_run_v1','층'],
  tod_heaven_stairs: ['season_run_v1','층'],
  trash_runner: ['season_run_v1','개'],
  high_rhythm_dash: ['season_run_v1_*','진행점'],
  music_neon_rift: ['season_run_v1_*','진행점'],
  high_seed_baseball: ['season_run_v1','점 차'],
  snake_math: ['season_run_v1','단계'],
  world_flag_master: ['season_run_v1','문제',true],
  korean_vocab: ['season_run_v1','문제',true],
  hanja_test: ['season_run_v1_*','문제'],
  kor_hand_twist_typing: ['season_run_v1','자'],
  kor_typing_tadak: ['season_run_v1','타/분'],
  infinite_gugudan: ['season_run_v1','점'],
  patience_tower: ['season_run_v1','m'],
  western_quickdraw: ['season_run_v1_*','점 차']
});

function boardMode(gameId) {
  return Object.hasOwn(seasonBoardGames,gameId)?seasonBoardGames[gameId]:null;
}

async function gameSeasonLeaderboard(request,env) {
  const auth=await requireStudent(request,env);
  if(auth.response)return auth.response;
  const {student_id:student,login_id:login,class_id:classId}=auth.row;
  if(request.headers.get('x-kidscade-login')!==login)return json({ok:false,error:'account_changed'},409);
  const url=new URL(request.url);
  const gameId=url.searchParams.get('gameId')||'';
  const spec=boardMode(gameId);
  if(!spec)return json({ok:false,error:'unsupported_game_record'},400);
  const now=seasonAt(Date.now());
  const period=url.searchParams.get('period')||'current';
  const scope=url.searchParams.get('scope')||'global';
  if(!['current','previous'].includes(period)||!['global','class'].includes(scope))return json({ok:false,error:'invalid_board'},400);
  const personal=isPersonalClass(classId);
  const blocked=!personal && await hidden(env.DB,classId);
  const season=period==='current'?now:seasonAt(now.start-1);
  if(request.method==='POST'){
    if(request.headers.get('origin')!==url.origin)return json({ok:false,error:'invalid_origin'},403);
    const body=await parseJson(request).catch(()=>null);
    if(typeof body?.enabled!=='boolean')return json({ok:false,error:'invalid_participation'},400);
    if(body.enabled){
      if(blocked)return json({ok:false,error:'competition_disabled'},403);
      // Random, season-scoped aliases prevent linking by real name or login ID.
      const alias='새싹-'+crypto.randomUUID().replaceAll('-','').slice(0,12).toUpperCase();
      const optin=env.DB.prepare(`
        INSERT INTO season_leaderboard_optins(student_id,season,alias) VALUES(?,?,?)
        ON CONFLICT(student_id,season) DO NOTHING
      `).bind(student,now.id,alias);
      if(isGuestAccount(auth.row)){
        await env.DB.batch([optin,env.DB.prepare(
          'UPDATE kidscade_classes SET name=? WHERE id=? AND name IN (?,?)'
        ).bind(GUEST_PUBLIC,classId,GUEST_PUBLIC,GUEST_PRIVATE)]);
      }else await optin.run();
    }else{
      // Privacy withdrawal removes public participation across all seasons,
      // but does not delete personal scores, purchases, or earned SP.
      const withdrawal=env.DB.prepare('DELETE FROM season_leaderboard_optins WHERE student_id=?').bind(student);
      if(isGuestAccount(auth.row)){
        await env.DB.batch([withdrawal,env.DB.prepare(
          'UPDATE kidscade_classes SET name=? WHERE id=? AND name IN (?,?)'
        ).bind(GUEST_PRIVATE,classId,GUEST_PUBLIC,GUEST_PRIVATE)]);
      }else await withdrawal.run();
    }
  } else if(request.method!=='GET')return methodNotAllowed('GET, POST');
  const optin=await env.DB.prepare('SELECT alias FROM season_leaderboard_optins WHERE student_id=? AND season=?').bind(student,now.id).first();
  const hasParticipation=auth.row.class_name===GUEST_PUBLIC&&isGuestAccount(auth.row)||!!optin||!!await env.DB.prepare('SELECT 1 FROM season_leaderboard_optins WHERE student_id=? LIMIT 1').bind(student).first();
  const selfBest=await env.DB.prepare(`
    SELECT SUM(value) AS value FROM season_bests
    WHERE student_id=? AND season=? AND game_id=? AND mode GLOB ?
  `).bind(student,season.id,gameId,spec[0]).first();
  const metric=gameId===CLASSROOM_WAR_GAME_ID?'score':gameId==='math_pi_memory'?'digits':'performance';
  const lifetime=await env.DB.prepare(`
    SELECT SUM(value) AS value FROM game_records
    WHERE student_id=? AND game_id=? AND metric=? AND mode GLOB ?
  `).bind(student,gameId,metric,spec[0]).first();
  const result={ok:true,gameId,scope,period,season,unit:spec[1],participating:!!optin,hasParticipation,alias:optin?.alias??null,
    lifetimeBest:lifetime?.value??null,
    personalBest:selfBest?.value??null,competitionDisabled:blocked,classAvailable:!personal,
    participantCount:0,top:[],self:null};
  if(spec[2]==='error'){
    const average=v=>v==null?null:(TIMING_SERIES_MAX-v)/500;
    result.personalBest=average(result.personalBest);result.lifetimeBest=average(result.lifetimeBest);result.averageError=true;
  }else if(spec[2]){
    const best=decodeTimed(result.personalBest),all=decodeTimed(result.lifetimeBest);
    result.personalBest=best.score;result.personalTicks=best.ticks;
    result.lifetimeBest=all.score;result.lifetimeTicks=all.ticks;
    result.timed=true;
  }
  if(blocked||scope==='class'&&personal)return json(result);
  // Fixed server-selected SQL fragments only. All user input is bound.
  // Rank ties share a rank, while row_number gives a deterministic 50-row cap.
  const table=scope==='class'?'season_game_class_bests':'season_bests';
  const classFilter=scope==='class'?' AND r.class_id=? AND a.class_id=r.class_id':'';
  const query=`
    WITH scores AS (
      SELECT r.student_id,o.alias,SUM(r.value) AS score
      FROM ${table} r
      JOIN season_leaderboard_optins o ON o.student_id=r.student_id AND o.season=r.season
      JOIN student_accounts a ON a.id=r.student_id AND a.disabled=0
      WHERE r.season=? AND r.game_id=? AND r.mode GLOB ?${classFilter}
        AND NOT EXISTS(SELECT 1 FROM hidden_class_rankings h WHERE h.class_id=a.class_id)
      GROUP BY r.student_id,o.alias
    ), ranked AS (
      SELECT student_id,alias,score,RANK() OVER(ORDER BY score DESC) AS rank,
        ROW_NUMBER() OVER(ORDER BY score DESC,alias) AS row_no,
        COUNT(*) OVER() AS participants FROM scores
    )
    SELECT alias,score,rank,row_no,participants,student_id=? AS self FROM ranked
    WHERE row_no<=50 OR student_id=? ORDER BY row_no
  `;
  const args=[season.id,gameId,spec[0],...(scope==='class'?[classId]:[]),student,student];
  const {results=[]}=await env.DB.prepare(query).bind(...args).all();
  const publicRow=({alias,score,rank,self})=>spec[2]==='error'?{alias,score:(TIMING_SERIES_MAX-score)/500,rank,self:!!self}:spec[2]?{alias,...decodeTimed(score),rank,self:!!self}:{alias,score,rank,self:!!self};
  result.participantCount=results[0]?.participants??0;
  result.top=results.filter(r=>r.row_no<=50).map(publicRow);
  const self=results.find(r=>r.self);
  result.self=self?publicRow(self):null;
  return json(result);
}

function methodNotAllowed(allow) {
  return json({ ok: false, error: 'method_not_allowed' }, 405, { allow });
}

async function hall(request,env){
  const auth=await requireStudent(request,env);
  if(auth.response)return auth.response;
  if(request.headers.get('x-kidscade-login')!==auth.row.login_id)return json({ok:false},409);
  const previous=seasonAt(seasonAt(Date.now()).start-1);
  if(isPersonalClass(auth.row.class_id))return json({ok:true,season:previous.id,top:[]});
  const {results}=await env.DB.prepare(`
    SELECT a.nickname,r.score FROM season_class_scores r
    JOIN student_accounts a ON a.id=r.student_id AND a.class_id=r.class_id
    WHERE r.class_id=? AND r.season=? AND a.disabled=0
    AND NOT EXISTS(SELECT 1 FROM hidden_class_rankings h WHERE h.class_id=r.class_id)
    ORDER BY r.score DESC,a.nickname,r.student_id LIMIT 10
  `).bind(auth.row.class_id,previous.id).all();
  return json({ok:true,season:previous.id,top:results.map(({nickname,score})=>({nickname,score}))});
}

async function summary(request,env){
  const auth=await requireStudent(request,env);
  if(auth.response)return auth.response;
  if(request.headers.get('x-kidscade-login')!==auth.row.login_id)return json({ok:false},409);
  const {results}=await env.DB.prepare(`
    SELECT game_id,SUM(value) AS best FROM game_records WHERE student_id=? AND (
      (game_id='high_classroom_war_3d' AND metric='score' AND mode='v4') OR
      (game_id='math_pi_memory' AND metric='digits' AND mode='challenge_v1') OR
      (game_id IN ('high_seed_volleyball','high_seed_fc_manager','swipe_spelling')
        AND metric='performance' AND mode='pilot_v1') OR
      (game_id='high_bridge_builder' AND metric='performance' AND mode GLOB 'pilot_v1_[0-9]*')
    ) GROUP BY game_id
  `).bind(auth.row.student_id).all();
  const current=seasonAt(Date.now());
  const previous=seasonAt(current.start-1);
  const history=await env.DB.prepare(`
    SELECT season,game_id,SUM(value) AS best FROM season_bests
    WHERE student_id=? AND season IN (?,?) GROUP BY season,game_id
  `).bind(auth.row.student_id,current.id,previous.id).all();
  const outfit=env.KIDSCADE_SEASON_SHOP==='1'?await wornItem(env.DB,auth.row.student_id):null;
  const bonus=await attendancePoints(env.DB,auth.row.student_id,current.id,previous.id);
  const seasons=[current,previous].map(s=>{
    const profile=seasonProfile(s,history.results);
    const attendance=bonus.get(s.id)||0;
    return {...profile,attendance,earned:profile.earned+attendance};
  });
  const scene=env.KIDSCADE_SEASON_SHOP==='1'?await background(env.DB,auth.row.student_id):null;
  return json({ok:true,outfit,scene,shop:env.KIDSCADE_SEASON_SHOP==='1',...overallSkills(results),seasons});
}

async function hidden(db,id){
  if(isPersonalClass(id))return true;
  try{
    return !!await db.prepare('SELECT 1 FROM hidden_class_rankings WHERE class_id=?').bind(id).first();
  }catch(error){
    if(/no such table: (?:main\.)?hidden_class_rankings\b/i.test(String(error?.message)))return true;
    throw error;
  }
}

async function competition(request,env){
  const auth=await authorizeTeacherAccess(request,env);
  if(auth.response)return auth.response;
  if(auth.global||!auth.classId||request.headers.get('x-kidscade-login')!==auth.loginId)return json({ok:false},403);
  if(request.method==='POST'){
    if(request.headers.get('origin')!==new URL(request.url).origin)return json({ok:false},403);
    const input=await parseJson(request).catch(()=>null);
    if(typeof input?.enabled!=='boolean')return json({ok:false},400);
    await env.DB.prepare(input.enabled?'DELETE FROM hidden_class_rankings WHERE class_id=?':
      'INSERT OR IGNORE INTO hidden_class_rankings(class_id) VALUES (?)').bind(auth.classId).run();
  }else if(request.method!=='GET')return methodNotAllowed('GET, POST');
  return json({ok:true,enabled:!await hidden(env.DB,auth.classId)});
}

export async function handleGameRecordRequest(request, env) {
  const path = new URL(request.url).pathname;
  try {
    if(path==='/api/account/game-records/shop'){
      if(env.KIDSCADE_SEASON_SHOP!=='1')return json({ok:false},404);
      const auth=await requireStudent(request,env);
      if(auth.response)return auth.response;
      if(request.headers.get('x-kidscade-login')!==auth.row.login_id)return json({ok:false},409);
      return await shop(request,env.DB,auth.row.student_id);
    }
    if(path==='/api/account/game-records/leaderboard')return await gameSeasonLeaderboard(request,env);
    if(path==='/api/account/game-records/hall')return request.method==='GET'?await hall(request,env):methodNotAllowed('GET');
    if(path==='/api/account/game-records/summary')return request.method==='GET'?await summary(request,env):methodNotAllowed('GET');
    if(path==='/api/account/game-records/competition')return await competition(request,env);
    if (path !== '/api/account/game-records/submit' && path !== '/api/account/game-records/ranking') return null;
    if (path === '/api/account/game-records/submit') {
      return request.method === 'POST' ? await submitRecord(request, env) : methodNotAllowed('POST');
    }
    return request.method === 'GET' ? await getRanking(request, env) : methodNotAllowed('GET');
  } catch (error) {
    const message = String(error?.message || '');
    if (/no such table: game_records|SQLITE_ERROR.*game_records/i.test(message)) {
      return json({ ok: false, error: 'game_records_schema_not_ready' }, 503);
    }
    if (/no such table|SQLITE_ERROR/i.test(message)) {
      return json({ ok: false, error: 'account_schema_not_ready' }, 503);
    }
    console.error('[Kidscade game records API]', error);
    return json({ ok: false, error: 'game_records_server_error' }, 500);
  }
}
