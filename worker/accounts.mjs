import {isPersonalClass,isPersonalLogin,studentOwner,isGuestAccount,createGuestAccount,allowGuestCreation} from './personal-accounts.mjs';
import {targets} from './student-goals.mjs';
import {mergeRewards,wearable} from './earned-wardrobe.mjs';
import { sanitizeChibiAccountAvatar } from '../chibi/account-avatar-policy.mjs';
import { authorizeGlobalAdmin, authorizeTeacherForClass, ensureTeacherCredential } from './teacher-auth.mjs';
import { createQrCredential, hashQrToken, isValidQrToken, ensureStudentQrColumns } from './qr-login.mjs';

const JSON_HEADERS = Object.freeze({
  'content-type': 'application/json; charset=utf-8',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'same-origin'
});

const SESSION_COOKIE = 'kc_session';
// Browsers cap persistent cookies (Chromium currently caps them at about 400 days).
// Re-issuing this first-party cookie from /me keeps actively used classroom devices
// signed in without a heartbeat or per-tab server session.
const SESSION_MAX_AGE_SEC = 400 * 24 * 60 * 60;
const SESSION_REFRESH_WINDOW_SEC = 180 * 24 * 60 * 60;
const MAX_STATE_BYTES = 96 * 1024;
const MAX_STUDENTS_PER_BATCH = 40;
const LOGIN_LOCK_THRESHOLD = 5;
const LOGIN_LOCK_MINUTES = 10;
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...JSON_HEADERS, 'cache-control': 'no-store', ...extraHeaders }
  });
}

function nowIso() {
  return new Date().toISOString();
}

function clampInt(value, min, max) {
  const number = Math.floor(Number(value));
  if (!Number.isFinite(number)) return min;
  return Math.min(max, Math.max(min, number));
}

export function normalizeLoginId(value) {
  return String(value || '').trim().toUpperCase().replace(/\s+/g, '');
}

export function isValidLoginId(value) {
  return /^[A-Z0-9-]{5,32}$/.test(normalizeLoginId(value));
}

export function isValidPin(value) {
  return /^\d{6}$/.test(String(value || ''));
}

export function sanitizeNickname(value) {
  return String(value ?? '')
    .replace(/[<>\u0000-\u001f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 12) || '새싹 게이머';
}

function bytesToHex(bytes) {
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}

function bytesToBase64(bytes) {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function base64ToBytes(text) {
  const binary = atob(String(text || ''));
  return Uint8Array.from(binary, ch => ch.charCodeAt(0));
}

function randomBytes(length = 32) {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return bytes;
}

function randomToken() {
  return bytesToHex(randomBytes(32));
}

function randomCode(length = 5) {
  const bytes = randomBytes(length);
  let out = '';
  for (let i = 0; i < length; i += 1) out += ALPHABET[bytes[i] % ALPHABET.length];
  return out;
}

function randomPin() {
  const bytes = randomBytes(4);
  const value = ((bytes[0] << 24) | (bytes[1] << 16) | (bytes[2] << 8) | bytes[3]) >>> 0;
  return String(100000 + (value % 900000));
}

async function sha256(value) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(value)));
  return bytesToHex(new Uint8Array(digest));
}

export async function hashPin(loginId, pin, pepper) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(String(pepper || '')),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign(
    'HMAC',
    key,
    new TextEncoder().encode(`${normalizeLoginId(loginId)}:${String(pin)}`)
  );
  return bytesToHex(new Uint8Array(signature));
}

async function studentPinEncryptionKey(pepper) {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(`kidscade-student-pin:${String(pepper || '')}`)
  );
  return crypto.subtle.importKey('raw', digest, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
}

export async function encryptStudentPin(pin, pepper) {
  const value = String(pin || '');
  if (!isValidPin(value)) throw new Error('invalid-pin');
  const iv = randomBytes(12);
  const key = await studentPinEncryptionKey(pepper);
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    new TextEncoder().encode(value)
  );
  return { ciphertext: bytesToBase64(new Uint8Array(encrypted)), iv: bytesToBase64(iv) };
}

export async function decryptStudentPin(ciphertext, iv, pepper) {
  if (!ciphertext || !iv) return '';
  const key = await studentPinEncryptionKey(pepper);
  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: base64ToBytes(iv) },
    key,
    base64ToBytes(ciphertext)
  );
  return new TextDecoder().decode(decrypted);
}

export async function ensureStudentPinColumns(env) {
  if (!env?.DB) return false;
  const info = await env.DB.prepare('PRAGMA table_info(student_accounts)').all();
  const names = new Set((info?.results || []).map(row => String(row.name || '')));
  if (!names.size) return false;

  const statements = [];
  if (!names.has('pin_ciphertext')) statements.push('ALTER TABLE student_accounts ADD COLUMN pin_ciphertext TEXT');
  if (!names.has('pin_iv')) statements.push('ALTER TABLE student_accounts ADD COLUMN pin_iv TEXT');

  for (const sql of statements) {
    try {
      await env.DB.prepare(sql).run();
    } catch (error) {
      const message = String(error?.message || '');
      if (!/duplicate column|already exists/i.test(message)) throw error;
    }
  }
  return true;
}

function secureEqual(left, right) {
  const a = String(left || '');
  const b = String(right || '');
  let diff = a.length ^ b.length;
  const length = Math.max(a.length, b.length);
  for (let i = 0; i < length; i += 1) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

function getBearer(request) {
  const auth = request.headers.get('authorization') || '';
  return auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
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

export function makeSessionCookie(token, maxAge = SESSION_MAX_AGE_SEC) {
  return `${SESSION_COOKIE}=${token}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Strict`;
}

function clearSessionCookie() {
  return makeSessionCookie('', 0);
}

async function parseJson(request) {
  const type = request.headers.get('content-type') || '';
  if (!type.toLowerCase().includes('application/json')) throw new Error('json-required');
  return request.json();
}

function requireConfig(env, { teacher = false } = {}) {
  if (!env.DB) return json({ ok: false, error: 'account_database_not_configured' }, 503);
  if (!env.KIDSCADE_ACCOUNT_PEPPER) return json({ ok: false, error: 'account_secret_not_configured' }, 503);
  if (teacher && !env.KIDSCADE_ADMIN_KEY) return json({ ok: false, error: 'teacher_admin_not_configured' }, 503);
  return null;
}

export function authorizeTeacher(request, env) {
  return authorizeGlobalAdmin(request, env);
}

function safeObject(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}

function safeArray(value, limit = 400) {
  return Array.isArray(value) ? value.slice(0, limit) : [];
}

function cleanStringMap(value, maxEntries = 80) {
  const input = safeObject(value);
  const out = {};
  Object.entries(input).slice(0, maxEntries).forEach(([key, entry]) => {
    const safeKey = String(key || '').trim().slice(0, 80);
    if (!safeKey || ['__proto__', 'prototype', 'constructor'].includes(safeKey)) return;
    if (typeof entry === 'string' || typeof entry === 'number' || typeof entry === 'boolean' || entry === null) {
      out[safeKey] = typeof entry === 'string' ? entry.slice(0, 180) : entry;
    }
  });
  return out;
}

function boundedJsonObject(value, byteLimit = 48 * 1024) {
  const input = safeObject(value);
  const text = JSON.stringify(input);
  if (new TextEncoder().encode(text).byteLength > byteLimit) return {};
  return JSON.parse(text);
}

export function sanitizeSyncState(input) {
  const state = safeObject(input);
  const profile = safeObject(state.profile);
  const out = {
    version: 1,
    profile: {
      version: 1,
      nickname: sanitizeNickname(profile.nickname),
      createdAt: typeof profile.createdAt === 'string' ? profile.createdAt.slice(0, 40) : '',
      updatedAt: typeof profile.updatedAt === 'string' ? profile.updatedAt.slice(0, 40) : ''
    },
    sproutPower: clampInt(state.sproutPower, 0, 1_000_000_000),
    chibiAvatar: sanitizeChibiAccountAvatar(state.chibiAvatar),
    avatarV4: typeof state.avatarV4==='string'&&/^(?:[0-9a-f]{9}|x[0-9a-n]{2}[0-9a-f][0-9a-n][0-9a-f][0-9a-n][0-9a-f]{3}[0-7])$/.test(state.avatarV4)?state.avatarV4:null,
    playHistory: boundedJsonObject(state.playHistory, 56 * 1024),
  };
  const bytes = new TextEncoder().encode(JSON.stringify(out)).byteLength;
  if (bytes > MAX_STATE_BYTES) throw new Error('state-too-large');
  return out;
}

// Student Chibi is archival only: never accept a new value from an old client.
// Sync evidence for personal history only. Never use client timestamps or
// progress to authorize currency, roles, competitive scores or new purchases.
export function mergeGoalHistory(stored, incoming, now = Date.now()) {
  const goals = {...safeObject(stored)};
  for (const [id,pair] of Object.entries(safeObject(incoming))) {
    if (!Object.hasOwn(targets,id) || !Array.isArray(pair) || pair.length !== 2) continue;
    const [at,progress] = pair;
    if (!Number.isSafeInteger(at) || at<0 || at>now+300000 ||
        !Number.isSafeInteger(progress) || progress<0) continue;
    const [previous=0,best=0] = goals[id] || [];
    const earliest = previous && at ? Math.min(previous,at) : previous || at;
    const value = Math.max(best,Math.min(progress,targets[id]));
    if (earliest || value) goals[id] = [earliest,value];
  }
  return goals;
}

// Profile display state only. No client-supplied reward amount or mission text.
export function sanitizeExtras(value, previous={}, now=Date.now()) {
  const input=safeObject(value);
  const ids=(list,limit)=>[...new Set((Array.isArray(list)?list:[]).filter(id=>
    typeof id==='string' && /^[a-z0-9_-]{1,80}$/i.test(id)))].slice(0,limit);
  const today=new Date(now+9*3600000).toISOString().slice(0,10);
  const valid=d=>typeof d==='string' && /^20\d\d-\d\d-\d\d$/.test(d) && d<=today &&
    Number.isFinite(Date.parse(d)) && new Date(d).toISOString().slice(0,10)===d;
  const attendance=[...new Set([...(previous.attendance||[]),
    ...(Array.isArray(input.attendance)?input.attendance:[])].filter(valid))].sort().slice(-90);
  let daily=previous.daily || null;
  if(valid(input.daily?.date) && Array.isArray(input.daily.progress) &&
      (!daily || input.daily.date>=daily.date)){
    const date=input.daily.date;
    const progress=[1,1,2].map((limit,i)=>Math.max(date===daily?.date?daily.progress[i]:0,
      clampInt(input.daily.progress[i],0,limit)));
    daily={date,progress};
  }
  return {favorites:ids(input.favorites??previous.favorites,256),
    recents:ids(input.recents??previous.recents,4),attendance,daily};
}

export function sanitizeStudentSyncState(input, storedState) {
  const state=sanitizeSyncState({...safeObject(input), chibiAvatar: safeObject(storedState).chibiAvatar});
  if (new TextEncoder().encode(JSON.stringify(input?.playHistory || {})).length > 56*1024)
    throw new Error('state-too-large');
  state.extras=sanitizeExtras(input?.extras,storedState?.extras);
  state.goals=mergeGoalHistory(storedState?.goals,input?.goals);
  state.wardrobeGoals=mergeRewards(storedState?.wardrobeGoals,input?.wardrobeGoals);
  state.avatarV4=wearable(state.avatarV4,state.wardrobeGoals);
  if(new TextEncoder().encode(JSON.stringify(state)).byteLength>MAX_STATE_BYTES)throw new Error('state-too-large');
  return state;
}

// Separate HMAC domain from PINs and QR codes. The deployment secret stays in the Worker.
export async function draftKeyForStudent(id, pepper) {
  if (!id || !pepper) throw Error('missing-recovery-identity');
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw',enc.encode(pepper),
    {name:'HMAC',hash:'SHA-256'},false,['sign']);
  const bytes = await crypto.subtle.sign('HMAC',key,enc.encode('kidscade/recovery/v2/'+id));
  return bytesToBase64(new Uint8Array(bytes));
}

function accountPayload(row) {
  let state = {};
  try { state = row?.state_json ? JSON.parse(row.state_json) : {}; } catch (_) {}
  // Old clients may have synced retired wardrobe fields. Never send them back.
  if (state && typeof state === 'object') {
    delete state.avatarInventory;
    delete state.avatarEquipped;
    delete state.avatarPurchaseCount;
    delete state.avatarSeeds;
    if(state.extras && typeof state.extras==='object')delete state.extras.claimed;
    delete state.seeds;
    delete state.inventory;
    delete state.equipped;
    state.wardrobeGoals=mergeRewards(state.wardrobeGoals);
    state.avatarV4=wearable(sanitizeSyncState({avatarV4:state.avatarV4}).avatarV4,state.wardrobeGoals);
  }
  return {
    account: {
      role: 'student',
      loginId: row.login_id,
      nickname: row.nickname || '새싹 게이머',
      className: row.class_name || '',
      classCode: row.class_code || '',
      ...(isPersonalClass(row.class_id)?{personal:true}:{}),
      ...(isGuestAccount(row)?{guest:true}:{}),
      revision: Number(row.state_revision || 0),
      lastLoginAt: row.last_login_at || null
    },
    state
  };
}

export async function requireStudent(request, env) {
  const missing = requireConfig(env);
  if (missing) return { response: missing };
  const token = parseCookies(request)[SESSION_COOKIE] || '';
  if (!/^[0-9a-f]{64}$/i.test(token)) return { response: json({ ok: false, error: 'not_authenticated' }, 401) };
  const tokenHash = await sha256(token);
  const row = await env.DB.prepare(`
    SELECT s.token_hash, s.expires_at,
           a.id AS student_id, a.class_id, a.login_id, a.nickname, a.state_json, a.state_revision,
           a.last_login_at, a.disabled,
           c.name AS class_name, c.class_code
    FROM student_sessions s
    JOIN student_accounts a ON a.id = s.student_id
    JOIN kidscade_classes c ON c.id = a.class_id
    WHERE s.token_hash = ?
  `).bind(tokenHash).first();
  if (!row || row.disabled) return { response: json({ ok: false, error: 'not_authenticated' }, 401, { 'set-cookie': clearSessionCookie() }) };
  if (!row.expires_at || new Date(row.expires_at).getTime() <= Date.now()) {
    await env.DB.prepare('DELETE FROM student_sessions WHERE token_hash = ?').bind(tokenHash).run();
    return { response: json({ ok: false, error: 'session_expired' }, 401, { 'set-cookie': clearSessionCookie() }) };
  }
  return { row, tokenHash, token };
}

async function refreshStudentSessionIfNeeded(auth, env) {
  const expiresAt = new Date(auth?.row?.expires_at || 0).getTime();
  const remainingMs = expiresAt - Date.now();
  if (!Number.isFinite(remainingMs) || remainingMs > SESSION_REFRESH_WINDOW_SEC * 1000) return false;
  const nextExpiresAt = new Date(Date.now() + SESSION_MAX_AGE_SEC * 1000).toISOString();
  await env.DB.prepare(
    'UPDATE student_sessions SET expires_at = ? WHERE token_hash = ?'
  ).bind(nextExpiresAt, auth.tokenHash).run();
  auth.row.expires_at = nextExpiresAt;
  return true;
}

export async function login(request, env, afterProof) {
  const missing = requireConfig(env);
  if (missing) return missing;
  await ensureStudentPinColumns(env);
  let body;
  try { body = await parseJson(request); } catch (_) { return json({ ok: false, error: 'invalid_json' }, 400); }
  const loginId = normalizeLoginId(body?.loginId);
  const pin = String(body?.pin || '');
  if (!isValidLoginId(loginId) || !isValidPin(pin)) return json({ ok: false, error: 'invalid_credentials' }, 401);

  const row = await env.DB.prepare(`
    SELECT a.*, c.name AS class_name, c.class_code
    FROM student_accounts a
    JOIN kidscade_classes c ON c.id = a.class_id
    WHERE a.login_id = ? COLLATE NOCASE
  `).bind(loginId).first();
  if (!row || row.disabled || (isPersonalLogin(row.login_id) && !row.pin_ciphertext)) return json({ ok: false, error: 'invalid_credentials' }, 401);

  if (row.locked_until && new Date(row.locked_until).getTime() > Date.now()) {
    const retryAfterSec = Math.max(1, Math.ceil((new Date(row.locked_until).getTime() - Date.now()) / 1000));
    return json({ ok: false, error: 'temporarily_locked', retryAfterSec }, 429, { 'retry-after': String(retryAfterSec) });
  }

  const expected = await hashPin(loginId, pin, env.KIDSCADE_ACCOUNT_PEPPER);
  if (!secureEqual(expected, row.pin_hash)) {
    const failures = Number(row.failed_attempts || 0) + 1;
    const lockedUntil = failures >= LOGIN_LOCK_THRESHOLD
      ? new Date(Date.now() + LOGIN_LOCK_MINUTES * 60 * 1000).toISOString()
      : null;
    await env.DB.prepare(`
      UPDATE student_accounts SET failed_attempts = ?, locked_until = ?, updated_at = ? WHERE id = ?
    `).bind(lockedUntil ? 0 : failures, lockedUntil, nowIso(), row.id).run();
    return json({ ok: false, error: lockedUntil ? 'temporarily_locked' : 'invalid_credentials' }, lockedUntil ? 429 : 401);
  }

  if (afterProof) return afterProof(row);
  const encryptedPin = await encryptStudentPin(pin, env.KIDSCADE_ACCOUNT_PEPPER);
  const token = randomToken();
  const tokenHash = await sha256(token);
  const createdAt = nowIso();
  const expiresAt = new Date(Date.now() + SESSION_MAX_AGE_SEC * 1000).toISOString();
  // Opportunistic global cleanup prevents abandoned classroom-device sessions
  // from accumulating forever. This is one bounded D1 write per successful login.
  await env.DB.prepare('DELETE FROM student_sessions WHERE expires_at <= ?').bind(createdAt).run();
  await env.DB.prepare(`
    INSERT INTO student_sessions (token_hash, student_id, created_at, expires_at)
    VALUES (?, ?, ?, ?)
  `).bind(tokenHash, row.id, createdAt, expiresAt).run();
  await env.DB.prepare(`
    UPDATE student_accounts
    SET failed_attempts = 0, locked_until = NULL, last_login_at = ?, updated_at = ?,
        pin_ciphertext = ?, pin_iv = ?
    WHERE id = ?
  `).bind(createdAt, createdAt, encryptedPin.ciphertext, encryptedPin.iv, row.id).run();

  row.last_login_at = createdAt;
  return json({ ok: true, ...accountPayload(row), recoveryKey:await draftKeyForStudent(row.id,env.KIDSCADE_ACCOUNT_PEPPER) }, 200, { 'set-cookie': makeSessionCookie(token) });
}

async function qrLogin(request, env) {
  const missing = requireConfig(env);
  if (missing) return missing;
  await ensureStudentQrColumns(env);
  let body;
  try { body = await parseJson(request); } catch (_) { return json({ ok: false, error: 'invalid_json' }, 400); }
  const qrToken = String(body?.token || '').trim().toLowerCase();
  if (!isValidQrToken(qrToken)) return json({ ok: false, error: 'invalid_qr' }, 401);

  const qrTokenHash = await hashQrToken(qrToken);
  const row = await env.DB.prepare(`
    SELECT a.*, c.name AS class_name, c.class_code
    FROM student_accounts a
    JOIN kidscade_classes c ON c.id = a.class_id
    WHERE a.qr_token_hash = ?
  `).bind(qrTokenHash).first();
  if (!row || row.disabled) return json({ ok: false, error: 'invalid_qr' }, 401);

  const previousToken = parseCookies(request)[SESSION_COOKIE] || '';
  if (/^[0-9a-f]{64}$/i.test(previousToken)) {
    const previousHash = await sha256(previousToken);
    await env.DB.prepare('DELETE FROM student_sessions WHERE token_hash = ?').bind(previousHash).run();
  }

  const sessionToken = randomToken();
  const sessionTokenHash = await sha256(sessionToken);
  const createdAt = nowIso();
  const expiresAt = new Date(Date.now() + SESSION_MAX_AGE_SEC * 1000).toISOString();
  await env.DB.prepare('DELETE FROM student_sessions WHERE expires_at <= ?').bind(createdAt).run();
  await env.DB.prepare(`
    INSERT INTO student_sessions (token_hash, student_id, created_at, expires_at)
    VALUES (?, ?, ?, ?)
  `).bind(sessionTokenHash, row.id, createdAt, expiresAt).run();
  await env.DB.prepare(`
    UPDATE student_accounts
    SET failed_attempts = 0, locked_until = NULL, last_login_at = ?, updated_at = ?
    WHERE id = ?
  `).bind(createdAt, createdAt, row.id).run();

  row.last_login_at = createdAt;
  return json({ ok: true, ...accountPayload(row), recoveryKey:await draftKeyForStudent(row.id,env.KIDSCADE_ACCOUNT_PEPPER) }, 200, { 'set-cookie': makeSessionCookie(sessionToken) });
}

async function logout(request, env) {
  const token = parseCookies(request)[SESSION_COOKIE] || '';
  if (env.DB && /^[0-9a-f]{64}$/i.test(token)) {
    const tokenHash = await sha256(token);
    await env.DB.prepare('DELETE FROM student_sessions WHERE token_hash = ?').bind(tokenHash).run();
  }
  return json({ ok: true }, 200, { 'set-cookie': clearSessionCookie() });
}

// The lobby calls this only at an explicit game start, never at page view.
async function guestLogin(request,env){
  if(env.KIDSCADE_GUEST_ACCOUNTS!=='1')return json({ok:false,error:'guest_not_enabled'},404);
  const missing=requireConfig(env);
  if(missing)return missing;
  if(request.headers.get('origin')!==new URL(request.url).origin)
    return json({ok:false,error:'invalid_origin'},403);
  const cookies=parseCookies(request);
  // Do not replace an existing student/teacher or a concurrently completed login.
  if(cookies[SESSION_COOKIE]||cookies.kc_teacher_session)
    return json({ok:false,error:'account_changed'},409);
  if(!/^application\/json(?:;|$)/i.test(request.headers.get('content-type')||''))
    return json({ok:false,error:'invalid_json'},400);
  // The request only carries a boolean. Refuse oversized bodies, even chunked.
  const reader=request.body?.getReader();
  if(!reader)return json({ok:false,error:'invalid_json'},400);
  let raw='',size=0;
  for(;;){
    const {done,value}=await reader.read();
    if(done)break;
    size+=value.byteLength;
    if(size>128){await reader.cancel();return json({ok:false,error:'too_large'},413);}
    raw+=new TextDecoder().decode(value);
  }
  let data;
  try{data=JSON.parse(raw);}catch{return json({ok:false,error:'invalid_json'},400);}
  if(typeof data?.publicRanking!=='boolean')return json({ok:false,error:'invalid_json'},400);
  if(!await allowGuestCreation(request,env))return json({ok:false,error:'try_later'},429);
  const token=randomToken();
  const row=await createGuestAccount(env,await sha256(token),
    new Date(Date.now()+SESSION_MAX_AGE_SEC*1000).toISOString(),data.publicRanking);
  return json({ok:true,...accountPayload(row),recoveryKey:await draftKeyForStudent(row.student_id,env.KIDSCADE_ACCOUNT_PEPPER)},
    200,{'set-cookie':makeSessionCookie(token)});
}

async function me(request, env) {
  const auth = await requireStudent(request, env);
  if (auth.response) return auth.response;
  await refreshStudentSessionIfNeeded(auth, env);
  // Refreshing the cookie itself is cheap and keeps active iPads signed in.
  // The database expiry is only extended inside the refresh window above.
  return json(
    { ok: true, ...accountPayload(auth.row), recoveryKey:await draftKeyForStudent(auth.row.student_id,env.KIDSCADE_ACCOUNT_PEPPER) },
    200,
    { 'set-cookie': makeSessionCookie(auth.token) }
  );
}

async function syncState(request, env) {
  const auth = await requireStudent(request, env);
  if (auth.response) return auth.response;
  let body;
  try { body = await parseJson(request); } catch (_) { return json({ ok: false, error: 'invalid_json' }, 400); }
  // Bind the submitted snapshot to its original account and revision.
  // A server-side read here alone cannot detect another device's earlier write.
  if (!Number.isSafeInteger(body?.baseRevision) || body.baseRevision < 0)
    return json({ok:false,error:'revision_required'},409);
  if (body.loginId !== auth.row.login_id)
    return json({ok:false,error:'account_changed'},409);
  if (body.baseRevision !== Number(auth.row.state_revision))
    return json({ok:false,error:'state_conflict'},409);
  let state;
  if(body?.state?.wardrobeOwner && body.state.wardrobeOwner!==studentOwner(auth.row.class_code,auth.row.login_id))
    return json({ok:false,error:'account_changed'},409);
  try { state = sanitizeStudentSyncState(body?.state, accountPayload(auth.row).state); } catch (error) {
    return json({ ok: false, error: error?.message === 'state-too-large' ? 'state_too_large' : 'invalid_state' }, 400);
  }
  const nickname = sanitizeNickname(state.profile?.nickname);
  const now = nowIso();
  const written=await env.DB.prepare(`
    UPDATE student_accounts
    SET state_json = ?, state_revision = state_revision + 1, nickname = ?, updated_at = ?
    WHERE id = ? AND state_revision = ?
  `).bind(JSON.stringify(state), nickname, now, auth.row.student_id,body.baseRevision).run();
  if(written.meta?.changes===0)return json({ok:false,error:'state_conflict'},409);
  // A follow-up SELECT could acknowledge a later writer's revision.
  const updated = {...auth.row, nickname, state_json:JSON.stringify(state),
    state_revision:body.baseRevision + 1};
  return json({ ok: true, ...accountPayload(updated) });
}

async function uniqueClassCode(env) {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const code = randomCode(5);
    const found = await env.DB.prepare('SELECT id FROM kidscade_classes WHERE class_code = ?').bind(code).first();
    if (!found) return code;
  }
  throw new Error('class-code-exhausted');
}

async function createClass(request, env) {
  const denied = authorizeTeacher(request, env);
  if (denied) return denied;
  await ensureStudentPinColumns(env);
  await ensureStudentQrColumns(env);
  let body;
  try { body = await parseJson(request); } catch (_) { return json({ ok: false, error: 'invalid_json' }, 400); }
  const name = String(body?.name || '').trim().replace(/\s+/g, ' ').slice(0, 40);
  const count = clampInt(body?.count, 1, MAX_STUDENTS_PER_BATCH);
  if (!name) return json({ ok: false, error: 'class_name_required' }, 400);

  const classCode = await uniqueClassCode(env);
  const classId = crypto.randomUUID();
  const createdAt = nowIso();
  await env.DB.prepare(`
    INSERT INTO kidscade_classes (id, class_code, name, created_at)
    VALUES (?, ?, ?, ?)
  `).bind(classId, classCode, name, createdAt).run();

  const credentials = [];
  const statements = [];
  for (let index = 1; index <= count; index += 1) {
    const loginId = `KC-${classCode}-${String(index).padStart(2, '0')}`;
    const pin = randomPin();
    const pinHash = await hashPin(loginId, pin, env.KIDSCADE_ACCOUNT_PEPPER);
    const encryptedPin = await encryptStudentPin(pin, env.KIDSCADE_ACCOUNT_PEPPER);
    const qrCredential = await createQrCredential(env.KIDSCADE_ACCOUNT_PEPPER);
    const studentId = crypto.randomUUID();
    credentials.push({ loginId, pin, nickname: '새싹 게이머', qrToken: qrCredential.token });
    statements.push(env.DB.prepare(`
      INSERT INTO student_accounts (
        id, login_id, class_id, nickname, pin_hash, pin_ciphertext, pin_iv,
        qr_token_hash, qr_token_ciphertext, qr_token_iv,
        state_json, state_revision, failed_attempts, disabled, created_at, updated_at
      ) VALUES (?, ?, ?, '새싹 게이머', ?, ?, ?, ?, ?, ?, '{}', 0, 0, 0, ?, ?)
    `).bind(
      studentId, loginId, classId, pinHash, encryptedPin.ciphertext, encryptedPin.iv,
      qrCredential.tokenHash, qrCredential.ciphertext, qrCredential.iv,
      createdAt, createdAt
    ));
  }
  if (typeof env.DB.batch === 'function') await env.DB.batch(statements);
  else for (const statement of statements) await statement.run();

  const teacherCredential = await ensureTeacherCredential(env, classId, classCode);

  return json({
    ok: true,
    classroom: { id: classId, code: classCode, name, studentCount: count, createdAt },
    credentials,
    teacherCredential
  }, 201);
}

async function listClasses(request, env) {
  const denied = authorizeTeacher(request, env);
  if (denied) return denied;
  const classes = await env.DB.prepare(`
    SELECT c.id, c.class_code, c.name, c.created_at, COUNT(a.id) AS student_count
    FROM kidscade_classes c
    LEFT JOIN student_accounts a ON a.class_id = c.id
    WHERE c.id NOT LIKE 'personal:%'
    GROUP BY c.id
    ORDER BY c.created_at DESC
  `).all();
  const students = await env.DB.prepare(`
    SELECT a.id, a.login_id, a.nickname, a.last_login_at, a.disabled,
           a.state_revision, c.id AS class_id, c.class_code, c.name AS class_name
    FROM student_accounts a
    JOIN kidscade_classes c ON c.id = a.class_id
    WHERE c.id NOT LIKE 'personal:%'
    ORDER BY c.created_at DESC, a.login_id ASC
  `).all();
  return json({ ok: true, classes: classes?.results || [], students: students?.results || [] });
}

async function resetPin(request, env) {
  let body;
  try { body = await parseJson(request); } catch (_) { return json({ ok: false, error: 'invalid_json' }, 400); }
  const loginId = normalizeLoginId(body?.loginId);
  if (!isValidLoginId(loginId)) return json({ ok: false, error: 'invalid_login_id' }, 400);
  const account = await env.DB.prepare('SELECT id, class_id FROM student_accounts WHERE login_id = ? COLLATE NOCASE').bind(loginId).first();
  if (!account) return json({ ok: false, error: 'account_not_found' }, 404);
  const access = await authorizeTeacherForClass(request, env, account.class_id);
  if (access.response) return access.response;
  await ensureStudentPinColumns(env);
  const pin = randomPin();
  const pinHash = await hashPin(loginId, pin, env.KIDSCADE_ACCOUNT_PEPPER);
  const encryptedPin = await encryptStudentPin(pin, env.KIDSCADE_ACCOUNT_PEPPER);
  const now = nowIso();
  await env.DB.prepare(`
    UPDATE student_accounts
    SET pin_hash = ?, pin_ciphertext = ?, pin_iv = ?, failed_attempts = 0, locked_until = NULL, updated_at = ?
    WHERE id = ?
  `).bind(pinHash, encryptedPin.ciphertext, encryptedPin.iv, now, account.id).run();
  await env.DB.prepare('DELETE FROM student_sessions WHERE student_id = ?').bind(account.id).run();
  return json({ ok: true, loginId, pin });
}

function methodNotAllowed(allow) {
  return json({ ok: false, error: 'method_not_allowed' }, 405, { allow });
}

export async function handleAccountRequest(request, env) {
  const url = new URL(request.url);
  const path = url.pathname;
  const accountPaths = new Set([
    '/api/account/login', '/api/account/guest', '/api/account/qr-login', '/api/account/logout', '/api/account/me', '/api/account/sync',
    '/api/teacher/classes', '/api/teacher/reset-pin'
  ]);
  if (!accountPaths.has(path)) return null;

  try {
    if (path === '/api/account/guest') return request.method === 'POST' ? await guestLogin(request,env) : methodNotAllowed('POST');
    if (path === '/api/account/login') return request.method === 'POST' ? login(request, env) : methodNotAllowed('POST');
    if (path === '/api/account/qr-login') return request.method === 'POST' ? qrLogin(request, env) : methodNotAllowed('POST');
    if (path === '/api/account/logout') return request.method === 'POST' ? logout(request, env) : methodNotAllowed('POST');
    if (path === '/api/account/me') return request.method === 'GET' ? me(request, env) : methodNotAllowed('GET');
    if (path === '/api/account/sync') return request.method === 'POST' ? syncState(request, env) : methodNotAllowed('POST');
    if (path === '/api/teacher/classes') {
      if (request.method === 'GET') return listClasses(request, env);
      if (request.method === 'POST') return createClass(request, env);
      return methodNotAllowed('GET, POST');
    }
    if (path === '/api/teacher/reset-pin') return request.method === 'POST' ? resetPin(request, env) : methodNotAllowed('POST');
  } catch (error) {
    const message = String(error?.message || '');
    if (/no such table|SQLITE_ERROR/i.test(message)) {
      return json({ ok: false, error: 'account_schema_not_ready' }, 503);
    }
    console.error('[Kidscade account API]', error);
    return json({ ok: false, error: 'account_server_error' }, 500);
  }
  return null;
}

export async function googleSession(env, subject) {
  const token = randomToken();
  const now = nowIso();
  const result = await env.DB.prepare(`
    INSERT INTO student_sessions(token_hash,student_id,created_at,expires_at)
    SELECT ?,a.id,?,? FROM student_google g JOIN student_accounts a ON a.id=g.student_id
    WHERE g.subject_hash=? AND a.disabled=0 AND (a.locked_until IS NULL OR a.locked_until<=?)
  `).bind(await sha256(token),now,new Date(Date.now()+SESSION_MAX_AGE_SEC*1000).toISOString(),subject,now).run();
  if (!result.meta.changes) return json({ok:false,error:'unavailable'},403);
  await env.DB.prepare('DELETE FROM student_sessions WHERE expires_at <= ?').bind(now).run();
  return json({ok:true},200,{'set-cookie':makeSessionCookie(token),'cache-control':'no-store'});
}
