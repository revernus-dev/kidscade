// Personal Google accounts have an isolated private class row so existing
// foreign keys, game saves and student sessions keep their original semantics.
// No class teacher or other account may be assigned to this namespace.
export const PERSONAL_PREFIX='personal:';
export const isPersonalClass=id=>typeof id==='string'&&id.startsWith(PERSONAL_PREFIX);
export const isPersonalLogin=id=>/^KC-P[A-F0-9]{24}$/.test(String(id||''));
export const studentOwner=(classCode,loginId)=>JSON.stringify([isPersonalLogin(loginId)?'personal':classCode,loginId]);

export async function createPersonalAccount(env,subject,nickname){
  const id=crypto.randomUUID();
  const compact=id.replace(/-/g,'').toUpperCase();
  const classId=PERSONAL_PREFIX+id;
  const loginId='KC-P'+compact.slice(0,24);
  const now=new Date().toISOString();
  // No usable PIN or QR credential is issued. A verified Google subject is
  // required. This random hash cannot be a deliberately selected PIN.
  const unusablePin=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
  const db=env.DB;
  const results=await db.batch([
    db.prepare(`INSERT INTO kidscade_classes(id,class_code,name,created_at)
      SELECT ?,?,'개인 계정',? WHERE NOT EXISTS(SELECT 1 FROM student_google WHERE subject_hash=?)`)
      .bind(classId,'P-'+compact,now,subject),
    db.prepare(`INSERT INTO student_accounts(id,login_id,class_id,nickname,pin_hash,created_at,updated_at)
      SELECT ?,?,id,?,?,?,? FROM kidscade_classes WHERE id=?`)
      .bind(id,loginId,nickname,unusablePin,now,now,classId),
    db.prepare(`INSERT INTO student_google(subject_hash,student_id)
      SELECT ?,id FROM student_accounts WHERE id=? AND class_id=?`).bind(subject,id,classId)
  ]);
  return results[2]?.meta?.changes===1;
}

// Reserved labels only on a private personal class. The class row is already
// isolated from teachers, economies and class-at-play projections.
export const GUEST_PUBLIC='익명 계정';
export const GUEST_PRIVATE='익명 계정 (순위 비공개)';
export const isGuestAccount=row=>isPersonalClass(row?.class_id)&&
  [GUEST_PUBLIC,GUEST_PRIVATE].includes(row?.class_name);

export async function createGuestAccount(env,tokenHash,expiresAt,publicRanking=true){
  const id=crypto.randomUUID();
  const compact=id.replace(/-/g,'').toUpperCase();
  const classId=PERSONAL_PREFIX+id;
  const loginId='KC-P'+compact.slice(0,24);
  const now=new Date().toISOString();
  const animals=['펭귄','수달','다람쥐','토끼','고양이','여우','판다','참새'];
  const nickname=animals[parseInt(compact.slice(0,2),16)%animals.length]+'-'+compact.slice(2,8);
  const pinHash=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
  const className=publicRanking?GUEST_PUBLIC:GUEST_PRIVATE;
  await env.DB.batch([
    env.DB.prepare('INSERT INTO kidscade_classes(id,class_code,name,created_at) VALUES(?,?,?,?)')
      .bind(classId,'P-'+compact,className,now),
    env.DB.prepare(`INSERT INTO student_accounts(id,login_id,class_id,nickname,pin_hash,created_at,updated_at,last_login_at)
      VALUES(?,?,?,?,?,?,?,?)`).bind(id,loginId,classId,nickname,pinHash,now,now,now),
    env.DB.prepare('INSERT INTO student_sessions(token_hash,student_id,created_at,expires_at) VALUES(?,?,?,?)')
      .bind(tokenHash,id,now,expiresAt)
  ]);
  return {student_id:id,login_id:loginId,class_id:classId,class_code:'P-'+compact,
    class_name:className,nickname,state_json:'{}',state_revision:0,last_login_at:now};
}

// Existing bounded class-join bucket table: no raw IP/address is persisted.
// Namespace the digest so this endpoint does not share an individual bucket key.
export async function allowGuestCreation(request,env){
  const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(env.KIDSCADE_ACCOUNT_PEPPER),
    {name:'HMAC',hash:'SHA-256'},false,['sign']);
  const digest=await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(
    'guest-create-v1/'+(request.headers.get('cf-connecting-ip')||'local')));
  const bucket=new DataView(digest).getUint16(0)%4096;
  const minute=Math.floor(Date.now()/60000);
  const result=await env.DB.prepare(`INSERT INTO class_join_rates VALUES(?,?,1)
    ON CONFLICT(bucket) DO UPDATE SET minute=excluded.minute,
      attempts=CASE WHEN minute=excluded.minute THEN attempts+1 ELSE 1 END
    WHERE minute<>excluded.minute OR attempts<100`).bind(bucket,minute).run();
  return !!result.meta?.changes;
}
