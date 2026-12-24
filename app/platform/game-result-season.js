(() => {
  'use strict';
  // Text-only receipt from the existing record submission; never submit or grant rewards here.
  function text(data){
    if(!data?.ok||!data.seasonRecord||!Number.isFinite(data.seasonEnd)||Date.now()>=data.seasonEnd)return '';
    const record=data.seasonRecord;
    let best='';
    if(Number.isFinite(record.averageError)&&record.averageError>=0)best='평균 오차 ±'+record.averageError.toFixed(3)+'초';
    else if(Number.isSafeInteger(record.score)&&record.score>=0&&record.score<=20&&Number.isSafeInteger(record.ticks)&&record.ticks>=1)best=record.score+'/20 정답 · '+(record.ticks/10).toFixed(1)+'초';
    if(!best)return '';
    const parts=[(data.seasonImproved?'시즌 최고 기록 갱신 · ':'시즌 최고 기록 · ')+best];
    if(Number.isSafeInteger(data.seasonRank)&&data.seasonRank>0){
      const prev=data.previousSeasonRank;
      parts.push(Number.isSafeInteger(prev)&&prev>data.seasonRank
        ?'시즌 전체 순위 '+prev+'위 → '+data.seasonRank+'위'
        :'시즌 전체 순위 '+data.seasonRank+'위');
    }
    return parts.join(' / ');
  }
  window.KidscadeSeasonResult=Object.freeze({text});
})();
