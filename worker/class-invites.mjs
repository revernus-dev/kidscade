import {authorizeTeacherForClass} from './teacher-auth.mjs';
import {hashPin,encryptStudentPin,isValidPin,sanitizeNickname,requireStudent} from './accounts.mjs';
import {isPersonalClass,isGuestAccount} from './personal-accounts.mjs';
import {createQrCredential} from './qr-login.mjs';

const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const reply=(data,status=200)=>Response.json(data,{status,headers:{'cache-control':'no-store'}});
const fail=(error,status)=>reply({ok:false,error},status);
const invalid=()=>fail('invite_unavailable',400);
const enc=new TextEncoder();
async function digest(env,value){
  const key=await crypto.subtle.importKey('raw',enc.encode(env.KIDSCADE_ACCOUNT_PEPPER),
    {name:'HMAC',hash:'SHA-256'},false,['sign']);
  const hash=await crypto.subtle.sign('HMAC',key,enc.encode('class-join-v1/'+value));
  return Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');
}

async function manage(request,env,input){
  const {classId,action,capacity,hours}=input;
  if(typeof classId!=='string'||!classId||classId.length>64)return fail('invalid_class',400);
  const auth=await authorizeTeacherForClass(request,env,classId);
  if(auth.response)return auth.response;
  if(action==='revoke'){
    await env.DB.prepare('DELETE FROM class_invites WHERE class_id=?').bind(classId).run();
    return reply({ok:true});
  }
  if(action!=='issue'||!Number.isInteger(capacity)||capacity<1||capacity>50||
     ![1,24,168].includes(hours)) return fail('invalid_policy',400);
  const code=Array.from(crypto.getRandomValues(new Uint8Array(10)),n=>alphabet[n%32]).join('');
  const expiresAt=Date.now()+hours*3600000;
  const hash=await digest(env,'code/'+code);
  await env.DB.batch([
    env.DB.prepare('DELETE FROM class_invites WHERE class_id=?').bind(classId),
    env.DB.prepare('INSERT INTO class_invites(class_id,digest,capacity,expires_at) VALUES(?,?,?,?)')
      .bind(classId,hash,capacity,expiresAt)
  ]);
  return reply({ok:true,code,capacity,expiresAt});
}

async function rateAllowed(request,env){
  const minute=Math.floor(Date.now()/60000);
  const address=request.headers.get('cf-connecting-ip') || 'local';
  const bucket=parseInt((await digest(env,'rate/'+address)).slice(0,4),16)%4096;
  const limit=await env.DB.prepare(`INSERT INTO class_join_rates VALUES(?,?,1)
    ON CONFLICT(bucket) DO UPDATE SET minute=excluded.minute,
      attempts=CASE WHEN minute=excluded.minute THEN attempts+1 ELSE 1 END
    WHERE minute<>excluded.minute OR attempts<100`).bind(bucket,minute).run();
  return Boolean(limit.meta.changes);
}

export async function join(request,env,input,subject=null){
  const {pin,nickname,requestId}=input;
  const code=String(input.code||'').toUpperCase().replace(/[ -]/g,'');
  if(!/^[A-HJ-NP-Z2-9]{10}$/.test(code) || typeof pin!=='string'||!isValidPin(pin)||
     typeof nickname!=='string'||!nickname.trim()||sanitizeNickname(nickname)!==nickname||
     typeof requestId!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(requestId))return fail('invalid_form',400);
  if(!await rateAllowed(request,env))return fail('try_later',429);
  const hash=await digest(env,'code/'+code);
  const invite=await env.DB.prepare('SELECT class_id FROM class_invites WHERE digest=? AND expires_at>?')
    .bind(hash,Date.now()).first();
  if(!invite)return invalid();
  const requestHash=await digest(env,'request/'+hash+'/'+requestId);
  const loginId='KC-J'+requestHash.slice(0,12).toUpperCase();
  const id=crypto.randomUUID();
  const pepper=env.KIDSCADE_ACCOUNT_PEPPER;
  const [pinHash,encrypted,qr]=await Promise.all([
    hashPin(loginId,pin,pepper),encryptStudentPin(pin,pepper),createQrCredential(pepper)
  ]);
  const now=new Date().toISOString();
  // D1 batch is atomic. Check the live code, expiry and both caps again in the INSERT.
  const results=await env.DB.batch([
    env.DB.prepare(`INSERT INTO student_accounts
      (id,login_id,class_id,nickname,pin_hash,pin_ciphertext,pin_iv,qr_token_hash,
       qr_token_ciphertext,qr_token_iv,state_json,state_revision,failed_attempts,disabled,created_at,updated_at)
      SELECT ?,?,i.class_id,?,?,?,?,?,?,?,'{}',0,0,0,?,? FROM class_invites i
      WHERE i.digest=? AND i.expires_at>? AND
      (SELECT COUNT(*) FROM student_accounts a WHERE a.class_id=i.class_id)<50 AND
      (SELECT COUNT(*) FROM class_join_receipts r WHERE r.digest=i.digest)<i.capacity AND
      NOT EXISTS(SELECT 1 FROM class_join_receipts WHERE digest=i.digest AND request_hash=?)
      ${subject?'AND NOT EXISTS(SELECT 1 FROM student_google WHERE subject_hash=?)':''}
      ON CONFLICT(login_id) DO NOTHING`).bind(id,loginId,nickname,pinHash,encrypted.ciphertext,encrypted.iv,
        qr.tokenHash,qr.ciphertext,qr.iv,now,now,hash,Date.now(),requestHash,...(subject?[subject]:[])),
    env.DB.prepare(`INSERT INTO class_join_receipts(digest,request_hash)
      SELECT ?,? WHERE EXISTS(SELECT 1 FROM student_accounts WHERE id=?)`).bind(hash,requestHash,id),
    env.DB.prepare(`SELECT 1 AS joined FROM class_join_receipts r
      JOIN student_accounts a ON a.login_id=? WHERE r.digest=? AND r.request_hash=?`)
      .bind(loginId,hash,requestHash),
    ...(subject?[env.DB.prepare(`INSERT INTO student_google SELECT ?,id FROM student_accounts WHERE id=?`).bind(subject,id)]:[])
  ]);
  if(subject && !results[3].meta.changes)return invalid();
  if(!results[2].results?.length)return invalid();
  // Registration never creates a session. The original PIN is required by the normal login path.
  return reply({ok:true,loginId});
}

// Join an existing Google personal account to one real classroom. A single
// atomic batch claims the invite seat and moves the same student ID; no merge
// or duplicate account, and old sessions/saves remain tied to that student.
async function attach(request,env,input){
  if(env.KIDSCADE_GOOGLE_PERSONAL!=='1')return fail('not_enabled',404);
  const auth=await requireStudent(request,env);
  if(auth.response)return auth.response;
  const row=auth.row;
  if(!isPersonalClass(row.class_id))return fail('already_in_class',409);
  if(isGuestAccount(row))return fail('google_link_required',403);
  if(input.loginId!==row.login_id||!Number.isSafeInteger(input.baseRevision)||input.baseRevision!==Number(row.state_revision))
    return fail('state_conflict',409);
  const code=String(input.code||'').toUpperCase().replace(/[ -]/g,'');
  if(!/^[A-HJ-NP-Z2-9]{10}$/.test(code))return fail('invalid_form',400);
  if(!await rateAllowed(request,env))return fail('try_later',429);
  const hash=await digest(env,'code/'+code);
  const receipt=await digest(env,'attach/'+hash+'/'+row.student_id+'/'+crypto.randomUUID());
  const now=Date.now(),iso=new Date(now).toISOString();
  const db=env.DB;
  const result=await db.batch([
    db.prepare(`INSERT INTO class_join_receipts(digest,request_hash)
      SELECT i.digest,? FROM class_invites i JOIN student_accounts a ON a.id=?
      WHERE i.digest=? AND i.expires_at>? AND i.class_id NOT LIKE 'personal:%'
      AND a.class_id=? AND a.state_revision=? AND a.disabled=0
      AND EXISTS(SELECT 1 FROM student_sessions WHERE token_hash=? AND student_id=a.id AND expires_at>?)
      AND (SELECT COUNT(*) FROM student_accounts s WHERE s.class_id=i.class_id)<50
      AND (SELECT COUNT(*) FROM class_join_receipts r WHERE r.digest=i.digest)<i.capacity
      ON CONFLICT(digest,request_hash) DO NOTHING`)
      .bind(receipt,row.student_id,hash,now,row.class_id,input.baseRevision,auth.tokenHash,iso),
    db.prepare(`UPDATE student_accounts SET class_id=(SELECT class_id FROM class_invites WHERE digest=?),
      state_revision=state_revision+1,updated_at=?
      WHERE id=? AND class_id=? AND state_revision=? AND disabled=0
      AND EXISTS(SELECT 1 FROM class_join_receipts WHERE digest=? AND request_hash=?)`)
      .bind(hash,iso,row.student_id,row.class_id,input.baseRevision,hash,receipt)
  ]);
  return result[0]?.meta?.changes===1&&result[1]?.meta?.changes===1?reply({ok:true}):invalid();
}

export async function handleClassInvite(request,env){
  const path=new URL(request.url).pathname;
  if(!['/api/class-invites/manage','/api/class-invites/join','/api/class-invites/attach'].includes(path))return null;
  if(env.KIDSCADE_CLASS_INVITES!=='1')return fail('not_enabled',404);
  if(request.method!=='POST')return fail('method_not_allowed',405);
  if(request.headers.get('origin')!==new URL(request.url).origin)return fail('origin_denied',403);
  if(request.headers.get('content-type')?.split(';')[0]!=='application/json')return fail('json_required',415);
  if(!env.DB||!env.KIDSCADE_ACCOUNT_PEPPER)return fail('unavailable',503);
  let input;
  try{
    const length=Number(request.headers.get('content-length'));
    if(length>2048)return fail('too_large',413);
    const reader=request.body?.getReader();
    if(!reader)return fail('invalid_form',400);
    const buffer=new Uint8Array(2048);
    let offset=0;
    while(true){
      const {done,value}=await reader.read();
      if(done)break;
      if(offset+value.length>buffer.length){await reader.cancel();return fail('too_large',413);}
      buffer.set(value,offset);
      offset+=value.length;
    }
    input=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(buffer.subarray(0,offset)));
    if(!input || typeof input!=='object')return fail('invalid_form',400);
  }catch(_){return fail('invalid_form',400);}
  try{return await (path.endsWith('/manage')?manage(request,env,input):path.endsWith('/attach')?attach(request,env,input):join(request,env,input));}
  catch(_){return fail('unavailable',503);}
}
