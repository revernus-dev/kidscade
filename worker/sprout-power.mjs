import { GUEST_PRIVATE,GUEST_PUBLIC } from './personal-accounts.mjs';
import { requireStudent } from './accounts.mjs';
import { authorizeTeacherAccess } from './teacher-auth.mjs';

const JSON_HEADERS = Object.freeze({
  'content-type':'application/json; charset=utf-8',
  'cache-control':'no-store',
  'x-content-type-options':'nosniff',
  'referrer-policy':'same-origin'
});
const MAX_POWER_DELTA = 500;

function json(data,status=200,headers={}) {
  return new Response(JSON.stringify(data),{status,headers:{...JSON_HEADERS,...headers}});
}
async function parseJson(request) {
  const type=request.headers.get('content-type')||'';
  if(!type.toLowerCase().includes('application/json')) throw new Error('json-required');
  return request.json();
}
export function kstWeekKey(date=new Date()) {
  const shifted=new Date(date.getTime()+9*60*60*1000);
  const weekday=shifted.getUTCDay();
  shifted.setUTCDate(shifted.getUTCDate()-((weekday+6)%7));
  const y=shifted.getUTCFullYear();
  const m=String(shifted.getUTCMonth()+1).padStart(2,'0');
  const d=String(shifted.getUTCDate()).padStart(2,'0');
  return `${y}-${m}-${d}`;
}
async function recordEarned(request,env) {
  const auth=await requireStudent(request,env);
  if(auth.response)return auth.response;
  const owner=request.headers.get('x-kidscade-login');
  if(owner!==null&&owner!==auth.row.login_id)return json({ok:false,error:'account_changed'},409);
  let body;
  try{body=await parseJson(request)}catch(_){return json({ok:false,error:'invalid_json'},400)}
  const delta=Math.floor(Number(body?.delta||0));
  if(!Number.isFinite(delta)||delta<1||delta>MAX_POWER_DELTA)return json({ok:false,error:'invalid_sprout_power_delta'},400);
  const weekKey=kstWeekKey(),now=new Date().toISOString();
  await env.DB.prepare(`
    INSERT INTO student_sprout_weekly (student_id,week_key,earned_power,updated_at)
    VALUES (?,?,?,?)
    ON CONFLICT(student_id,week_key) DO UPDATE SET
      earned_power=student_sprout_weekly.earned_power+excluded.earned_power,
      updated_at=excluded.updated_at
  `).bind(auth.row.student_id,weekKey,delta,now).run();
  const saved=await env.DB.prepare(
    'SELECT earned_power FROM student_sprout_weekly WHERE student_id=? AND week_key=?'
  ).bind(auth.row.student_id,weekKey).first();
  return json({ok:true,weekKey,weeklyEarned:Math.max(0,Number(saved?.earned_power||0))});
}
async function requireRankingViewer(request,env) {
  const student=await requireStudent(request,env);
  if(!student.response)return {
    classId:student.row.class_id,
    className:student.row.class_name||'',
    selfId:String(student.row.student_id||'')
  };
  const teacher=await authorizeTeacherAccess(request,env);
  if(!teacher.response&&!teacher.global)return {
    classId:teacher.classId,
    className:teacher.className||'',
    selfId:''
  };
  return {response:student.response};
}
async function getRanking(request,env) {
  const auth=await requireRankingViewer(request,env);
  if(auth.response)return auth.response;
  const weekKey=kstWeekKey();
  // Keep account identifiers inside SQLite, including for tie-breaking.
  const result=await env.DB.prepare(`
    WITH scores AS (
      SELECT a.id, MAX(0,CAST(COALESCE(json_extract(a.state_json,'$.sproutPower'),0) AS INTEGER)) AS total_power,
        COALESCE(w.earned_power,0) AS weekly_power
      FROM student_accounts a
      LEFT JOIN student_sprout_weekly w ON w.student_id=a.id AND w.week_key=?
      WHERE a.disabled=0 AND NOT EXISTS(
        SELECT 1 FROM kidscade_classes c
        WHERE c.id=a.class_id AND c.id LIKE 'personal:%' AND (
          c.name=? OR (c.name=? AND COALESCE(CAST(json_extract(a.state_json,'$.sproutPower') AS INTEGER),0)<=0
            AND COALESCE(w.earned_power,0)<=0)
        )
      )
    ), ranked AS (
      SELECT id=? AS self, total_power, weekly_power,
        ROW_NUMBER() OVER (ORDER BY total_power DESC,id) AS total_rank,
        ROW_NUMBER() OVER (ORDER BY weekly_power DESC,id) AS weekly_rank,
        COUNT(*) OVER () AS members
      FROM scores
    )
    SELECT * FROM ranked WHERE total_rank<=10 OR weekly_rank<=10 OR self=1
  `).bind(weekKey,GUEST_PRIVATE,GUEST_PUBLIC,auth.selfId).all();
  const rows=result?.results||[];
  function bucket(key) {
    const entries=rows.map(row=>({
      rank:row[key+'_rank'], value:row[key+'_power'], self:!!row.self,
      nickname:row.self?'내 기록':'익명 새싹'
    }));
    return {
      top:entries.filter(row=>row.rank<=10).sort((a,b)=>a.rank-b.rank),
      self:entries.find(row=>row.self)||null
    };
  }
  return json({ok:true,scope:'global',weekKey,memberCount:rows[0]?.members||0,
    total:bucket('total'),weekly:bucket('weekly')});
}
function methodNotAllowed(allow){return json({ok:false,error:'method_not_allowed'},405,{allow})}

export async function handleSproutPowerRequest(request,env) {
  const path=new URL(request.url).pathname;
  if(path!=='/api/account/sprout-power-earned'&&path!=='/api/account/sprout-power-ranking')return null;
  try{
    if(path==='/api/account/sprout-power-earned')return request.method==='POST'?await recordEarned(request,env):methodNotAllowed('POST');
    return request.method==='GET'?await getRanking(request,env):methodNotAllowed('GET');
  }catch(error){
    const message=String(error?.message||'');
    if(/no such table: student_sprout_weekly|SQLITE_ERROR.*student_sprout_weekly/i.test(message)){
      return json({ok:false,error:'sprout_power_schema_not_ready'},503);
    }
    if(/no such table|SQLITE_ERROR/i.test(message))return json({ok:false,error:'account_schema_not_ready'},503);
    console.error('[Kidscade sprout power API]',error);
    return json({ok:false,error:'sprout_power_server_error'},500);
  }
}
