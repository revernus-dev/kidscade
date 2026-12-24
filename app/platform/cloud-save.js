// Opt-in only. Callers supply the signed-in student and an explicit game payload.
// Never enumerate localStorage or replace a local save on load, error or conflict.
(() => {
  const fields=new Map([
    ['job_takoyaki_simulator',['unlockedHoles']],
    ['low_nyam_universe',['level','logSize','count']]
  ]);
  function project(gameId,data){
    const names=fields.get(gameId);
    if(!data || typeof data!=='object' || Array.isArray(data) || Object.keys(data).length!==names.length) return null;
    const output={};
    for(const name of names){
      if(!Object.hasOwn(data,name)) return null;
      const value=data[name];
      if(!Number.isFinite(value)) return null;
      output[name]=value;
    }
    return output;
  }
  function open(gameId,getAccount=()=>window.KidscadeAccount?.account){
    if(!fields.has(gameId)) throw new Error('unsupported_game');
    const owner=getAccount();
    if(owner?.role!=='student'||!owner.loginId) throw new Error('student_required');
    const login=owner.loginId;
    const current=()=>{const a=getAccount();return a?.role==='student' && a.loginId===login;};
    const path='/api/account/game-save/'+gameId;
    let busy=false, lastRead=null;
    async function request(input){
      if(!current()) return {ok:false,error:'account_changed'};
      if(busy) return {ok:false,error:'busy'};
      busy=true;
      try {
        const headers={'x-kidscade-login':login};
        const options={headers,cache:'no-store',credentials:'same-origin',redirect:'error'};
        if(input){
          if (!Number.isSafeInteger(input.baseRevision) || input.baseRevision<0)
            return {ok:false,error:'revision_required'};
          if(input.action==='save'){
            const payload=project(gameId,input.data);
            if(!payload) return {ok:false,error:'invalid_save'};
            if(lastRead?.revision===input.baseRevision && JSON.stringify(payload)===lastRead.text)
              return {ok:true,skipped:true,revision:input.baseRevision};
            input={...input,data:payload};
          }
          headers['content-type']='application/json';
          options.method='POST';
          options.body=JSON.stringify({...input,schemaVersion:1});
          if(new TextEncoder().encode(options.body).length>2048) return {ok:false,error:'too_large'};
        }
        lastRead=null;
        const response=await fetch(path,options);
        const body=await response.json();
        if(!current()) return {ok:false,error:'account_changed'};
        if(!response.ok || !body.ok) return {ok:false,error:body.error || 'save_failed'};
        if(body.schemaVersion!==1) return {ok:false,error:'schema_mismatch'};
        if(body.data) lastRead={revision:body.revision,text:JSON.stringify(project(gameId,body.data))};
        return body;
      } catch (_) {return {ok:false,error:'save_unavailable'};}
      finally {busy=false;}
    }
    return Object.freeze({
      load:()=>request(),
      save:(data,baseRevision)=>request({action:'save',baseRevision,data}),
      restore:baseRevision=>request({action:'restore',baseRevision}),
      // Import is create-only, even if another device saved since the preview.
      importLocal:data=>request({action:'save',baseRevision:0,data})
    });
  }
  window.KidscadeCloudSave=Object.freeze({open});
})();
