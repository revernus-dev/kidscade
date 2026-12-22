import {login,googleSession,sanitizeNickname,requireStudent} from './accounts.mjs';
import {createPersonalAccount,isGuestAccount,GUEST_PUBLIC,GUEST_PRIVATE} from './personal-accounts.mjs';
import {join} from './class-invites.mjs';

const enc=new TextEncoder();
const cookie='__Host-kc-google';
const reply=(data,status=200)=>Response.json(data,{status,headers:{'cache-control':'no-store'}});
const fail=(status,error='google_request_failed')=>reply({ok:false,error},status);
const bytes=s=>{
  const base=s.replace(/-/g,'+').replace(/_/g,'/');
  if(base.length%4===1)throw new Error('invalid_base64url');
  return Uint8Array.from(atob(base.padEnd(Math.ceil(base.length/4)*4,'=')),c=>c.charCodeAt(0));
};
const decode=s=>JSON.parse(new TextDecoder().decode(bytes(s)));
async function hash(value){
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(value))),
    n=>n.toString(16).padStart(2,'0')).join('');
}

export function googleEnabled(req,env){
  return !!env.KIDSCADE_ACCOUNT_PEPPER && /^\d+-[\w-]+\.apps\.googleusercontent\.com$/.test(env.GOOGLE_CLIENT_ID)
    && req.url.startsWith('https://') && new URL(req.url).origin===env.KIDSCADE_GOOGLE_ORIGIN;
}

// Only these fixed labels may leave the verification implementation.
const verificationErrors=new Set(['google_key_fetch_failed','google_key_response_invalid','google_crypto_import_failed','google_crypto_verify_failed']);
let keys=[],until=0;
async function verify(token,audience,nonce){
  if(typeof token!=='string'||!/^[-\w]+\.[-\w]+\.[-\w]+$/.test(token))return null;
  const [header,payload,sig]=token.split('.');
  let h,p,signature;
  try{h=decode(header);p=decode(payload);signature=bytes(sig);}catch{return null;}
  if(!h||!p||typeof h!=='object'||typeof p!=='object')return null;
  const {alg,kid}=h;
  const now=Math.floor(Date.now()/1000);
  if(alg!=='RS256'||typeof kid!=='string'||p.aud!==audience||
     (p.azp!==undefined && p.azp!==audience)||p.nonce!==nonce||
     !['accounts.google.com','https://accounts.google.com'].includes(p.iss)||
     !Number.isSafeInteger(p.exp)||!Number.isSafeInteger(p.iat)||p.exp<=now||
     p.iat>now+60||p.iat<now-300||p.exp<=p.iat||p.exp>now+7200||
     typeof p.sub!=='string'||!p.sub.length||p.sub.length>255)return null;
  if(now>=until){
    // Older Workers reject redirect:'error' before sending. Manual mode never
    // follows redirects, and !res.ok rejects every non-success response.
    let res;
    try{res=await fetch('https://www.googleapis.com/oauth2/v3/certs',{redirect:'manual',signal:AbortSignal.timeout(10000)});}
    catch{throw new Error('google_key_fetch_failed');}
    if(!res.ok)throw new Error('google_key_response_invalid');
    const age=Number(res.headers.get('cache-control')?.match(/max-age=(\d+)/)?.[1]||0);
    let body;
    try{body=await res.json();}catch{throw new Error('google_key_response_invalid');}
    if(!Array.isArray(body?.keys))throw new Error('google_key_response_invalid');
    keys=body.keys;
    until=now+Math.min(600,Math.max(0,age-Number(res.headers.get('age')||0)));
  }
  const jwk=keys.find(k=>k.kid===kid&&k.kty==='RSA'&&k.alg==='RS256'&&k.use==='sig');
  if(!jwk)return null;
  // Import only the RSA public parameters; avoid platform-specific optional JWK fields.
  const algorithm={name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'};
  let key;
  try{key=await crypto.subtle.importKey('jwk',{kty:'RSA',n:jwk.n,e:jwk.e,alg:'RS256',ext:true,key_ops:['verify']},algorithm,false,['verify']);}
  catch{throw new Error('google_crypto_import_failed');}
  try{
    if(!await crypto.subtle.verify({name:algorithm.name},key,signature,enc.encode(header+'.'+payload)))return null;
    return {subject:await hash('google/'+p.sub),expires:p.exp*1000};
  }catch{throw new Error('google_crypto_verify_failed');}
}

export async function handleGoogle(req,env){
  if(!googleEnabled(req,env))return fail(404,'google_not_enabled');
  if(req.method!=='POST'||req.headers.get('origin')!==env.KIDSCADE_GOOGLE_ORIGIN||
    !/^application\/json(;|$)/i.test(req.headers.get('content-type'))||
    /(?:^|;\s*)kc_teacher_session=./.test(req.headers.get('cookie')||''))return fail(403);
  let guest=null;
  if(/(?:^|;\s*)kc_session=./.test(req.headers.get('cookie')||'')){
    try{
      const auth=await requireStudent(req,env);
      if(auth.response||!isGuestAccount(auth.row))return fail(403);
      guest=auth;
    }catch{return fail(503,'google_storage_unavailable');}
  }
  // Bind the Google challenge to this guest session; swapping tabs/accounts
  // cannot attach a Google identity to another guest.
  const challenge=secret=>hash(guest?secret+':'+guest.tokenHash:secret);
  const length=req.headers.get('content-length');
  if(length && Number(length)>8192)return fail(413);
  let stage='start';
  try{
    const path=new URL(req.url).pathname;
    if(path==='/api/google/start'){
      const secret=crypto.randomUUID();
      const res=reply({client_id:env.GOOGLE_CLIENT_ID,nonce:await challenge(secret)});
      res.headers.set('set-cookie',cookie+'='+secret+'; Secure; HttpOnly; SameSite=Strict; Path=/; Max-Age=300');
      return res;
    }
    stage='request';
    const secret=req.headers.get('cookie')?.match(/(?:^|;\s*)__Host-kc-google=([a-f0-9-]{36})(?:;|$)/)?.[1];
    if(!secret)return fail(401,'google_challenge_expired');
    const nonce=await challenge(secret);
    const reader=req.body?.getReader();
    if(!reader)return fail(400,'google_invalid_request');
    const buffer=new Uint8Array(8192);
    let size=0;
    for(;;){
      const {done,value}=await reader.read();
      if(done)break;
      if(size+value.byteLength>buffer.length){
        await reader.cancel();
        return fail(413);
      }
      buffer.set(value,size);
      size+=value.byteLength;
    }
    const raw=new TextDecoder('utf-8',{fatal:true}).decode(buffer.subarray(0,size));
    const data=JSON.parse(raw);
    if(!data||typeof data!=='object'||Array.isArray(data))return fail(400,'google_invalid_request');
    const db=env.DB;
    if(path==='/api/google/verify'){
      stage='signature';
      const verified=await verify(data.credential,env.GOOGLE_CLIENT_ID,nonce);
      if(!verified)return fail(401,'google_credential_invalid');
      stage='storage';
      const {subject,expires}=verified;
      const linked=await db.prepare('SELECT 1 FROM student_google WHERE subject_hash=?').bind(subject).first();
      const now=Date.now();
      await db.prepare('DELETE FROM google_attempts WHERE expires<=?').bind(now).run();
      const result=await db.prepare('INSERT OR IGNORE INTO google_attempts VALUES (?,?,?,?)')
        .bind(nonce,linked?null:subject,Math.min(now+300000,expires),expires).run();
      if(!result.meta.changes)return fail(409);
      if(guest){
        if(linked)return fail(409,'google_already_linked');
        // Preserve the existing student ID, every record, SP and wardrobe.
        // Do not merge an unrelated existing Google/student account.
        const nowIso=new Date().toISOString();
        const id=guest.row.student_id,classId=guest.row.class_id;
        const upgraded=await db.batch([
          db.prepare(`INSERT OR IGNORE INTO student_google(subject_hash,student_id)
            SELECT ?,a.id FROM student_accounts a JOIN kidscade_classes c ON c.id=a.class_id
            WHERE a.id=? AND a.disabled=0 AND c.id=? AND c.name IN (?,?)
              AND EXISTS(SELECT 1 FROM student_sessions WHERE token_hash=? AND student_id=a.id AND expires_at>?)`)
            .bind(subject,id,classId,GUEST_PUBLIC,GUEST_PRIVATE,guest.tokenHash,nowIso),
          db.prepare(`UPDATE kidscade_classes SET name='개인 계정'
            WHERE id=? AND name IN (?,?) AND EXISTS(SELECT 1 FROM student_google WHERE subject_hash=? AND student_id=?)`)
            .bind(classId,GUEST_PUBLIC,GUEST_PRIVATE,subject,id),
          db.prepare('UPDATE google_attempts SET pending=NULL WHERE nonce=?').bind(nonce)
        ]);
        if(upgraded[0]?.meta?.changes!==1||upgraded[1]?.meta?.changes!==1)return fail(409,'google_already_linked');
        return reply({ok:true});
      }
      return linked?await googleSession(env,subject):reply({choose:true,join:env.KIDSCADE_CLASS_INVITES==='1',personal:env.KIDSCADE_GOOGLE_PERSONAL==='1'});
    }
    if(guest||!['/api/google/link','/api/google/join','/api/google/personal'].includes(path))return fail(404);
    if(path.endsWith('/personal')&&(env.KIDSCADE_GOOGLE_PERSONAL!=='1'||typeof data.nickname!=='string'||!data.nickname.trim()||sanitizeNickname(data.nickname)!==data.nickname))return fail(400,'google_invalid_nickname');
    stage='storage';
    // Another tab can replace the shared challenge cookie while this form is open.
    if(data.attempt!==nonce)return fail(401);
    // Keep the spent nonce until the signed credential expires, including on failure.
    const pending=await db.prepare('SELECT pending FROM google_attempts WHERE nonce=?').bind(nonce).first();
    if(!pending?.pending)return fail(401);
    const subject=pending.pending;
    const claim=await db.prepare('UPDATE google_attempts SET pending=NULL WHERE nonce=? AND pending=? AND deadline>?')
      .bind(nonce,subject,Date.now()).run();
    if(!claim.meta.changes)return fail(401);
    if(path.endsWith('/personal')){
      if(!await createPersonalAccount(env,subject,data.nickname))return fail(409,'google_already_linked');
      return googleSession(env,subject);
    }
    if(path.endsWith('/link')){
      const proof=new Request(req.url,{method:'POST',headers:{'content-type':'application/json'},body:raw});
      return await login(proof,env,async row=>{
        const linked=await db.prepare(`INSERT OR IGNORE INTO student_google SELECT ?,id FROM student_accounts
          WHERE id=? AND pin_hash=? AND disabled=0`).bind(subject,row.id,row.pin_hash).run();
        return linked.meta.changes?googleSession(env,subject):fail(409);
      });
    }
    if(env.KIDSCADE_CLASS_INVITES!=='1')return fail(404);
    const joined=await join(req,env,data,subject);
    return joined.ok?await googleSession(env,subject):joined;
  }catch(error){
    // Do not log credentials, raw JWTs, cookie values or SQL parameters.
    if(stage==='signature'&&verificationErrors.has(error?.message))return fail(503,error.message);
    if(stage==='request')return fail(400,'google_invalid_request');
    return fail(503,stage==='signature'?'google_key_service_unavailable':stage==='storage'?'google_storage_unavailable':'google_start_unavailable');
  }
}
