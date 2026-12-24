import {requireStudent} from './accounts.mjs';

const prefix='/api/account/game-save/';
const response=(data,status=200)=>Response.json(data,{status,headers:{
  'cache-control':'private, no-store','x-content-type-options':'nosniff'
}});
const fail=(error,status)=>response({ok:false,error},status);
const integer=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;

// Explicit per-game schemas. No generic JSON blobs or executable content.
const policies=new Map([
  ['job_takoyaki_simulator',data=>{
    if(Object.keys(data).length!==1 || !integer(data.unlockedHoles,1,12)) return null;
    return {unlockedHoles:data.unlockedHoles};
  }],
  ['low_nyam_universe',data=>{
    const {level,logSize,count}=data;
    if(Object.keys(data).length!==3 || !integer(level,0,7) || !integer(count,0,1e9) ||
       !Number.isFinite(logSize) || logSize< -8 || logSize>12) return null;
    return {level,logSize,count};
  }]
]);

async function readSmallJson(request) {
  if(Number(request.headers.get('content-length'))>2048) throw new RangeError();
  const reader=request.body?.getReader();
  if(!reader) throw new SyntaxError();
  const buf=new Uint8Array(2048);
  let offset=0;
  for(;;){
    const {value,done}=await reader.read();
    if(done) break;
    if(offset+value.length>buf.length){ await reader.cancel(); throw new RangeError(); }
    buf.set(value,offset);
    offset+=value.length;
  }
  return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(buf.subarray(0,offset)));
}

function snapshot(row) {
  return {revision:row?.revision??0,schemaVersion:row?.schema_version??1,
    data:row?JSON.parse(row.payload):null,hasPrevious:!!row?.previous_payload,updatedAt:row?.updated_at??null};
}

export async function handleGameSave(request,env) {
  const url=new URL(request.url);
  if(!url.pathname.startsWith(prefix)) return null;
  const game=url.pathname.slice(prefix.length);
  const validate=policies.get(game);
  if(env.KIDSCADE_LIGHT_SAVES!=='1' || !validate) return fail('not_enabled',404);
  if(!['GET','POST'].includes(request.method)) return fail('method_not_allowed',405);
  const origin=request.headers.get('origin');
  const site=request.headers.get('sec-fetch-site');
  if((site && site!=='same-origin') || (origin && origin!==url.origin) ||
     (request.method==='POST' && origin!==url.origin)) return fail('origin_denied',403);
  if(request.method==='POST' && request.headers.get('content-type')?.split(';')[0].trim()!=='application/json')
    return fail('json_required',415);
  try {
    const auth=await requireStudent(request,env);
    if(auth.response) return auth.response;
    const {student_id:id,login_id:login}=auth.row;
    if(request.headers.get('x-kidscade-login')!==login) return fail('account_changed',409);
    let input, payload;
    if(request.method==='POST'){
      try {input=await readSmallJson(request);}
      catch(e){return e instanceof RangeError?fail('too_large',413):fail('invalid_json',400);}
      if(!integer(input?.baseRevision,0,Number.MAX_SAFE_INTEGER-1)) return fail('revision_required',400);
      if(input.schemaVersion!==1) return fail('schema_mismatch',422);
      if(input.action==='save'){
        const clean=input.data && typeof input.data==='object' && !Array.isArray(input.data) && validate(input.data);
        if(!clean) return fail('invalid_save',422);
        payload=JSON.stringify(clean);
      } else if(input.action!=='restore') return fail('invalid_action',400);
    }
    const row=await env.DB.prepare('SELECT * FROM student_game_saves WHERE student_id=? AND game_id=?').bind(id,game).first();
    if(row && row.schema_version!==1) return fail('schema_mismatch',422);
    if(!input) return response({ok:true,...snapshot(row)});
    if(input.baseRevision!==(row?.revision??0)) return fail('save_conflict',409);
    if(input.action==='restore'){
      if(!row?.previous_payload) return fail('no_previous',404);
      if(row.previous_schema!==1) return fail('schema_mismatch',422);
      payload=row.previous_payload;
    }
    if(payload===row?.payload) return response({ok:true,unchanged:true,...snapshot(row)});
    const now=new Date().toISOString();
    // Compare again in SQL, including first write. Never evict a newer checkpoint.
    const result=row
      ? await env.DB.prepare(`UPDATE student_game_saves SET previous_schema=schema_version,
          previous_payload=payload,payload=?,revision=revision+1,updated_at=?
          WHERE student_id=? AND game_id=? AND revision=?`).bind(payload,now,id,game,input.baseRevision).run()
      : await env.DB.prepare(`INSERT INTO student_game_saves
          (student_id,game_id,revision,schema_version,payload,updated_at)
          VALUES (?,?,1,1,?,?) ON CONFLICT(student_id,game_id) DO NOTHING`).bind(id,game,payload,now).run();
    if(result.meta?.changes!==1) return fail('save_conflict',409);
    return response({ok:true,revision:input.baseRevision+1,schemaVersion:1,data:JSON.parse(payload),
      updatedAt:now,hasPrevious:!!row});
  } catch (_) {return fail('save_unavailable',503);}
}
