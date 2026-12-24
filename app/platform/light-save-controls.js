// Loaded only by the two small-save pilots. The lobby opts students in via
// the existing authenticated response. Guest and standalone keys stay unchanged.
(() => {
  function current(){
    try { return window.parent.KidscadeAccount?.account; } catch (_) { return null; }
  }
  const owner=current();
  if(owner?.role!=='student' || !owner.lightSaves || !window.KidscadeCloudSave) return;
  window.KidscadeLightSlot=(id,original,menu,checkpoint)=>{
    const key=original+':student:'+owner.loginId;
    const slot=window.KidscadeCloudSave.open(id,current);
    const active=()=>current()?.loginId===owner.loginId && current()?.lightSaves;
    const describe=data=>!data?'빈 기록':id==='job_takoyaki_simulator'
      ?data.unlockedHoles+'구':(data.level+1)+'단계 · '+data.count+'개';
    const read=()=>JSON.parse(localStorage.getItem(key)||'null');
    function mount(anchor,canLoad){
      if(!anchor)return;
      const button=document.createElement('button');
      button.type='button';
      button.textContent='내 저장 기록';
      button.style.cssText='display:block;margin:6px auto;padding:8px 14px;color:#183b65;background:#fff;border:2px solid #bad7f4;border-radius:14px;font:bold 14px sans-serif;cursor:pointer';
      anchor.after(button);
      button.onclick=async()=>{
        if(!active())return alert('계정이 바뀌었어요. 게임을 다시 열어 주세요.');
        button.disabled=true;
        try {
          const result=await slot.load();
          if(!result.ok || !active())return alert('저장 기록을 확인하지 못했어요. 이 기기의 기록은 그대로예요.');
          const local=read();
          const box=document.createElement('dialog');
          box.style.cssText='width:min(330px,85vw);padding:18px;border:0;border-radius:18px;background:white;color:#16345a;font:16px sans-serif;line-height:1.6';
          const title=document.createElement('strong');
          title.textContent='내 저장 기록';
          const summary=document.createElement('p');
          summary.textContent='이 기기 '+describe(local)+' / 내 계정 '+describe(result.data);
          box.append(title,summary);
          let busy=false;
          function action(label,fn){
            const b=document.createElement('button');
            b.type='button'; b.textContent=label; b.style.cssText=button.style.cssText;
            b.onclick=async()=>{
              if(busy)return;
              if(!active()){box.close();return;}
              busy=true;
              try {await fn();}
              catch(_){alert('저장 공간과 연결을 확인해 주세요.');}
              finally {busy=false;}
            };
            box.append(b);
          }
          if(local)action('이 기기의 기록을 계정에 저장',async()=>{
            if(result.data && !confirm('계정에 있는 '+describe(result.data)+' 기록을 바꿀까요?'))return;
            const reply=result.data?await slot.save(local,result.revision):await slot.importLocal(local);
            box.close();
            alert(reply.ok?(reply.skipped?'이미 같은 기록이에요.':'계정에 저장했어요.'):
              reply.error==='save_conflict'?'다른 기기에서 저장했어요. 기록을 다시 확인해 주세요.':'저장하지 못했어요. 이 기기의 기록은 그대로예요.');
          });
          if(canLoad && result.data)action('계정 기록으로 이어하기',async()=>{
            if(local && !confirm('이 기기의 기록을 계정 기록으로 바꿀까요?'))return;
            const latest=await slot.load();
            if(!latest.ok || latest.revision!==result.revision || !active() || !box.open){
              box.close();return alert('기록을 다시 확인해 주세요.');
            }
            localStorage.setItem(key,JSON.stringify(latest.data));
            location.reload();
          });
          if(canLoad && result.hasPrevious)action('직전 계정 기록 복구',async()=>{
            if(!confirm('계정 기록을 한 단계 되돌릴까요? 이 기기의 기록은 유지돼요.'))return;
            const reply=await slot.restore(result.revision);
            box.close();
            alert(reply.ok?'복구했어요. 내 저장 기록을 다시 열어 이어가세요.':'복구하지 못했어요. 다시 확인해 주세요.');
          });
          action('닫기',()=>box.close());
          box.onclose=()=>box.remove();
          document.body.append(box);
          box.showModal();
        } catch(_){alert('저장 기록을 열 수 없어요.');}
        finally {button.disabled=false;}
      };
    }
    mount(document.getElementById(menu),true);
    mount(document.getElementById(checkpoint),false);
    return key;
  };
})();
