const {test}=require('node:test');
const fs=require('node:fs');
const vm=require('node:vm');
test('swipe spelling filters, scoring and review lifecycle',()=>{
 const html=fs.readFileSync('마춤뻡 뀌주.html','utf8');
 const bank=fs.readFileSync('data/spelling-quiz-expanded.js','utf8');
 const nodes=new Map(),data=new Map(),events=[];
 const document={
  getElementById(id){
   if(!nodes.has(id))nodes.set(id,{style:{},classList:{add(){},remove(){},toggle(){},contains(){return false}},addEventListener(){}});
   return nodes.get(id);
  }
 };
 const localStorage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,String(v))};
 vm.runInNewContext(bank+'\n'+html.split('<script>').at(-1).split('</script>')[0]+'\n'+`soundOn=false;
function check(ok,name){if(!ok)throw Error(name)}
check(QUESTION_BANK.length===811,'count');
check(new Set(QUESTION_BANK.map(keyFor)).size===811,'keys');
for(const q of QUESTION_BANK){
 check(q.c&&q.w&&q.c!==q.w&&q.explain,'data');
 if(q.prompt){
  check(!q.prompt.includes(q.c)&&!q.prompt.includes(q.w),'prompt leak');
  const tail=q.prompt.split('~')[1],final=(q.c.at(-1).charCodeAt(0)-44032)%28;
  check(q.prompt.split('~').length===2&&!(final?/^[가를는]/:/^[이을은]/).test(tail),q.prompt);
 }
}
for(selectedDifficulty of ['기초','기본','도전','전체']){
 for(selectedCategory of ['전체',...new Set(QUESTION_BANK.map(q=>q.category))]){
  updateBankCount();
  const bank=filteredBank();
  check($('btn-start').disabled===!bank.length,'filter');
  if(!bank.length)continue;
  startGame();
  const n=queue.length;
  check(n===Math.min(20,new Set(bank.map(q=>q.variant?q.c:keyFor(q))).size),'size');
  for(let i=1;i<=n;i++){
   answer(current.answer);
   check($('round-label').textContent===i+' / '+n,'label');
   if(i===n)check($('progress-bar').style.width==='100%','progress');
   next();
  }
  check($('result-accuracy').textContent==='100%','accuracy');
  check($('result-first').textContent===n+' / '+n,'first try result');
  check($('result-heading').textContent==='전부 맞혔어요!','result heading');
 }
}
selectedDifficulty=selectedCategory='전체';
startGame();for(let i=0;i<20;i++){answer(current.answer);next()}
check(score===925&&rankFor(score)==='세종대왕','score');
check(events.at(-1).mode==='standard'&&events.at(-1).correct===20&&events.at(-1).total===20,'standard reward payload');
const q=QUESTION_BANK.find(q=>q.variant===1);
saveMistakes({[keyFor(q)]:{wrong:1,correct:0}});
startGame(true);check(queue.length===1,'single');
answer(current.answer==='left'?'right':'left');next();
check(current.isRetry,'retry');answer(current.answer);next();
check(score===0&&recovered===1,'retry score');
check(events.at(-1).mode==='review'&&events.at(-1).correct===0&&events.at(-1).total===1,'review cannot inflate first answers');
check($('result-first').textContent==='0 / 1'&&$('result-record').hidden,'review result must not claim record');
startGame(true);answer(current.answer);next();
check(!filteredBank(true).length,'graduation');
recordMistake(q,false);check(filteredBank(true).length===1,'reopen');
check(localStorage.getItem(STORE.rank)==='세종대왕','rank');`,{document,setTimeout(){},window:{addEventListener(){},KidscadeGame:{result:detail=>events.push(detail)}},events,localStorage});
});