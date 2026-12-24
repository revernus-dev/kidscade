let loading;
function loadGoogle(){
  if(window.google?.accounts?.id)return Promise.resolve();
  if(!loading)loading=new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src='https://accounts.google.com/gsi/client';
    const fail=()=>{clearTimeout(timer);loading=null;script.remove();reject(new Error('google_library'));};
    const timer=setTimeout(fail,15000);
    script.onload=()=>{clearTimeout(timer);if(window.google?.accounts?.id)resolve();else fail();};
    script.onerror=fail;
    document.head.append(script);
  });
  return loading;
}

async function post(action,data={}){
  const res=await fetch('/api/google/'+action,{method:'POST',headers:{'content-type':'application/json'},
    body:JSON.stringify(data),credentials:'same-origin',cache:'no-store'});
  let body;
  try{body=await res.json();}catch{throw new Error(action+'_'+res.status);}
  if(!res.ok)throw new Error(action+'_'+res.status+'_'+(typeof body.error==='string'?body.error:'failed'));
  return body;
}

export async function beginGoogle({upgrade=false}={}){
  if(document.querySelector('[data-google-dialog]'))return;
  const dialog=document.createElement('dialog');
  dialog.dataset.googleDialog='1';
  dialog.style.cssText='width:min(330px,84vw);padding:20px;border:0;border-radius:20px;color:#19345c';
  dialog.innerHTML=`<strong>${upgrade?'Google 연결 · 기록 보존':'Google 계정으로 시작하기'}</strong>
    <p role="status">Google을 불러오고 있어요…</p><div></div>
    <form hidden autocomplete="off">
      <label>학생 ID <input name="loginId" required maxlength="40"></label>
      <label>학급 코드 <input name="code" required maxlength="14"></label>
      <label>별명 (실명은 쓰지 마세요) <input name="nickname" required maxlength="12" autocomplete="off"></label>
      <label>PIN 숫자 6자리 <input name="pin" type="password" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" required></label>
      <button>확인</button>
    </form><button type="button">닫기</button>`;
  const status=dialog.querySelector('p'),box=dialog.querySelector('div'),form=dialog.querySelector('form');
  const close=dialog.lastElementChild;
  const style='display:block;width:100%;box-sizing:border-box;padding:12px;margin:8px 0;border:1px solid #c7d5e8;border-radius:12px;font-size:16px';
  dialog.querySelectorAll('input,button').forEach(el=>el.style.cssText=style);
  const primary=style+';background:#2758ac;color:white;font-weight:bold';
  form.querySelector('button').style.cssText=primary;
  close.onclick=()=>dialog.close();
  dialog.onclose=()=>{form.reset();dialog.remove();};
  dialog.oncancel=e=>{if(close.disabled)e.preventDefault();};
  document.body.append(dialog);
  dialog.showModal();
  function fail(code='unknown'){
    form.reset();form.hidden=true;box.replaceChildren();close.disabled=false;
    const reason=String(code?.message||code);
    const messages={
      verify_409_google_already_linked:'이미 다른 키즈케이드 계정에 연결된 Google 계정이에요. 계정이 섞이지 않도록 합치지 않았어요. 다른 Google 계정을 연결하거나 로그아웃 후 기존 계정으로 로그인해 주세요.',
      google_library:'Google 로그인 화면을 불러오지 못했어요. 일반 Chrome에서 다시 시도해 주세요.',
      verify_503_google_key_fetch_failed:'Google 공개키 서버에 연결하지 못했어요. (G-KEY-FETCH)',
      verify_503_google_key_response_invalid:'Google 공개키 서버의 응답을 확인하지 못했어요. (G-KEY-RESPONSE)',
      verify_503_google_crypto_import_failed:'Google 인증 공개키를 처리하지 못했어요. (G-KEY-IMPORT)',
      verify_503_google_crypto_verify_failed:'Google 인증 서명을 처리하지 못했어요. (G-KEY-CRYPTO)',
      verify_503_google_key_service_unavailable:'Google 인증 정보 검증 서비스에 연결하지 못했어요. 잠시 후 다시 시도해 주세요. (G-KEY)',
      verify_503_google_storage_unavailable:'계정 저장소에 연결하지 못했어요. 잠시 후 다시 시도해 주세요. (G-DB)',
      verify_400_google_invalid_request:'인증 요청을 읽지 못했어요. 닫고 다시 시도해 주세요. (G-REQUEST)',
      verify_401_google_credential_invalid:'Google 인증 정보를 확인하지 못했어요. 닫고 다시 시도해 주세요. (G-VERIFY)',
      verify_401_google_challenge_expired:'인증 시간이 지났어요. 닫고 다시 시도해 주세요. (G-EXPIRED)'
    };
    const safe=/^(start|verify|personal|link|join)_\d{3}(?:_[a-z_]+)?$/.test(reason)?reason.split('_').slice(0,2).join('-').toUpperCase():'G-UNKNOWN';
    status.textContent=messages[reason]||'로그인을 마치지 못했어요. 닫고 다시 시도하거나 ID와 PIN으로 로그인해 주세요. ('+safe+')';
  }
  let attempt;
  function choice(action,text){
    const btn=document.createElement('button');
    btn.textContent=text;btn.style.cssText=primary;box.append(btn);
    btn.onclick=()=>{
      box.replaceChildren();
      status.textContent=action==='link'?'내 학생 계정의 ID와 PIN을 입력해 주세요.':action==='personal'?'별명을 정하면 학급 없이도 기록을 저장할 수 있어요. 나중에 학급을 연결할 수 있어요.':'선생님께 받은 코드와 새 PIN을 입력해 주세요.';
      form.hidden=false;
      for(const input of form.querySelectorAll('input')){
        const fields=action==='personal'?['nickname']:action==='link'?['loginId','pin']:['code','nickname','pin'];
        input.disabled=!fields.includes(input.name);
        input.parentElement.hidden=input.disabled;
      }
      form.onsubmit=async e=>{
        e.preventDefault();
        if(close.disabled)return;
        close.disabled=true;
        try{
          const data=Object.fromEntries(new FormData(form));
          data.attempt=attempt;
          data.requestId=crypto.randomUUID();
          if((await post(action,data)).ok)location.reload();
          else fail();
        }catch(error){fail(error);}
      };
    };
  }
  async function callback({credential}){
    if(!dialog.open||close.disabled)return;
    close.disabled=true;box.replaceChildren();status.textContent='계정을 확인하고 있어요…';
    try{
      const result=await post('verify',{credential});
      if(result.ok)return location.reload();
      if(!result.choose)return fail();
      close.disabled=false;
      status.textContent='이미 학생 ID가 있나요? 연결하면 기록과 옷이 그대로 남아요.';
      choice('link','내 학생 ID 연결하기');
      if(result.personal)choice('personal','개인 계정 만들기 · 학급 없이 시작');
      if(result.join)choice('join','학급 코드로 가입');
    }catch(error){fail(error);}
  }
  try{
    const [config]=await Promise.all([post('start'),loadGoogle()]);
    if(!dialog.open)return;
    status.textContent=upgrade?'지금 익명 계정의 기록을 보존할 Google 계정을 선택해 주세요. 기존 키즈케이드 계정과는 합쳐지지 않아요.':'내 Google 계정을 선택해 주세요. 공용 기기에서는 이용 후 로그아웃해 주세요.';
    attempt=config.nonce;
    const id=window.google.accounts.id;
    id.initialize({...config,callback,auto_select:false,ux_mode:'popup',use_fedcm_for_button:true});
    id.renderButton(box,{theme:'outline',size:'large',locale:'ko'});
  }catch(error){fail(error);}
}
