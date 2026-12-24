(function(){
'use strict';

var D=window.SeedFCData,S=window.SeedFCSim,H=window.SeedFutsalHistory;
if(!D||!S){document.body.innerHTML='<p style="padding:30px">게임 데이터를 불러오지 못했어요.</p>';return;}

var SAVE_KEY='kidscade_game_v2:high_seed_fc_manager:save';
var state=null,currentView='home',squadFilter='all',historyFilter=null;
var modal=document.getElementById('modal'),modalBody=document.getElementById('modalBody');
var toastEl=document.getElementById('toast'),toastTimer=0;
var match=null,matchSpeed=1,raf=0,lastFrame=0,resultShown=false,directCoachSeen=false,matchTutorial=null;
var broadcastRenderer=window.SeedFCBroadcast&&typeof window.SeedFCBroadcast.create==='function'?window.SeedFCBroadcast.create():null;
var replayCurrent=null,replayFrame=0,replayCursor=0,replayPlaying=false,replayPlaySpeed=1,replayRaf=0,replayLast=0,replayMode='replay',replayFocus='all',replayReturnView='analysis';
var soccerBallImg=new Image();
soccerBallImg.src='../../assets/game/2d/sports/equipment/ball_soccer1.png';
var matchAudioDefs={
  whoosh:['../../assets/audio/sfx/combat/projectile-whoosh-01.mp3',.10],
  pass:['../../assets/audio/sfx/combat/impact-heavy-01.mp3',.045],
  tackle:['../../assets/audio/sfx/combat/impact-heavy-01.mp3',.13],
  save:['../../assets/audio/sfx/combat/impact-heavy-01.mp3',.09],
  confirm:['../../assets/audio/ui/kenney_interface/confirmation_001.ogg',.14]
};
var matchAudio={},stadiumAudio={ctx:null,crowdSource:null,crowdGain:null},lastVoiceCall=0;
Object.keys(matchAudioDefs).forEach(function(k){
  var def=matchAudioDefs[k],a=new Audio(def[0]);a.preload='auto';a.volume=def[1];matchAudio[k]=a;
});
function matchSfx(k,rate){
  var a=matchAudio[k];if(!a)return;
  try{a.pause();a.currentTime=0;a.playbackRate=rate||1;a.play().catch(function(){});}catch(e){}
}
function stadiumContext(){
  if(stadiumAudio.ctx)return stadiumAudio.ctx;
  try{var AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;stadiumAudio.ctx=new AC();return stadiumAudio.ctx;}catch(e){return null;}
}
function startStadiumAmbience(){
  var ctx=stadiumContext();if(!ctx||stadiumAudio.crowdSource)return;
  try{
    if(ctx.state==='suspended')ctx.resume().catch(function(){});
    var seconds=2.2,buffer=ctx.createBuffer(1,Math.floor(ctx.sampleRate*seconds),ctx.sampleRate),data=buffer.getChannelData(0);
    for(var i=0;i<data.length;i++){var slow=Math.sin(i/1770)*.10+Math.sin(i/3113)*.08;data[i]=(Math.random()*2-1)*(.34+slow);}
    var source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
    source.buffer=buffer;source.loop=true;filter.type='bandpass';filter.frequency.value=760;filter.Q.value=.42;gain.gain.value=.022;
    source.connect(filter);filter.connect(gain);gain.connect(ctx.destination);source.start();
    stadiumAudio.crowdSource=source;stadiumAudio.crowdGain=gain;
  }catch(e){}
}
function stopStadiumAmbience(){
  try{if(stadiumAudio.crowdSource)stadiumAudio.crowdSource.stop();}catch(e){}
  stadiumAudio.crowdSource=null;stadiumAudio.crowdGain=null;
}
function crowdSwell(level){
  var ctx=stadiumContext(),g=stadiumAudio.crowdGain;if(!ctx||!g)return;
  try{var now=ctx.currentTime,peak=level||.075;g.gain.cancelScheduledValues(now);g.gain.setValueAtTime(Math.max(.022,g.gain.value||.022),now);g.gain.linearRampToValueAtTime(peak,now+.08);g.gain.exponentialRampToValueAtTime(.022,now+1.5);}catch(e){}
}
function whistleSfx(longWhistle){
  var ctx=stadiumContext();if(!ctx)return;
  try{
    if(ctx.state==='suspended')ctx.resume().catch(function(){});
    var now=ctx.currentTime,d=longWhistle?.52:.30,osc=ctx.createOscillator(),gain=ctx.createGain();
    osc.type='square';osc.frequency.setValueAtTime(2050,now);osc.frequency.linearRampToValueAtTime(2470,now+d*.36);osc.frequency.linearRampToValueAtTime(2180,now+d);
    gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(.032,now+.018);gain.gain.setValueAtTime(.032,now+d-.045);gain.gain.exponentialRampToValueAtTime(.0001,now+d);
    osc.connect(gain);gain.connect(ctx.destination);osc.start(now);osc.stop(now+d+.02);
  }catch(e){}
}
function passThump(){
  var ctx=stadiumContext();if(!ctx)return;
  try{
    var now=ctx.currentTime,osc=ctx.createOscillator(),gain=ctx.createGain();osc.type='sine';osc.frequency.setValueAtTime(145,now);osc.frequency.exponentialRampToValueAtTime(68,now+.085);gain.gain.setValueAtTime(.045,now);gain.gain.exponentialRampToValueAtTime(.0001,now+.09);osc.connect(gain);gain.connect(ctx.destination);osc.start(now);osc.stop(now+.10);
  }catch(e){}
}
function teammateVoice(text){
  var now=Date.now();if(now-lastVoiceCall<2200)return;lastVoiceCall=now;
  try{
    if(!window.speechSynthesis||!window.SpeechSynthesisUtterance)return;
    var u=new SpeechSynthesisUtterance(text||'여기!');u.lang='ko-KR';u.rate=1.3;u.pitch=1.08;u.volume=.32;window.speechSynthesis.speak(u);
  }catch(e){}
}

function $(id){return document.getElementById(id);}
function clamp(n,a,b){return Math.max(a,Math.min(b,n));}
function clone(v){return JSON.parse(JSON.stringify(v));}
function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function clubById(id){return D.clubs.find(function(c){return c.id===id;});}
function fmt(n){return Number(n||0).toLocaleString('ko-KR');}
function overall(p){return p.overall||Math.round((p.stats.shot+p.stats.pass+p.stats.defense+p.stats.speed+p.stats.stamina)/5);}
function toast(msg){toastEl.textContent=msg;toastEl.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(function(){toastEl.classList.remove('show');},1700);}
function sound(name){try{window.KidscadeGame&&KidscadeGame.sound(name);}catch(e){}}
function sdkStart(extra){try{window.KidscadeGame&&KidscadeGame.start(extra||{});}catch(e){}}
function sdkScore(n){try{window.KidscadeGame&&KidscadeGame.score(n);}catch(e){}}
function save(){
  if(!state)return;
  try{
    if(window.KidscadeStorage&&KidscadeStorage.setJSON)KidscadeStorage.setJSON(SAVE_KEY,state);
    else localStorage.setItem(SAVE_KEY,JSON.stringify(state));
  }catch(e){}
}
function load(){
  try{
    var v=null;
    if(window.KidscadeStorage&&KidscadeStorage.getJSON)v=KidscadeStorage.getJSON(SAVE_KEY,null);
    else{var raw=localStorage.getItem(SAVE_KEY);v=raw?JSON.parse(raw):null;}
    if(v&&(v.version===2||v.version===3||v.version===4)&&clubById(v.clubId))return v;
  }catch(e){}
  return null;
}
function tableBlank(ids){
  var t={},list=ids||D.clubs.map(function(c){return c.id;});
  list.forEach(function(id){t[id]={clubId:id,p:0,w:0,d:0,l:0,gf:0,ga:0,pts:0};});
  return t;
}
function schedule(ids,repeats){
  var list=(ids||D.clubs.map(function(c){return c.id;})).slice(),rounds=[];
  if(list.length<2)return rounds;
  var fixed=list[0],rotate=list.slice(1),base=[];
  for(var r=0;r<list.length-1;r++){
    var arr=[fixed].concat(rotate),fs=[];
    for(var i=0;i<arr.length/2;i++){
      var a=arr[i],b=arr[arr.length-1-i],flip=(r+i)%2===1;
      fs.push({home:flip?b:a,away:flip?a:b,played:false,score:null});
    }
    base.push(fs);rotate.unshift(rotate.pop());
  }
  var homeAway=base.concat(base.map(function(fs){return fs.map(function(f){return {home:f.away,away:f.home,played:false,score:null};});}));
  for(var n=0;n<(repeats||1);n++)rounds=rounds.concat(clone(homeAway));
  return rounds;
}
function autoLineup(roster,formation){
  var used={},out=[],slots=D.formations[formation]||D.formations['1-2-1'];
  var healthy=roster.filter(function(p){return !(p.injury&&p.injury.games>0);}),pool=healthy.length>=5?healthy:roster;
  slots.forEach(function(slot){
    var best=pool.filter(function(p){return !used[p.id];}).sort(function(a,b){
      function score(p){return S.playerScore(p,slot)+(p.fitness||100)*.04+(p.morale==null?70:p.morale)*.025+(p.sharpness==null?70:p.sharpness)*.02;}
      return score(b)-score(a);
    })[0];
    if(best){used[best.id]=1;out.push(best.id);}
  });
  return out.slice(0,5);
}
function newState(clubId){
  var c=clubById(clubId),roster=clone(c.players);
  return {version:4,clubId:clubId,season:1,round:0,budget:c.budget,formation:'1-2-1',tactics:Object.assign({line:'standard',tempo:'normal',width:'normal'},clone(c.tactics)),roster:roster,lineup:autoLineup(roster,'1-2-1'),schedule:schedule(),table:tableBlank(),matchHistory:[],trainingAvailable:false,worldSigned:[],rivalSignings:{},managerNews:[],managerNotes:[],lastResult:null,replays:[],career:{},scouting:{},historyProgress:{discovered:{},connected:{},attempts:0,correct:0},matchTutorialDone:false,positionModelVersion:1,clubBalanceVersion:1,pyramid:null,otherLeague:null};
}
function normalize(){
  var migratingV4=(state.version||0)<4;
  state.roster=state.roster||[];state.formation=state.formation||'1-2-1';
  if(!D.formations[state.formation])state.formation='1-2-1';
  state.scouting=state.scouting||{};
  state.historyProgress=state.historyProgress||{discovered:{},connected:{},attempts:0,correct:0};
  state.historyProgress.discovered=state.historyProgress.discovered||{};state.historyProgress.connected=state.historyProgress.connected||{};
  state.historyProgress.attempts=Number(state.historyProgress.attempts||0);state.historyProgress.correct=Number(state.historyProgress.correct||0);
  state.lineup=(state.lineup||[]).filter(function(id){return state.roster.some(function(p){return p.id===id;});});
  state.tactics=Object.assign({attack:'short',press:'shape',mindset:'balanced',line:'standard',tempo:'normal',width:'normal'},state.tactics||clone(clubById(state.clubId).tactics));
  state.schedule=state.schedule||schedule();state.table=state.table||tableBlank();state.matchHistory=state.matchHistory||[];state.worldSigned=state.worldSigned||[];state.rivalSignings=state.rivalSignings||{};state.managerNews=Array.isArray(state.managerNews)?state.managerNews:[];
  state.managerNotes=state.managerNotes||[];state.trainingAvailable=!!state.trainingAvailable;state.replays=Array.isArray(state.replays)?state.replays:[];state.career=state.career||{};
  if(state.matchTutorialDone===undefined)state.matchTutorialDone=state.matchHistory.length>0;
  if(state.pyramid===undefined)state.pyramid=null;if(state.otherLeague===undefined)state.otherLeague=null;
  var sourcePlayers=[];D.clubs.forEach(function(c){sourcePlayers=sourcePlayers.concat(c.players);});sourcePlayers=sourcePlayers.concat(D.world);
  state.roster.forEach(function(p){
    if(p.fitness==null)p.fitness=100;if(p.form==null)p.form=50;if(p.morale==null)p.morale=70;if(p.sharpness==null)p.sharpness=70;if(p.injury===undefined)p.injury=null;
    var src=sourcePlayers.find(function(x){return x.id===p.id;});
    if(src){['footballRole','footballStyle','footballNote','preferredPositions','history','football'].forEach(function(k){if(p[k]==null&&src[k]!=null)p[k]=clone(src[k]);});}
  });
  // Existing saves keep every training improvement. Apply only the new
  // club-base difference once; never modify separately recruited world players.
  if(state.clubBalanceVersion!==1){
    var sourceClub=clubById(state.clubId);
    state.roster.forEach(function(p){
      var base=sourceClub&&sourceClub.players.find(function(x){return x.id===p.id;});
      if(!base||!base.balanceDelta||!p.stats)return;
      ['shot','pass','defense','speed','stamina'].forEach(function(k){
        if(Number.isFinite(Number(p.stats[k])))
          p.stats[k]=clamp(Math.round(Number(p.stats[k])+Number(base.balanceDelta[k]||0)),20,99);
      });
      p.overall=overall(p);
    });
    state.clubBalanceVersion=1;
    save();
  }
  state.positionModelVersion=2;state.version=4;
  if(migratingV4||state.lineup.length!==5)state.lineup=autoLineup(state.roster,state.formation);
}
function rows(table){
  var target=table||state.table;
  return Object.keys(target).map(function(k){return target[k];}).sort(function(a,b){
    if(b.pts!==a.pts)return b.pts-a.pts;
    var ag=a.gf-a.ga,bg=b.gf-b.ga;if(bg!==ag)return bg-ag;
    if(b.gf!==a.gf)return b.gf-a.gf;
    return clubById(a.clubId).name.localeCompare(clubById(b.clubId).name,'ko');
  });
}
function leagueLabel(){
  if(!state.pyramid)return '배치 리그';
  return state.pyramid.division===1?'풋살 히스토리그 1부':'풋살 히스토리그 2부';
}
function leagueGoalText(){
  if(!state.pyramid)return '이번 시즌 상위 4팀은 다음 시즌 1부, 하위 4팀은 2부로 배정돼요.';
  return state.pyramid.division===1?'1위는 우승, 최하위는 2부로 강등돼요.':'1위는 다음 시즌 1부로 승격해요.';
}
function advanceSeason(){
  var finalRows=rows(),reward=0,summary='';
  if(!state.pyramid){
    var d1=finalRows.slice(0,4).map(function(x){return x.clubId;});
    var d2=finalRows.slice(4).map(function(x){return x.clubId;});
    state.pyramid={divisionIds:{1:d1,2:d2},division:d1.indexOf(state.clubId)>=0?1:2,history:[{season:state.season,placement:true,leader:finalRows[0].clubId}]};
    if(finalRows[0].clubId===state.clubId)reward=200;
    summary='배치 시즌 종료 · 다음 시즌부터 1부/2부가 시작됩니다.';
  }else{
    var cur=state.pyramid.division;
    var d1Rows=cur===1?finalRows:rows(state.otherLeague.table);
    var d2Rows=cur===2?finalRows:rows(state.otherLeague.table);
    var champion=d1Rows[0].clubId,relegated=d1Rows[d1Rows.length-1].clubId,promoted=d2Rows[0].clubId;
    var next1=state.pyramid.divisionIds[1].filter(function(id){return id!==relegated;}).concat(promoted);
    var next2=state.pyramid.divisionIds[2].filter(function(id){return id!==promoted;}).concat(relegated);
    state.pyramid.divisionIds={1:next1,2:next2};
    state.pyramid.history=state.pyramid.history||[];
    state.pyramid.history.push({season:state.season,champion:champion,promoted:promoted,relegated:relegated});
    if(champion===state.clubId)reward=450;
    else if(promoted===state.clubId)reward=300;
    summary=clubById(champion).name+' 우승 · '+clubById(promoted).name+' 승격 · '+clubById(relegated).name+' 강등';
    state.pyramid.division=next1.indexOf(state.clubId)>=0?1:2;
  }
  state.season++;state.round=0;state.trainingAvailable=false;state.budget+=500+reward;
  var transferCount=runRivalTransfers();if(transferCount)summary+=' · 경쟁 구단 '+transferCount+'팀 새 선수 영입';
  state.roster.forEach(function(p){p.fitness=100;});
  var ids=state.pyramid.divisionIds[state.pyramid.division],otherDiv=state.pyramid.division===1?2:1,otherIds=state.pyramid.divisionIds[otherDiv];
  state.schedule=schedule(ids,2);state.table=tableBlank(ids);
  state.otherLeague={division:otherDiv,schedule:schedule(otherIds,2),table:tableBlank(otherIds),round:0};
  save();updateTop();home();toast(summary);
}
function rank(){return rows().findIndex(function(x){return x.clubId===state.clubId;})+1;}
function currentFixtures(){return state.schedule[state.round]||null;}
function myFixture(){var fs=currentFixtures();return fs&&fs.find(function(f){return f.home===state.clubId||f.away===state.clubId;});}
function opponent(f){return f&&clubById(f.home===state.clubId?f.away:f.home);}
function playerById(id){return state.roster.find(function(p){return p.id===id;});}
function careerOf(id){
  var c=(state.career&&state.career[id])||{};
  return {apps:c.apps||0,goals:c.goals||0,assists:c.assists||0,keyPasses:c.keyPasses||0,progressive:c.progressive||0,mom:c.mom||0};
}
function showScreen(id){['startScreen','clubSelect','gameScreen'].forEach(function(x){$(x).classList.toggle('hidden',x!==id);});}
function updateTop(){
  var el=$('topClub');
  if(!state){el.classList.add('hidden');return;}
  var c=clubById(state.clubId),ended=state.round>=state.schedule.length;
  el.innerHTML='<span>'+c.emoji+'</span><b>'+esc(c.name)+'</b><small>'+esc(leagueLabel())+' · 시즌 '+state.season+' · '+(ended?'종료':(state.round+1)+'R')+'</small>';
  el.classList.remove('hidden');
}
function nav(view){document.querySelectorAll('.nav-btn').forEach(function(b){b.classList.toggle('active',b.dataset.view===view);});}
function render(view){
  if(!state)return;currentView=view;nav(view);
  if(view==='home')home();
  else if(view==='squad')squad();
  else if(view==='tactics')tactics();
  else if(view==='market')market();
  else if(view==='history')history();
  else if(view==='analysis')analysis();
  else table();
}
function enter(resume){normalize();showScreen('gameScreen');updateTop();render('home');sdkStart({mode:'history-football-manager',season:state.season,resume:!!resume});}
function clubTierName(tier){
  return ['','성장형','도전팀','중위권','강팀','우승 후보'][tier]||'중위권';
}
function clubPower(roster,lineup,formation,tactics){
  var selected=S.assignSlots(roster,lineup,formation,D.formations);
  if(!selected.length)return 0;
  var r=S.teamRating(selected,tactics);
  return Math.round(r.attack*.42+r.mid*.26+r.defense*.32);
}
function opponentChallenge(preview){
  var own=clubPower(state.roster,state.lineup,state.formation,state.tactics);
  var rival=clubPower(preview.roster,preview.lineup,preview.formation,preview.tactics);
  var gap=rival-own;
  return {own:own,rival:rival,gap:gap,
    label:gap>=9?'매우 어려움':gap>=4?'어려움':gap<=-9?'쉬움':gap<=-4?'유리함':'접전 예상'};
}
function showClubs(){
  showScreen('clubSelect');var grid=$('clubGrid');grid.innerHTML='';
  D.clubs.forEach(function(c){
    var names=c.players.slice(0,5).map(function(p){return p.name;}).join(' · ');
    var b=document.createElement('button');b.type='button';b.className='club-card';
    b.innerHTML='<span class="crest">'+c.emoji+'</span><span class="style-pill">'+esc(c.style)+'</span>'+
      '<span class="club-tier tier-'+c.tier+'">전력 '+c.tier+'/5 · '+clubTierName(c.tier)+'</span>'+
      '<h3>'+esc(c.name)+'</h3><p>'+esc(c.identity||c.description)+'</p>'+
      '<div class="club-identity"><small><b>강점</b> '+esc(c.strength||c.style)+'</small>'+
      '<small><b>약점</b> '+esc(c.weakness||'상황에 따라 달라요')+'</small></div>'+
      '<p><b>'+esc(names)+'</b> 등 역사 인물 18명</p><span class="pick">이 팀 맡기</span>';
    b.onclick=function(){state=newState(c.id);save();enter(false);toast(c.name+' 감독으로 부임했어요!');};
    grid.appendChild(b);
  });
  var prior=document.querySelector('.club-balance-note');if(prior)prior.remove();
  var note=document.createElement('p');
  note.className='club-balance-note muted';
  note.textContent='전력이 높은 팀을 맡으면 승리하기 수월하고, 낮은 팀을 맡으면 도전이 커져요. 모든 축구 능력과 구단 등급은 게임용 가상 설정이며 역사 인물·시대의 우열이 아닙니다.';
  grid.after(note);
}
function nextHistoryPlayer(){
  var a=state.lineup.map(playerById).filter(function(p){return p&&p.historical;});
  return a.length?a[(state.round+state.season)%a.length]:state.roster[0];
}
function home(){
  var root=$('viewRoot'),c=clubById(state.clubId),r=rank(),rs=rows();
  if(state.round>=state.schedule.length){
    var leader=clubById(rs[0].clubId),statusTitle='',statusText='';
    if(!state.pyramid){
      statusTitle='배치 리그 완료';
      statusText='상위 4팀은 다음 시즌 1부, 하위 4팀은 2부에서 시작해요.';
    }else if(state.pyramid.division===1){
      statusTitle=r===1?'🏆 1부 우승!':r===rs.length?'⬇️ 2부 강등':'1부 잔류';
      statusText=r===1?'풋살 히스토리그 정상에 올랐어요.':r===rs.length?'다음 시즌은 2부에서 다시 승격에 도전합니다.':'다음 시즌에도 1부에서 우승을 노려요.';
    }else{
      statusTitle=r===1?'⬆️ 1부 승격!':'2부 시즌 완료';
      statusText=r===1?'다음 시즌부터 1부 팀들과 맞붙습니다.':'다음 시즌 다시 승격에 도전해요.';
    }
    root.innerHTML='<div class="dashboard">'+
      '<section class="panel next-match"><span class="round-pill">'+esc(leagueLabel())+' · 시즌 '+state.season+' 종료</span><h2 style="font-size:34px;margin-top:13px">'+statusTitle+'</h2><p class="muted">최종 '+r+'위 · 승점 '+(state.table[state.clubId]?state.table[state.clubId].pts:0)+'</p><div class="fact-box">'+esc(statusText)+'</div><div class="action-row" style="margin-top:18px"><button id="nextSeason" class="primary" type="button">다음 시즌 시작</button>'+(state.replays.length?'<button id="seasonAnalysis" class="secondary" type="button">📊 경기 분석실</button>':'')+'</div></section>'+
      '<aside class="panel"><h3>이번 시즌 선두</h3><p style="font-size:20px;font-weight:900">'+leader.emoji+' '+esc(leader.name)+'</p><p class="muted">'+(state.pyramid?'승격·강등은 경기 결과로만 결정돼요.':'이번 시즌 성적으로 1부와 2부가 결정돼요.')+'</p></aside>'+
      '</div>';
    $('nextSeason').onclick=advanceSeason;
    if($('seasonAnalysis'))$('seasonAnalysis').onclick=function(){render('analysis');};
    return;
  }
  var f=myFixture(),o=opponent(f),spot=nextHistoryPlayer(),topRows=rs.slice(0,5);
  var tired=state.lineup.map(playerById).filter(function(p){return p&&(p.fitness||100)<70;});
  var preview=opponentSetup(o),challenge=opponentChallenge(preview),tasks=[];
  tasks.push(['🏆 리그 목표',leagueGoalText()]);
  tasks.push(['🎯 상대 난이도',challenge.label+' · 우리 전력 '+challenge.own+' / 상대 전력 '+challenge.rival+
    ' · 기본 등급 '+o.tier+'/5 ('+clubTierName(o.tier)+')']);
  tasks.push(['🧩 상대 공략','강점: '+o.strength+' / 약점: '+o.weakness]);
  tasks.push(['🧠 상대 예상',preview.formation+' · '+tacticSummary(preview.tactics)+(preview.development?' · 전력 성장 +'+preview.development:'')]);
  if(preview.signings.length)tasks.push(['🌍 상대 영입 선수',preview.signings.map(function(p){return p.name;}).join(' · ')]);
  if(state.trainingAvailable)tasks.push(['🏋️ 훈련 가능','경기 뒤 훈련을 골라 선수 능력과 체력을 관리해요.']);
  if(tired.length)tasks.push(['🔋 체력 확인',tired[0].name+' 등 선발 선수의 체력이 낮아요.']);
  tasks.push(['💰 팀 예산',fmt(state.budget)+' · 세계 역사 인물을 영입할 수 있어요.']);
  (state.managerNews||[]).filter(function(n){return n.season===state.season;}).slice(0,2).forEach(function(n){
    var cc=clubById(n.clubId),pp=D.world.find(function(p){return p.id===n.playerId;});
    if(cc&&pp)tasks.push(['📢 경쟁 구단 영입',cc.short+'에서 '+pp.name+'을(를) 영입했어요.']);
  });
  root.innerHTML='<div class="dashboard">'+
    '<section class="panel next-match"><span class="round-pill">'+esc(leagueLabel())+' · 시즌 '+state.season+' · '+(state.round+1)+'라운드</span><div class="versus"><div class="team-block"><span class="big-crest">'+c.emoji+'</span><b>'+esc(c.name)+'</b><small class="muted">'+esc(c.style)+'</small></div><div class="vs">VS</div><div class="team-block"><span class="big-crest">'+o.emoji+'</span><b>'+esc(o.name)+'</b><small class="muted">'+esc(o.style)+'</small><span class="match-difficulty">'+esc(challenge.label)+' · 상대 전력 '+challenge.rival+'</span></div></div><div class="action-row"><button id="playMatch" class="primary" type="button">경기 시작</button><button id="toTactics" class="secondary" type="button">작전 확인</button>'+(state.replays.length?'<button id="quickAnalysis" class="secondary" type="button">📊 최근 경기</button>':'')+'</div></section>'+
    '<aside class="panel"><h3>'+esc(leagueLabel())+' · 현재 '+r+'위</h3><div class="stand-mini">'+topRows.map(function(x,i){var cc=clubById(x.clubId);return '<div class="stand-row '+(x.clubId===state.clubId?'me':'')+'"><b>'+(i+1)+'</b><span>'+cc.emoji+' '+esc(cc.short)+'</span><span>'+x.p+'경기</span><b>'+x.pts+'</b></div>';}).join('')+'</div></aside>'+
    '<section class="panel"><h3>이번 주 할 일</h3><div class="task-list">'+tasks.map(function(t,i){return '<div class="task" data-task="'+i+'"><strong>'+t[0]+'</strong><small>'+esc(t[1])+'</small></div>';}).join('')+'</div></section>'+
    '<aside class="panel"><h3>오늘의 역사 선수</h3><div class="player-top"><div><span class="history-tag">'+esc(spot.era)+'</span><h3>'+esc(spot.name)+'</h3></div><span class="pos">'+esc(D.positionKo[spot.pos])+'</span></div><p class="muted">'+esc(spot.fact)+'</p><div class="memory">'+esc(spot.memory)+'</div></aside>'+
    '</div>';
  $('playMatch').onclick=startMatch;$('toTactics').onclick=function(){render('tactics');};
  if($('quickAnalysis'))$('quickAnalysis').onclick=function(){openReplay(0);};
  if(state.trainingAvailable){
    var idx=tasks.findIndex(function(t){return t[0].indexOf('훈련')>=0;});
    var task=root.querySelector('[data-task="'+idx+'"]');if(task){task.style.cursor='pointer';task.onclick=trainingModal;}
  }
}
function stats(p){
  return '<div class="stats">'+[['shot','슛'],['pass','패스'],['defense','수비'],['speed','속도'],['stamina','체력']].map(function(x){return '<div class="stat"><b>'+p.stats[x[0]]+'</b><small>'+x[1]+'</small></div>';}).join('')+'</div>';
}
function marketStats(p,level){var keys=[['shot','슛'],['pass','패스'],['defense','수비'],['speed','속도'],['stamina','체력']];if(level<=0)return '<div class="scout-box"><b>아직 관찰 전</b><small>스카우팅하면 능력 범위가 보여요.</small></div>';if(level===1)return '<div class="stats">'+keys.map(function(x){var v=p.stats[x[0]],lo=Math.max(1,v-4),hi=Math.min(99,v+4);return '<div class="stat"><b>'+lo+'~'+hi+'</b><small>'+x[1]+'</small></div>';}).join('')+'</div>';return stats(p);}
function scoutLevelFor(id){return clamp(Number(state.scouting&&state.scouting[id]||0),0,2);}
function pcard(p,marketMode,scoutLevel){
  var starter=state.lineup.indexOf(p.id)>=0,c=careerOf(p.id),style=p.footballStyle||'균형형',prefs=(p.preferredPositions||[p.pos]).slice(0,3).join(' · '),career=c.apps?'<div class="career-line">통산 '+c.apps+'경기 · '+c.goals+'골 · '+c.assists+'도움'+(c.mom?' · MOM '+c.mom:'')+'</div>':'';
  var level=marketMode?clamp(Number(scoutLevel||0),0,2):2,ovrText=marketMode?(level===0?'?':level===1?(Math.floor(overall(p)/5)*5)+'대':overall(p)):overall(p);
  var injury=p.injury&&p.injury.games>0?'<span class="condition-pill injury">🤕 '+esc(p.injury.label||'부상')+' '+p.injury.games+'경기</span>':'';
  var condition=!marketMode?'<div class="condition-strip"><span class="condition-pill">체력 '+Math.round(p.fitness||100)+'</span><span class="condition-pill">사기 '+Math.round(p.morale==null?70:p.morale)+'</span><span class="condition-pill">감각 '+Math.round(p.sharpness==null?70:p.sharpness)+'</span>'+injury+'</div>':'',actions='';
  if(marketMode){var scoutCost=level===0?40:70;actions='<div class="card-actions">'+(level<2?'<button data-scout="'+p.id+'" type="button">🔎 '+(level===0?'관찰':'정밀 조사')+' '+fmt(scoutCost)+'</button>':'')+'<button data-buy="'+p.id+'" type="button">영입 '+fmt(p.price)+'</button><button data-fact="'+p.id+'" type="button">인물 보기</button></div>';}
  else{var unavailable=p.injury&&p.injury.games>0;actions='<div class="card-actions"><button data-lineup="'+p.id+'" type="button" '+(unavailable?'disabled':'')+'>'+(unavailable?'부상 중':starter?'선발 중':'선발로')+'</button><button data-fact="'+p.id+'" type="button">인물 보기</button></div>';}
  return '<article class="player-card '+(starter?'starter ':'')+(marketMode?'market-card':'')+'"><div class="player-top"><div><span class="pos">'+esc(p.pos)+'</span><span class="history-tag">'+esc(p.era)+'</span><h3>'+esc(p.name)+'</h3><span class="era">'+esc(p.trait)+'</span></div><div class="ovr">'+ovrText+'<small>'+(marketMode&&level<2?'관찰 정보':'게임 능력')+'</small></div></div><div class="football-identity"><b>'+esc(style)+'</b><small>어울리는 자리 · '+esc(prefs)+'</small></div>'+(marketMode?marketStats(p,level):stats(p))+condition+career+'<div class="memory" style="margin-top:9px">'+esc(p.memory)+'</div>'+actions+'</article>';
}
function factModal(p){
  var prefs=(p.preferredPositions||[p.pos]).join(' · ');
  modalBody.innerHTML='<span class="history-tag">'+esc(p.era)+'</span><h2>'+esc(p.name)+'</h2><p><b>'+esc(p.trait)+'</b></p><div class="fact-box">'+esc(p.fact)+'</div><div class="football-profile"><b>⚽ '+esc(p.footballStyle||'균형형')+'</b><span>'+esc(p.footballNote||'상황에 맞춰 움직여요.')+'</span><small>어울리는 자리 · '+esc(prefs)+'</small></div><p class="memory" style="margin-top:12px"><b>기억할 한 줄</b><br>'+esc(p.memory)+'</p><p class="muted" style="font-size:12px">풋살 역할과 능력치는 역사적 우열을 뜻하지 않는 가상의 게임 설정입니다.</p>';
  modal.classList.remove('hidden');
}
function bindFact(scope,source){
  scope.querySelectorAll('[data-fact]').forEach(function(b){b.onclick=function(){
    var p=source.find(function(x){return x.id===b.dataset.fact;});if(p)factModal(p);
  };});
}
function squad(){
  var root=$('viewRoot'),list=state.roster.slice().sort(function(a,b){
    var sa=state.lineup.indexOf(a.id)>=0?1:0,sb=state.lineup.indexOf(b.id)>=0?1:0;
    if(sb!==sa)return sb-sa;return overall(b)-overall(a);
  });
  if(squadFilter!=='all')list=list.filter(function(p){return p.pos===squadFilter;});
  root.innerHTML='<div class="section-bar"><div><span class="eyebrow">선수 18명 + 영입 선수</span><h2>선수단</h2><div class="muted">후보를 누르면 같은 포지션의 선발 선수와 빠르게 교체해요.</div></div><div class="chips">'+['all'].concat(D.positions).map(function(x){return '<button class="chip '+(squadFilter===x?'active':'')+'" data-filter="'+x+'" type="button">'+(x==='all'?'전체':x)+'</button>';}).join('')+'</div></div><div class="player-grid">'+list.map(function(p){return pcard(p,false);}).join('')+'</div>';
  root.querySelectorAll('[data-filter]').forEach(function(b){b.onclick=function(){squadFilter=b.dataset.filter;squad();};});
  root.querySelectorAll('[data-lineup]').forEach(function(b){b.onclick=function(){
    var p=playerById(b.dataset.lineup);if(!p)return;
    if(state.lineup.indexOf(p.id)>=0){toast('후보 선수를 눌러 이 선수와 교체해 보세요.');return;}
    var starters=state.lineup.map(playerById).filter(Boolean),same=starters.filter(function(x){return x.pos===p.pos;});
    var pool=same.length?same:starters;
    pool.sort(function(a,b){return S.playerScore(a,p.pos)-S.playerScore(b,p.pos);});
    var out=pool[0];state.lineup=state.lineup.filter(function(id){return id!==out.id;});state.lineup.push(p.id);save();toast(out.name+' ↔ '+p.name);squad();
  };});
  bindFact(root,state.roster);
}
function formationPositions(){
  var map={
    '1-2-1':[[50,89],[50,66],[24,45],[76,45],[50,15]],
    '2-2':[[50,89],[33,64],[67,64],[30,27],[70,27]],
    '3-1':[[50,89],[50,68],[23,58],[77,58],[50,16]],
    '4-0':[[50,89],[20,46],[40,40],[60,40],[80,46]]
  };
  return map[state.formation]||map['1-2-1'];
}
function tactics(){
  var root=$('viewRoot'),assigned=S.assignSlots(state.roster,state.lineup,state.formation,D.formations),coords=formationPositions();function choice(group,key,label,desc){return '<button class="'+(state.tactics[group]===key?'active':'')+'" data-tactic="'+group+':'+key+'" type="button"><b>'+label+'</b><small>'+desc+'</small></button>';}
  root.innerHTML='<div class="section-bar"><div><span class="eyebrow">경기 중에도 언제든 바꿀 수 있어요</span><h2>작전판</h2><div class="muted">선수 성향과 전술이 실제 움직임·패스 선택·체력 소모에 반영됩니다.</div></div></div><div class="tactics-layout"><div class="formation-pitch"><div class="formation-line"></div>'+assigned.map(function(a,i){var c=coords[i]||[50,50];return '<div class="formation-dot" style="left:'+c[0]+'%;top:'+c[1]+'%">'+esc(a.player.name.slice(0,4))+'<br><small>'+esc(a.player.footballStyle||a.slot)+'</small></div>';}).join('')+'</div><section class="panel">'+
    '<div class="choice-group"><h3>포메이션</h3><div class="choice-buttons">'+Object.keys(D.formations).map(function(f){return '<button class="'+(state.formation===f?'active':'')+'" data-formation="'+f+'" type="button"><b>'+f+'</b><small>'+(f==='1-2-1'?'다이아몬드':f==='2-2'?'두 줄 균형':f==='3-1'?'뒤를 단단히':'전원 순환')+'</small></button>';}).join('')+'</div></div>'+
    '<div class="choice-group"><h3>공격 길</h3><div class="choice-buttons">'+choice('attack','short','짧게 연결','패스를 더 이어서 전진')+choice('attack','direct','빠르게 앞으로','패스 수를 줄이고 전진')+choice('attack','wide','측면으로','윙·풀백을 더 활용')+'</div></div>'+
    '<div class="choice-group"><h3>공격 폭</h3><div class="choice-buttons">'+choice('width','narrow','좁게','중앙에 더 가까이 모임')+choice('width','normal','보통','기본 간격 유지')+choice('width','wide','넓게','터치라인 쪽 공간을 넓게 사용')+'</div></div>'+
    '<div class="choice-group"><h3>압박</h3><div class="choice-buttons">'+choice('press','press','바로 압박','공을 빨리 찾지만 체력 소모↑')+choice('press','shape','자리 지켜','간격을 지키며 체력 절약')+'</div></div>'+
    '<div class="choice-group"><h3>수비 라인</h3><div class="choice-buttons">'+choice('line','high','높게','공격 진영에 더 가까이')+choice('line','standard','보통','기본 간격 유지')+choice('line','low','낮게','뒷공간을 먼저 보호')+'</div></div>'+
    '<div class="choice-group"><h3>경기 템포</h3><div class="choice-buttons">'+choice('tempo','fast','빠르게','전개↑ 체력 소모↑ 실수↑')+choice('tempo','normal','보통','기본 속도')+choice('tempo','slow','천천히','패스 안정↑ 체력 절약')+'</div></div>'+
    '<div class="choice-group"><h3>전체 태도</h3><div class="choice-buttons">'+choice('mindset','attack','공격','더 많은 선수가 전진')+choice('mindset','balanced','균형','기본 위치를 유지')+choice('mindset','defend','수비','공보다 뒤를 먼저 지킴')+'</div></div></section></div>';
  root.querySelectorAll('[data-formation]').forEach(function(b){b.onclick=function(){state.formation=b.dataset.formation;state.lineup=autoLineup(state.roster,state.formation);save();tactics();};});root.querySelectorAll('[data-tactic]').forEach(function(b){b.onclick=function(){var a=b.dataset.tactic.split(':');state.tactics[a[0]]=a[1];save();tactics();};});
}
function worldTeam(p){return p.trait||'세계 역사';}
function market(){
  var root=$('viewRoot'),claimed=rivalSignedIds();
  var available=D.world.filter(function(p){return state.worldSigned.indexOf(p.id)<0&&!claimed[p.id];}).map(clone);
  var signedCount=Object.keys(claimed).length;
  root.innerHTML='<div class="section-bar"><div><span class="eyebrow">세계 드림 스카우팅</span><h2>역사 인물 영입 시장</h2><div class="muted">현재 예산 <b>'+fmt(state.budget)+'</b> · 먼저 관찰하면 능력 정보가 점점 정확해집니다. · 경쟁 구단 영입 '+signedCount+'명</div></div></div><div class="market-grid">'+available.map(function(p){var level=scoutLevelFor(p.id);p.era=worldTeam(p)+' · '+p.era;return pcard(p,true,level);}).join('')+'</div>';
  root.querySelectorAll('[data-scout]').forEach(function(b){b.onclick=function(){var id=b.dataset.scout,level=scoutLevelFor(id),cost=level===0?40:70;if(level>=2)return;if(state.budget<cost){toast('스카우팅 예산이 부족해요.');return;}state.budget-=cost;state.scouting[id]=level+1;save();updateTop();sound('success');toast(level===0?'대략적인 능력 범위를 확인했습니다.':'정밀 분석이 끝났습니다.');market();};});
  root.querySelectorAll('[data-buy]').forEach(function(b){b.onclick=function(){var original=D.world.find(function(p){return p.id===b.dataset.buy;});if(!original||rivalSignedIds()[original.id])return;if(state.budget<original.price){toast('예산이 부족해요.');return;}if(state.roster.length>=25){toast('선수단은 최대 25명까지 운영해요.');return;}var p=clone(original);p.clubId=state.clubId;state.roster.push(p);state.worldSigned.push(p.id);state.budget-=p.price;save();sound('success');toast(worldTeam(p)+'의 '+p.name+' 영입!');market();};});
  bindFact(root,D.world);
}
function allHistoricalPlayers(){var out=[];D.clubs.forEach(function(c){out=out.concat(c.players);});return out.concat(D.world||[]);}
function sourcePlayerById(id){return allHistoricalPlayers().find(function(p){return p.id===id;})||playerById(id)||null;}
function discoverHistoryPlayer(id){var p=sourcePlayerById(id);if(!p)return false;var hp=state.historyProgress||(state.historyProgress={discovered:{},connected:{},attempts:0,correct:0});if(!hp.discovered[id]){hp.discovered[id]=state.season;save();return true;}return false;}
function historyCardModal(id){
  var p=sourcePlayerById(id);if(!p)return;discoverHistoryPlayer(id);var hp=state.historyProgress,all=allHistoricalPlayers().filter(function(x){return x.id!==p.id;});
  all.sort(function(a,b){return hashText(p.id+'|'+a.id+'|'+state.season)-hashText(p.id+'|'+b.id+'|'+state.season);});
  var choices=[p].concat(all.slice(0,2));choices.sort(function(a,b){return hashText(p.id+'|choice|'+a.id+'|'+hp.attempts)-hashText(p.id+'|choice|'+b.id+'|'+hp.attempts);});
  var clue=String(p.fact||p.memory||'').split(p.name).join('이 인물');
  modalBody.innerHTML='<span class="eyebrow">경기에서 발견한 역사 카드</span><h2>이 인물은 누구일까요?</h2><div class="history-card-focus"><span class="history-tag">'+esc(p.era)+'</span><b>'+esc(p.trait)+'</b><p>'+esc(clue)+'</p></div><div class="history-question"><b>설명을 읽고 인물을 골라 보세요.</b><div class="history-answer-grid">'+choices.map(function(x){return '<button type="button" data-history-answer="'+esc(x.id)+'">'+esc(x.name)+'</button>';}).join('')+'</div><div id="historyAnswerFeedback"></div></div>';
  modal.classList.remove('hidden');
  modalBody.querySelectorAll('[data-history-answer]').forEach(function(b){b.onclick=function(){if(b.disabled)return;hp.attempts++;var correct=b.dataset.historyAnswer===p.id;modalBody.querySelectorAll('[data-history-answer]').forEach(function(x){x.disabled=true;if(x.dataset.historyAnswer===p.id)x.classList.add('correct');else if(x===b&&!correct)x.classList.add('wrong');});if(correct){
    hp.correct++;var firstConnection=!hp.connected[p.id];hp.connected[p.id]=true;
    if(firstConnection){state.budget+=25;updateTop();}
    $('historyAnswerFeedback').innerHTML='<div class="history-feedback success">정답은 <b>'+esc(p.name)+'</b>! '+(firstConnection?'첫 연결 보상 25 코인. ':'')+'<span>'+esc(p.memory)+'</span></div>';sound('success');
  }else{
    $('historyAnswerFeedback').innerHTML='<div class="history-feedback">정답은 <b>'+esc(p.name)+'</b>입니다. '+esc(p.memory)+'</div>';
  }save();};});
}
function tacticImpactHtml(r){
  var changes=(r.tacticChanges||[]).filter(function(x){return x.side===r.userSide&&x.minute>0;});
  if(!changes.length)return '<div class="tactic-impact"><b>전술 변경 없음</b><small>한 전술을 끝까지 유지한 경기입니다.</small></div>';
  var first=changes[0],cut=Math.max(1,Math.min(89,Number(first.minute||0))),events=r.events||[];
  function segment(from,to){var pass=0,prog=0,key=0,goal=0;events.forEach(function(e){if(e.side!==r.userSide||e.minute<from||e.minute>=to)return;if(e.type==='pass'&&e.completed)pass++;if(e.type==='pass'&&e.progressive)prog++;if(e.type==='pass'&&e.keyPass)key++;if(e.type==='goal')goal++;});var mins=Math.max(1,to-from),mult=15/mins;return {pass:(pass*mult).toFixed(1),prog:(prog*mult).toFixed(1),key:(key*mult).toFixed(1),goal:goal};}
  var a=segment(0,cut),b=segment(cut,91);
  return '<div class="tactic-impact"><b>'+cut+'분 첫 전술 변경 전후 · 15분당 기록</b><div class="impact-grid"><span>성공 패스 <strong>'+a.pass+' → '+b.pass+'</strong></span><span>전진 패스 <strong>'+a.prog+' → '+b.prog+'</strong></span><span>키패스 <strong>'+a.key+' → '+b.key+'</strong></span></div><small>경기 흐름에 따라 상대 전술과 선수 상태도 함께 바뀌므로, 변화의 원인을 한 가지 수치만으로 단정하지는 않아요.</small></div>';
}
function history(){
  var root=$('viewRoot');if(!historyFilter)historyFilter=state.clubId;var c=clubById(historyFilter),people=c.players,hp=state.historyProgress||{discovered:{},connected:{},attempts:0,correct:0},all=allHistoricalPlayers(),found=Object.keys(hp.discovered||{}).length,currentSeason=Object.keys(hp.discovered||{}).filter(function(id){return Number(hp.discovered[id])===Number(state.season);}).length,accuracy=hp.attempts?Math.round(hp.correct/hp.attempts*100):0;
  root.innerHTML='<div class="section-bar"><div><span class="eyebrow">경기에서 만나고, 카드로 다시 연결하기</span><h2>역사 수첩</h2><div class="muted">축구 능력치는 역사적 평가가 아니라 게임용 역할값이에요.</div></div><div class="chips">'+D.clubs.map(function(x){return '<button class="chip '+(x.id===historyFilter?'active':'')+'" data-hclub="'+x.id+'" type="button">'+x.emoji+' '+esc(x.short)+'</button>';}).join('')+'</div></div><div class="history-progress"><div><b>'+found+' / '+all.length+'</b><small>발견한 역사 카드</small></div><div><b>'+currentSeason+'</b><small>이번 시즌 새 카드</small></div><div><b>'+hp.correct+' / '+hp.attempts+'</b><small>연결 성공</small></div><div><b>'+accuracy+'%</b><small>연결 정확도</small></div></div><div class="history-grid">'+people.map(function(p){var discovered=!!hp.discovered[p.id],connected=!!hp.connected[p.id];return '<article class="player-card history-card '+(discovered?'discovered':'')+'"><div class="player-top"><div><span class="history-tag">'+esc(p.era)+'</span><h3>'+esc(p.name)+'</h3><span class="era">'+esc(p.trait)+'</span></div><span class="history-collection-badge">'+(connected?'✓ 연결 완료':discovered?'★ 카드 발견':'○ 미발견')+'</span></div><p>'+esc(p.fact)+'</p><div class="memory">'+esc(p.memory)+'</div><div class="card-actions"><button type="button" data-history-open="'+p.id+'">'+(discovered?'카드 복습':'인물 살펴보기')+'</button></div></article>';}).join('')+'</div>';
  root.querySelectorAll('[data-hclub]').forEach(function(b){b.onclick=function(){historyFilter=b.dataset.hclub;history();};});root.querySelectorAll('[data-history-open]').forEach(function(b){b.onclick=function(){historyCardModal(b.dataset.historyOpen);};});
}
function table(){
  var root=$('viewRoot');
  function makeTable(rs,division,title){
    return '<section class="panel league-table-panel"><div class="league-table-title"><h3>'+esc(title)+'</h3><small>'+(
      !state.pyramid?'상위 4팀 → 다음 시즌 1부 · 하위 4팀 → 2부':
      division===1?'1위 우승 · 최하위 강등':'1위 자동 승격'
    )+'</small></div><table class="table-full"><thead><tr><th>#</th><th>구단</th><th>경기</th><th>승</th><th>무</th><th>패</th><th>득실</th><th>승점</th></tr></thead><tbody>'+
    rs.map(function(x,i){
      var c=clubById(x.clubId),zone='';
      if(!state.pyramid)zone=i<4?'promotion':'relegation';
      else if(division===1)zone=i===0?'champion':i===rs.length-1?'relegation':'';
      else if(division===2)zone=i===0?'promotion':'';
      return '<tr class="'+(x.clubId===state.clubId?'me ':'')+zone+'"><td>'+(i+1)+'</td><td>'+c.emoji+' '+esc(c.name)+'</td><td>'+x.p+'</td><td>'+x.w+'</td><td>'+x.d+'</td><td>'+x.l+'</td><td>'+((x.gf-x.ga)>=0?'+':'')+(x.gf-x.ga)+'</td><td><b>'+x.pts+'</b></td></tr>';
    }).join('')+'</tbody></table></section>';
  }
  var html='<div class="section-bar"><div><span class="eyebrow">시즌 '+state.season+'</span><h2>리그 순위</h2><div class="muted">'+esc(leagueGoalText())+'</div></div></div><div class="league-tables">';
  if(!state.pyramid)html+=makeTable(rows(),0,'배치 리그');
  else{
    var currentDiv=state.pyramid.division,otherDiv=currentDiv===1?2:1;
    html+=makeTable(rows(),currentDiv,'풋살 히스토리그 '+currentDiv+'부');
    if(state.otherLeague)html+=makeTable(rows(state.otherLeague.table),otherDiv,'풋살 히스토리그 '+otherDiv+'부');
  }
  html+='</div>';
  if(state.pyramid&&state.pyramid.history&&state.pyramid.history.length){
    var archive=state.pyramid.history.slice().reverse().slice(0,5);
    html+='<section class="panel league-archive"><h3>리그 역사</h3><div class="archive-list">'+archive.map(function(h){
      if(h.placement)return '<div><b>시즌 '+h.season+'</b><span>배치 리그 선두 · '+clubById(h.leader).emoji+' '+esc(clubById(h.leader).name)+'</span></div>';
      return '<div><b>시즌 '+h.season+'</b><span>🏆 '+esc(clubById(h.champion).short)+' · ↑ '+esc(clubById(h.promoted).short)+' · ↓ '+esc(clubById(h.relegated).short)+'</span></div>';
    }).join('')+'</div></section>';
  }
  root.innerHTML=html;
}
function replayTeamTotals(r,side){
  var total={touches:0,shots:0,goals:0,saves:0,distance:0,xg:0,passesAttempted:0,passesCompleted:0,progressivePasses:0,keyPasses:0,assists:0,tackles:0,crosses:0};
  (r.players||[]).filter(function(p){return p.side===side;}).forEach(function(p){
    var st=r.stats&&r.stats[p.id]||{};Object.keys(total).forEach(function(k){total[k]+=Number(st[k]||0);});
  });
  return total;
}
function replayUserScore(r){return r.userSide===0?[Number(r.score[0]||0),Number(r.score[1]||0)]:[Number(r.score[1]||0),Number(r.score[0]||0)];}
function replayOutcome(r){var sc=replayUserScore(r);return sc[0]>sc[1]?'w':sc[0]<sc[1]?'l':'d';}
function analysis(){
  var root=$('viewRoot'),list=state.replays||[];
  if(!list.length){
    root.innerHTML='<div class="section-bar"><div><span class="eyebrow">MATCH CENTRE</span><h2>경기 분석실</h2><div class="muted">경기를 마치면 기록이 자동으로 쌓이고 이곳에서 다시 볼 수 있어요.</div></div></div><section class="panel empty-analysis"><h3>아직 분석할 경기가 없어요.</h3><p class="muted">첫 경기를 마치면 슈팅·xG·패스 성공률·태클·이동량과 함께 다시보기, 선수별 히트맵, 패스맵, 주요 장면, 전술 변경 전후 기록이 자동으로 열립니다.</p><div class="analysis-empty-actions"><button class="primary" data-analysis-home type="button">⚽ 첫 경기 하러 가기</button></div></section>';
    var homeBtn=root.querySelector('[data-analysis-home]');if(homeBtn)homeBtn.onclick=function(){render('home');};return;
  }
  var latest=list[0],latestTotals=replayTeamTotals(latest,latest.userSide),passPct=latestTotals.passesAttempted?Math.round(latestTotals.passesCompleted/latestTotals.passesAttempted*100):0;
  var record={w:0,d:0,l:0,gf:0,ga:0,shots:0,xg:0,passA:0,passC:0,tackles:0},leaders={};
  list.forEach(function(r){
    var outcome=replayOutcome(r),sc=replayUserScore(r),tot=replayTeamTotals(r,r.userSide);record[outcome]++;record.gf+=sc[0];record.ga+=sc[1];record.shots+=tot.shots;record.xg+=tot.xg;record.passA+=tot.passesAttempted;record.passC+=tot.passesCompleted;record.tackles+=tot.tackles;
    (r.players||[]).filter(function(p){return p.side===r.userSide;}).forEach(function(p){var st=r.stats&&r.stats[p.id]||{},q=leaders[p.id]||(leaders[p.id]={name:p.name,goals:0,assists:0,keyPasses:0,tackles:0,saves:0,apps:0});q.goals+=Number(st.goals||0);q.assists+=Number(st.assists||0);q.keyPasses+=Number(st.keyPasses||0);q.tackles+=Number(st.tackles||0);q.saves+=Number(st.saves||0);q.apps++;});
  });
  var leaderList=Object.keys(leaders).map(function(id){var q=leaders[id];q.score=q.goals*6+q.assists*4+q.keyPasses*1.5+q.tackles+q.saves*1.5;return q;}).sort(function(a,b){return b.score-a.score;}).slice(0,3);
  var recentPass=record.passA?Math.round(record.passC/record.passA*100):0,latestScore=replayUserScore(latest),latestH=clubById(latest.homeClubId),latestA=clubById(latest.awayClubId);
  var trend=list.slice(0,6).map(function(r){var o=replayOutcome(r),sc=replayUserScore(r);return '<span class="'+o+'" title="'+sc[0]+' : '+sc[1]+'">'+(o==='w'?'승':o==='d'?'무':'패')+' '+sc[0]+':'+sc[1]+'</span>';}).join('');
  var overview='<div class="analysis-overview"><section class="analysis-summary"><span class="eyebrow">최근 '+list.length+'경기</span><h3>팀 흐름 한눈에 보기</h3><div class="analysis-record"><span class="win">'+record.w+'승</span><span class="draw">'+record.d+'무</span><span class="loss">'+record.l+'패</span><span>'+record.gf+'득점 · '+record.ga+'실점</span></div><div class="analysis-kpis"><div><b>'+(record.shots/list.length).toFixed(1)+'</b><small>경기당 슈팅</small></div><div><b>'+(record.xg/list.length).toFixed(2)+'</b><small>경기당 xG</small></div><div><b>'+recentPass+'%</b><small>패스 성공률</small></div><div><b>'+(record.tackles/list.length).toFixed(1)+'</b><small>경기당 태클</small></div><div><b>'+record.gf+'</b><small>총 득점</small></div><div><b>'+record.ga+'</b><small>총 실점</small></div></div><div class="analysis-trend">'+trend+'</div></section>'+
    '<section class="analysis-latest"><span class="eyebrow">LATEST MATCH</span><h3>'+latestH.emoji+' '+esc(latestH.short)+' '+latest.score[0]+' : '+latest.score[1]+' '+esc(latestA.short)+' '+latestA.emoji+'</h3><div class="analysis-kpis"><div><b>'+latestTotals.shots+'</b><small>슈팅</small></div><div><b>'+latestTotals.xg.toFixed(2)+'</b><small>xG</small></div><div><b>'+passPct+'%</b><small>패스 성공률</small></div><div><b>'+latestTotals.tackles+'</b><small>태클 성공</small></div><div><b>'+latestTotals.keyPasses+'</b><small>키패스</small></div><div><b>'+latestTotals.distance.toFixed(1)+'</b><small>추정 이동 km</small></div></div><div class="analysis-quick"><button data-replay-mode="replay" data-replay-index="0" type="button">▶ 다시보기</button><button data-replay-mode="heat" data-replay-index="0" type="button">🔥 히트맵</button><button data-replay-mode="pass" data-replay-index="0" type="button">↗ 패스맵</button></div></section></div>';
  var leadersHtml='<section class="analysis-leaders"><h3>최근 경기 활약 선수</h3><div class="analysis-leader-list">'+leaderList.map(function(q){return '<div><b>'+esc(q.name)+'</b><small>'+q.goals+'골 · '+q.assists+'도움 · 키패스 '+q.keyPasses+' · 태클 '+q.tackles+(q.saves?' · 선방 '+q.saves:'')+'</small></div>';}).join('')+'</div></section>';
  var cards=list.map(function(r,i){
    var h=clubById(r.homeClubId),a=clubById(r.awayClubId),tot=replayTeamTotals(r,r.userSide),pct=tot.passesAttempted?Math.round(tot.passesCompleted/tot.passesAttempted*100):0;
    return '<article class="replay-card"><div><span class="round-pill">'+esc(r.league||'경기')+' · 시즌 '+r.season+' '+r.round+'R</span><h3>'+h.emoji+' '+esc(h.short)+' <b>'+r.score[0]+' : '+r.score[1]+'</b> '+esc(a.short)+' '+a.emoji+'</h3><p class="muted">슈팅 '+tot.shots+' · xG '+tot.xg.toFixed(2)+' · 패스 '+pct+'% · 태클 '+tot.tackles+' · 전술 변경 '+Math.max(0,(r.tacticChanges||[]).filter(function(x){return x.side===r.userSide&&x.minute>0;}).length)+'회</p></div><div class="replay-card-actions"><button class="primary" data-replay-mode="replay" data-replay-index="'+i+'" type="button">▶ 다시보기</button><button data-replay-mode="heat" data-replay-index="'+i+'" type="button">🔥 히트맵</button><button data-replay-mode="pass" data-replay-index="'+i+'" type="button">↗ 패스맵</button></div></article>';
  }).join('');
  root.innerHTML='<div class="section-bar"><div><span class="eyebrow">MATCH CENTRE</span><h2>경기 분석실</h2><div class="muted">최근 6경기의 팀 흐름을 먼저 보고, 원하는 경기의 다시보기·히트맵·패스맵으로 바로 들어갈 수 있어요.</div></div></div>'+overview+leadersHtml+'<div class="replay-list">'+cards+'</div>';
  root.querySelectorAll('[data-replay-mode]').forEach(function(b){b.onclick=function(){openReplay(Number(b.dataset.replayIndex),b.dataset.replayMode);};});
}
function replayPlayerMeta(id){return replayCurrent&&replayCurrent.players.find(function(p){return p.id===id;});}
function openReplay(index,mode,focus){
  replayReturnView=currentView||'analysis';
  replayCurrent=(state.replays||[])[index];if(!replayCurrent)return;
  $('replayClose').textContent=replayReturnView==='analysis'?'← 분석실로':'← 홈으로';
  replayFrame=0;replayCursor=0;replayPlaying=false;replayMode=mode||'replay';replayFocus=focus||'all';
  var h=clubById(replayCurrent.homeClubId),a=clubById(replayCurrent.awayClubId);
  $('replayTitle').textContent='시즌 '+replayCurrent.season+' '+replayCurrent.round+'R · '+h.name+' '+replayCurrent.score[0]+' : '+replayCurrent.score[1]+' '+a.name;
  var select=$('replayPlayer');select.innerHTML='<option value="all">전체 선수 보기</option>'+replayCurrent.players.slice().sort(function(x,y){return x.side-y.side;}).map(function(p){return '<option value="'+esc(p.id)+'">'+(p.side===replayCurrent.userSide?'★ ':'')+esc(p.name)+' · '+esc(p.pos)+'</option>';}).join('');
  if(replayMode==='heat'&&replayFocus==='all'){var first=replayCurrent.players.find(function(p){return p.side===replayCurrent.userSide;});if(first)replayFocus=first.id;}
  select.value=replayFocus;
  $('replayRange').min=0;$('replayRange').max=Math.max(0,replayCurrent.frames.length-1);$('replayRange').value=0;
  renderReplayEvents();updateReplayButtons();updateReplayStats();drawReplayFrame();
  $('replayLayer').classList.remove('hidden');cancelAnimationFrame(replayRaf);
}
function closeReplay(){
  replayPlaying=false;cancelAnimationFrame(replayRaf);$('replayLayer').classList.add('hidden');replayCurrent=null;
  if(state)render(replayReturnView||'analysis');
}
function updateReplayButtons(){
  $('replayPlay').textContent=replayPlaying?'⏸ 일시정지':'▶ 재생';
  document.querySelectorAll('[data-rmode]').forEach(function(b){b.classList.toggle('active',b.dataset.rmode===replayMode);});
}
function updateReplayStats(){
  if(!replayCurrent)return;var box=$('replayStats');
  if(replayFocus==='all'){
    var userPlayers=replayCurrent.players.filter(function(p){return p.side===replayCurrent.userSide;}),total={touches:0,shots:0,goals:0,saves:0,distance:0,xg:0,passesAttempted:0,passesCompleted:0,progressivePasses:0,keyPasses:0,assists:0};userPlayers.forEach(function(p){var s=replayCurrent.stats[p.id]||{};Object.keys(total).forEach(function(k){total[k]+=Number(s[k]||0);});});var passPct=total.passesAttempted?Math.round(total.passesCompleted/total.passesAttempted*100):0;
    box.innerHTML='<h3>우리 팀 기록</h3><div class="replay-stat-grid"><div><b>'+total.shots+'</b><small>슈팅</small></div><div><b>'+total.xg.toFixed(2)+'</b><small>xG</small></div><div><b>'+total.passesCompleted+'/'+total.passesAttempted+'</b><small>패스</small></div><div><b>'+passPct+'%</b><small>성공률</small></div><div><b>'+total.progressivePasses+'</b><small>전진 패스</small></div><div><b>'+total.keyPasses+'</b><small>키패스</small></div><div><b>'+total.assists+'</b><small>도움</small></div><div><b>'+total.touches+'</b><small>주요 관여</small></div><div><b>'+total.distance.toFixed(1)+'</b><small>추정 이동 km</small></div></div>'+tacticImpactHtml(replayCurrent)+'<p class="muted">패스맵에서 성공·실패 패스, 전진 패스와 슈팅으로 이어진 키패스를 확인할 수 있어요.</p>';return;
  }
  var p=replayPlayerMeta(replayFocus),s=replayCurrent.stats[replayFocus]||{};if(!p){box.innerHTML='';return;}var attempted=Number(s.passesAttempted||0),completed=Number(s.passesCompleted||0),passPct=attempted?Math.round(completed/attempted*100):0;
  box.innerHTML='<span class="history-tag">'+esc(p.era||'역사 선수')+'</span><h3>'+esc(p.name)+' · '+esc(p.pos)+'</h3><div class="replay-stat-grid"><div><b>'+completed+'/'+attempted+'</b><small>패스</small></div><div><b>'+passPct+'%</b><small>성공률</small></div><div><b>'+Number(s.progressivePasses||0)+'</b><small>전진 패스</small></div><div><b>'+Number(s.keyPasses||0)+'</b><small>키패스</small></div><div><b>'+Number(s.assists||0)+'</b><small>도움</small></div><div><b>'+Number(s.shots||0)+'</b><small>슈팅</small></div><div><b>'+Number(s.goals||0)+'</b><small>골</small></div><div><b>'+Number(s.xg||0).toFixed(2)+'</b><small>xG</small></div><div><b>'+Number(s.saves||0)+'</b><small>선방</small></div><div><b>'+Number(s.distance||0).toFixed(1)+'</b><small>추정 이동 km</small></div></div><div class="memory">'+esc(p.memory||'')+'</div><p class="analysis-legend">↗ 청록=성공 · 분홍=실패 · 노랑=전진 패스 · 금색=키패스/도움</p>';
}
function renderReplayEvents(){if(!replayCurrent)return;var events=replayCurrent.events.filter(function(e){return ['goal','shot','save','sub','fact','coach'].indexOf(e.type)>=0||(e.type==='pass'&&(e.keyPass||e.assist));}).slice(-24);$('replayEvents').innerHTML=events.map(function(e){var label=e.type==='pass'?(e.assist?'도움 패스':e.keyPass?'키패스':'패스'):e.text;return '<button type="button" data-seek-minute="'+e.minute+'" class="replay-event '+e.type+'"><b>'+e.minute+"'</b><span>"+esc(label)+'</span></button>';}).join('')||'<p class="muted">기록된 주요 장면이 없어요.</p>';$('replayEvents').querySelectorAll('[data-seek-minute]').forEach(function(b){b.onclick=function(){seekReplayMinute(Number(b.dataset.seekMinute));};});}
function seekReplayMinute(minute){
  if(!replayCurrent)return;
  var best=0,d=1e9;replayCurrent.frames.forEach(function(f,i){var x=Math.abs(f[0]-minute);if(x<d){d=x;best=i;}});
  replayFrame=best;replayCursor=best;$('replayRange').value=best;replayPlaying=false;updateReplayButtons();drawReplayFrame();
}
function replayPitchBase(ctx,W,H){
  ctx.clearRect(0,0,W,H);ctx.fillStyle='#1f824b';ctx.fillRect(0,0,W,H);
  for(var i=0;i<10;i++){ctx.fillStyle=i%2?'rgba(0,0,0,.035)':'rgba(255,255,255,.035)';ctx.fillRect(i*W/10,0,W/10,H);}
  ctx.strokeStyle='rgba(240,255,246,.88)';ctx.lineWidth=4;ctx.strokeRect(38,35,W-76,H-70);
  ctx.beginPath();ctx.moveTo(W/2,35);ctx.lineTo(W/2,H-35);ctx.stroke();ctx.beginPath();ctx.arc(W/2,H/2,72,0,Math.PI*2);ctx.stroke();
  ctx.strokeRect(38,H/2-125,135,250);ctx.strokeRect(W-173,H/2-125,135,250);
}
function framePlayer(frame,id){
  var row=frame&&frame[6]?frame[6].find(function(x){return x[0]===id;}):null;
  return row?{id:row[0],x:row[1],y:row[2],energy:row[3]}:null;
}
function drawReplayFrame(){
  if(!replayCurrent||!replayCurrent.frames.length)return;
  var canvas=$('replayPitch'),ctx=canvas.getContext('2d'),W=canvas.width,H=canvas.height;
  var frame=replayCurrent.frames[clamp(replayFrame,0,replayCurrent.frames.length-1)];
  var nextFrame=replayCurrent.frames[Math.min(replayFrame+1,replayCurrent.frames.length-1)]||frame;
  var mix=replayMode==='replay'?clamp(replayCursor-replayFrame,0,1):0;
  replayPitchBase(ctx,W,H);

  if(replayMode==='heat'){
    if(replayFocus==='all'){
      var first=replayCurrent.players.find(function(p){return p.side===replayCurrent.userSide;});
      if(first){replayFocus=first.id;$('replayPlayer').value=first.id;updateReplayStats();}
    }
    var heat=replayCurrent.heat[replayFocus]||[],max=Math.max.apply(null,heat.concat([1]));
    for(var hy=0;hy<6;hy++)for(var hx=0;hx<10;hx++){
      var val=heat[hy*10+hx]||0;if(!val)continue;
      var alpha=.08+.62*(val/max),x=38+hx*(W-76)/10,y=35+hy*(H-70)/6;
      ctx.fillStyle='rgba(250,120,45,'+alpha+')';ctx.fillRect(x,y,(W-76)/10+1,(H-70)/6+1);
    }
    var avgX=0,avgY=0,avgN=0;
    replayCurrent.frames.forEach(function(fr){var q=framePlayer(fr,replayFocus);if(q){avgX+=q.x;avgY+=q.y;avgN++;}});
    if(avgN){
      avgX/=avgN;avgY/=avgN;
      var apx=38+avgX/100*(W-76),apy=35+avgY/100*(H-70);
      ctx.strokeStyle='#67e8f9';ctx.lineWidth=4;
      ctx.beginPath();ctx.moveTo(apx-9,apy-9);ctx.lineTo(apx+9,apy+9);ctx.moveTo(apx+9,apy-9);ctx.lineTo(apx-9,apy+9);ctx.stroke();
    }
    replayCurrent.events.filter(function(e){return e.actorId===replayFocus&&(e.type==='shot'||e.type==='goal')&&e.x!=null&&e.y!=null;}).forEach(function(e){
      var sx=38+e.x/100*(W-76),sy=35+e.y/100*(H-70);ctx.beginPath();ctx.arc(sx,sy,e.type==='goal'?7:5,0,Math.PI*2);
      if(e.type==='goal'){ctx.fillStyle='#facc15';ctx.fill();ctx.strokeStyle='#111827';ctx.lineWidth=2;ctx.stroke();}
      else{ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.stroke();}
    });
  }else if(replayMode==='pass'){
    var passEvents=replayCurrent.events.filter(function(e){
      if(e.type!=='pass'||e.x==null||e.toX==null)return false;
      if(replayFocus==='all')return e.side===replayCurrent.userSide;
      return e.actorId===replayFocus;
    });
    passEvents.forEach(function(e){
      var x1=38+e.x/100*(W-76),y1=35+e.y/100*(H-70),x2=38+e.toX/100*(W-76),y2=35+e.toY/100*(H-70);
      var color=e.assist?'#fbbf24':e.keyPass?'#fde047':e.progressive?'#facc15':e.completed?'#5eead4':'#fb7185';
      ctx.save();ctx.globalAlpha=e.completed?.58:.48;ctx.strokeStyle=color;ctx.lineWidth=e.assist?5:e.keyPass?4:e.progressive?3:2;
      if(!e.completed)ctx.setLineDash([7,6]);
      ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
      ctx.setLineDash([]);ctx.globalAlpha=1;
      var ang=Math.atan2(y2-y1,x2-x1),head=e.assist?8:6;
      ctx.beginPath();ctx.moveTo(x2,y2);ctx.lineTo(x2-Math.cos(ang-.55)*head,y2-Math.sin(ang-.55)*head);ctx.lineTo(x2-Math.cos(ang+.55)*head,y2-Math.sin(ang+.55)*head);ctx.closePath();ctx.fillStyle=color;ctx.fill();ctx.restore();
    });
  }else if(replayFocus!=='all'){
    var start=Math.max(0,replayFrame-14),trail=[];
    for(var ti=start;ti<=replayFrame;ti++){var q=framePlayer(replayCurrent.frames[ti],replayFocus);if(q)trail.push(q);}
    for(var t=1;t<trail.length;t++){
      ctx.beginPath();ctx.moveTo(38+trail[t-1].x/100*(W-76),35+trail[t-1].y/100*(H-70));ctx.lineTo(38+trail[t].x/100*(W-76),35+trail[t].y/100*(H-70));
      ctx.strokeStyle='rgba(250,204,21,'+(t/trail.length*.72)+')';ctx.lineWidth=2+t/trail.length*6;ctx.lineCap='round';ctx.stroke();
    }
  }

  if(replayMode==='replay'){
    frame[6].forEach(function(row){
      var meta=replayPlayerMeta(row[0]);if(!meta)return;
      var nr=nextFrame[6].find(function(x){return x[0]===row[0];})||row;
      var rx=row[1]+(nr[1]-row[1])*mix,ry=row[2]+(nr[2]-row[2])*mix;
      var x=38+rx/100*(W-76),y=35+ry/100*(H-70),focused=replayFocus==='all'||replayFocus===row[0];
      ctx.globalAlpha=focused?1:.2;ctx.beginPath();ctx.arc(x,y,replayFocus===row[0]?17:13,0,Math.PI*2);
      ctx.fillStyle=meta.side===0?'#f8fafc':'#111827';ctx.fill();ctx.strokeStyle=meta.side===0?'#0f172a':'#f8fafc';ctx.lineWidth=3;ctx.stroke();
      if(replayFocus===row[0]){ctx.beginPath();ctx.arc(x,y,23,0,Math.PI*2);ctx.strokeStyle='#facc15';ctx.lineWidth=4;ctx.stroke();}
      ctx.globalAlpha=1;
    });
    var ballX=frame[1]+(nextFrame[1]-frame[1])*mix,ballY=frame[2]+(nextFrame[2]-frame[2])*mix;
    var bx=38+ballX/100*(W-76),by=35+ballY/100*(H-70);if(soccerBallImg.complete&&soccerBallImg.naturalWidth)ctx.drawImage(soccerBallImg,bx-9,by-9,18,18);
  }
  var shownMinute=frame[0]+(nextFrame[0]-frame[0])*mix;
  $('replayMinute').textContent=Math.floor(shownMinute)+"' · "+frame[4]+' : '+frame[5];
  $('replayRange').value=replayFrame;
}
function replayLoop(ts){
  if(!replayCurrent||!replayPlaying)return;
  var dt=Math.min(.1,(ts-replayLast)/1000||0);replayLast=ts;replayCursor+=dt*5*replayPlaySpeed;
  if(replayCursor>=replayCurrent.frames.length-1){replayCursor=replayCurrent.frames.length-1;replayPlaying=false;}
  replayFrame=Math.floor(replayCursor);drawReplayFrame();updateReplayButtons();
  if(replayPlaying)replayRaf=requestAnimationFrame(replayLoop);
}
function trainingModal(){
  var options=state.roster.slice().sort(function(a,b){return a.name.localeCompare(b.name,'ko');}).map(function(p){return '<option value="'+esc(p.id)+'">'+esc(p.name)+' · '+esc(p.footballStyle||p.pos)+'</option>';}).join('');
  modalBody.innerHTML='<h2>이번 주 팀 훈련</h2><p class="muted">팀 전체의 훈련 방향을 고르고, 한 명을 집중 선수로 지정합니다. 강한 훈련은 체력을 조금 사용해요.</p><label class="training-player-label">집중 선수<select id="trainPlayer">'+options+'</select></label><div class="training-grid"><button class="training-btn" data-train="shot"><b>⚽ 공격 마무리</b><small>팀 슛 감각 + 집중 선수 추가 성장</small></button><button class="training-btn" data-train="pass"><b>🎯 패스 연결</b><small>팀 패스 감각 + 집중 선수 추가 성장</small></button><button class="training-btn" data-train="defense"><b>🛡 수비 조직</b><small>팀 수비 감각 + 집중 선수 추가 성장</small></button><button class="training-btn" data-train="stamina"><b>🔋 체력 훈련</b><small>팀 체력 능력 + 집중 선수 추가 성장</small></button><button class="training-btn" data-train="rest"><b>🌿 회복 주간</b><small>체력과 사기를 크게 회복</small></button></div>';modal.classList.remove('hidden');
  modalBody.querySelectorAll('[data-train]').forEach(function(b){b.onclick=function(){var k=b.dataset.train,target=playerById($('trainPlayer').value);if(k==='rest'){state.roster.forEach(function(p){p.fitness=clamp((p.fitness||100)+18,0,100);p.morale=clamp((p.morale==null?70:p.morale)+4,0,100);});state.trainingAvailable=false;save();modal.classList.add('hidden');toast('회복 주간으로 체력과 분위기를 끌어올렸습니다.');if(currentView==='home')home();return;}if(!target)return;state.roster.forEach(function(p){p.fitness=clamp((p.fitness||100)-3,35,100);p.sharpness=clamp((p.sharpness==null?70:p.sharpness)+3,0,100);if(!(p.injury&&p.injury.games>0)&&Math.random()<.16){p.stats[k]=clamp((p.stats[k]||50)+1,0,99);delete p.overall;p.overall=overall(p);}});var plus=1+(Math.random()<.45?1:0);target.stats[k]=clamp((target.stats[k]||50)+plus,0,99);target.sharpness=clamp((target.sharpness||70)+5,0,100);target.morale=clamp((target.morale||70)+1,0,100);target.fitness=clamp((target.fitness||100)-2,35,100);delete target.overall;target.overall=overall(target);state.trainingAvailable=false;save();modal.classList.add('hidden');toast(target.name+' 집중 훈련 · '+({shot:'슛',pass:'패스',defense:'수비',stamina:'체력'}[k])+' +'+plus);if(currentView==='home')home();};});
}
function resultToTable(table,homeId,awayId,hg,ag){
  var h=table[homeId],a=table[awayId];if(!h||!a)return;
  h.p++;a.p++;h.gf+=hg;h.ga+=ag;a.gf+=ag;a.ga+=hg;
  if(hg>ag){h.w++;a.l++;h.pts+=3;}else if(hg<ag){a.w++;h.l++;a.pts+=3;}else{h.d++;a.d++;h.pts++;a.pts++;}
}
function hashText(value){var s=String(value==null?'':value),h=2166136261>>>0;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function fixtureSeed(a,b,season,round){return [season==null?state.season:season,round==null?state.round:round,a,b].join('|');}
function rivalSignedIds(){
  var claimed={};
  Object.keys(state.rivalSignings||{}).forEach(function(id){(state.rivalSignings[id]||[]).forEach(function(pid){claimed[pid]=id;});});
  return claimed;
}
function runRivalTransfers(){
  if(!state||state.season<=1)return 0;
  state.rivalSignings=state.rivalSignings||{};state.managerNews=state.managerNews||[];
  var claimed=rivalSignedIds();
  var available=D.world.filter(function(p){return !claimed[p.id]&&state.worldSigned.indexOf(p.id)<0;});
  var clubs=D.clubs.filter(function(c){return c.id!==state.clubId&&(state.rivalSignings[c.id]||[]).length<2;});
  clubs.sort(function(a,b){return hashText(a.id+'|transfer|'+state.season)-hashText(b.id+'|transfer|'+state.season);});
  var count=0;
  clubs.slice(0,Math.min(2,available.length)).forEach(function(c){
    if(!available.length)return;
    var index=hashText(c.id+'|recruit|'+state.season)%available.length;
    var p=available.splice(index,1)[0];
    state.rivalSignings[c.id]=state.rivalSignings[c.id]||[];
    state.rivalSignings[c.id].push(p.id);
    state.managerNews.unshift({season:state.season,clubId:c.id,playerId:p.id});
    count++;
  });
  state.managerNews=state.managerNews.slice(0,12);
  return count;
}
function rivalDevelopment(clubId){
  // The other clubs train between seasons too, without changing the existing save format.
  var growth=0;
  for(var season=2;season<=Math.min(20,state.season);season++)growth+=hashText(clubId+'|academy|'+season)%3;
  return Math.min(12,growth);
}
function clubMatchSetup(c,seed){
  var cp=c.coachProfile||{preferredFormations:['1-2-1'],adaptability:70,riskTolerance:50,substitutionSpeed:70};
  var forms=(cp.preferredFormations&&cp.preferredFormations.length?cp.preferredFormations:['1-2-1']).filter(function(f){return !!D.formations[f];});
  var formation=forms[hashText(seed+'|'+c.id)%forms.length]||'1-2-1';
  var roster=clone(c.players),development=rivalDevelopment(c.id),signings=[];
  (state.rivalSignings&&state.rivalSignings[c.id]||[]).forEach(function(pid){
    var source=D.world.find(function(p){return p.id===pid;});
    if(source&&roster.length<25&&!roster.some(function(p){return p.id===pid;})){
      var recruited=clone(source);recruited.clubId=c.id;roster.push(recruited);signings.push(recruited);
    }
  });
  if(development)roster.forEach(function(p){
    ['shot','pass','defense','speed','stamina'].forEach(function(k){p.stats[k]=clamp(Number(p.stats[k]||50)+development,1,99);});
    delete p.overall;p.overall=overall(p);
  });
  var tactics=Object.assign({attack:'short',press:'shape',mindset:'balanced',line:'standard',tempo:'normal',width:'normal'},clone(c.tactics||{}));
  if(state.season>1&&hashText(c.id+'|coach|'+state.season)%3===0){
    tactics.attack=['short','direct','wide'][hashText(c.id+'|new-style|'+state.season)%3];
  }
  return{club:c,roster:roster,lineup:autoLineup(roster,formation),formation:formation,tactics:tactics,coach:clone(cp),development:development,signings:signings};
}
function tacticSummary(t){return (t.attack==='direct'?'빠른 전진':t.attack==='wide'?'측면 공격':'짧은 연결')+' · '+(t.press==='press'?'강한 압박':'자리 지키기')+' · '+(t.width==='wide'?'넓게':t.width==='narrow'?'좁게':'보통 폭');}
function randomFromSeed(seed){var x=hashText(seed)||1;return function(){x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296;};}
function settlePlayerCondition(myGoals,oppGoals,replayData){var played={};if(replayData)replayData.players.filter(function(p){return p.side===replayData.userSide;}).forEach(function(p){played[p.id]=1;});var mood=myGoals>oppGoals?3:myGoals<oppGoals?-2:1;state.roster.forEach(function(p){if(p.injury&&p.injury.games>0){p.injury.games--;if(p.injury.games<=0)p.injury=null;}p.sharpness=clamp((p.sharpness==null?70:p.sharpness)+(played[p.id]?5:-2),20,100);p.morale=clamp((p.morale==null?70:p.morale)+mood+(played[p.id]?1:0),20,100);});if(replayData){var rnd=randomFromSeed((replayData.seed||'match')+'|injury'),candidates=state.lineup.map(playerById).filter(function(p){return p&&!(p.injury&&p.injury.games>0);});for(var i=0;i<candidates.length;i++){var p=candidates[i],fit=p.fitness||100,chance=.006+(fit<70?.018:0)+(fit<55?.03:0);if(rnd()<chance){var games=1+(rnd()<.28?1:0);p.injury={label:games>1?'근육 통증':'가벼운 불편',games:games};p.morale=clamp((p.morale||70)-2,20,100);break;}}}}
function aiResult(a,b){var ca=clubById(a),cb=clubById(b),seed=fixtureSeed(a,b),ha=clubMatchSetup(ca,seed+'|H'),aw=clubMatchSetup(cb,seed+'|A');var m=S.create({homeClub:ca,homeRoster:ha.roster,homeLineup:ha.lineup,homeFormation:ha.formation,homeTactics:ha.tactics,homeCoach:ha.coach,awayClub:cb,awayRoster:aw.roster,awayLineup:aw.lineup,awayFormation:aw.formation,awayTactics:aw.tactics,awayCoach:aw.coach,formations:D.formations,seed:seed});m.runToEnd();return [m.score[0],m.score[1]];}
function updateCareer(replayData){
  if(!replayData)return;state.career=state.career||{};
  var own=replayData.players.filter(function(p){return p.side===replayData.userSide;}),best=null,bestScore=-1;
  own.forEach(function(p){
    var st=replayData.stats[p.id]||{},c=state.career[p.id]||(state.career[p.id]={apps:0,goals:0,assists:0,keyPasses:0,progressive:0,mom:0});
    c.apps++;c.goals+=Number(st.goals||0);c.assists+=Number(st.assists||0);c.keyPasses+=Number(st.keyPasses||0);c.progressive+=Number(st.progressivePasses||0);
    var impact=Number(st.goals||0)*8+Number(st.assists||0)*5+Number(st.keyPasses||0)*1.5+Number(st.progressivePasses||0)*.35+Number(st.saves||0)*2+Number(st.touches||0)*.03;
    if(impact>bestScore){bestScore=impact;best=p.id;}
  });
  if(best){var bc=state.career[best]||(state.career[best]={apps:0,goals:0,assists:0,keyPasses:0,progressive:0,mom:0});bc.mom=(bc.mom||0)+1;replayData.momId=best;}
}
function finishRound(f,hg,ag,replayData,resultViewToken){
  if(state.pyramid){
    var owner=window.KidscadeRank?.seasonOwner;
    if(state.round===0)state.rankOwner=owner||null;
    else if(state.rankOwner!==owner)state.rankOwner=null;
  }
  f.played=true;f.score=[hg,ag];resultToTable(state.table,f.home,f.away,hg,ag);currentFixtures().forEach(function(x){if(x===f)return;var g=aiResult(x.home,x.away);x.played=true;x.score=g;resultToTable(state.table,x.home,x.away,g[0],g[1]);});
  if(state.pyramid&&state.otherLeague){var otherRound=state.otherLeague.schedule[state.round]||[];otherRound.forEach(function(x){var g=aiResult(x.home,x.away);x.played=true;x.score=g;resultToTable(state.otherLeague.table,x.home,x.away,g[0],g[1]);});state.otherLeague.round=state.round+1;}
  var isHome=f.home===state.clubId,myGoals=isHome?hg:ag,oppGoals=isHome?ag:hg;state.lastResult={season:state.season,round:state.round+1,for:myGoals,against:oppGoals,opponent:opponent(f).id,league:leagueLabel()};state.matchHistory.push(clone(state.lastResult));
  if(replayData){replayData.season=state.season;replayData.round=state.round+1;replayData.userClubId=state.clubId;replayData.userSide=isHome?0:1;replayData.opponentId=opponent(f).id;replayData.league=leagueLabel();updateCareer(replayData);state.replays.unshift(replayData);state.replays=state.replays.slice(0,6);}
  settlePlayerCondition(myGoals,oppGoals,replayData);state.round++;state.trainingAvailable=true;state.roster.forEach(function(p){if(state.lineup.indexOf(p.id)<0)p.fitness=clamp((p.fitness||100)+5,0,100);});state.budget+=80;save();updateTop();sdkScore((state.table[state.clubId]?state.table[state.clubId].pts:0)*100+state.season*1000);
  if(state.round===state.schedule.length&&state.pyramid?.division===1&&rank()===1){
    try{window.KidscadeGame?.result?.({scope:'campaign',status:'completed',resultViewToken,outcome:'win',endsSession:false,division:1,rank:1,season:state.season});}catch(_){}
  }
}
function opponentSetup(o){return clubMatchSetup(o,fixtureSeed(state.clubId,o.id)+'|opponent');}

var MATCH_TUTORIAL_STEPS=[
  {key:'watch',title:'1. 먼저 지켜봐도 괜찮아요',text:'경기는 기본적으로 관전 모드로 시작해요. 선수들이 스스로 움직이므로 조작이 어렵다면 끝까지 지켜보기만 해도 됩니다.',goal:'지금은 관전 모드예요. 준비되면 “직접 해보기”를 눌러요.',manual:true,next:'직접 해보기'},
  {key:'direct_on',title:'2. 직접 조종을 켜 봐요',text:'위쪽의 🎮 직접 조종 켜기를 누르면 우리 팀 선수 한 명을 직접 움직일 수 있어요. 직접 조종 중에는 1× 속도로 고정됩니다.',goal:'🎮 직접 조종 켜기 버튼을 눌러 보세요.',target:'#directControlBtn'},
  {key:'move',title:'3. 선수를 움직여 봐요',text:'키보드는 방향키, 태블릿은 왼쪽 방향 버튼을 사용해요. 질주는 꼭 필요할 때만 쓰면 됩니다.',goal:'방향키 또는 이동 버튼을 한 번 사용해 보세요.',target:'.futsal-move-pad'},
  {key:'pass',title:'4. 가장 먼저 패스를 배워요',text:'우리 선수가 공을 잡으면 S나 초록색 패스 버튼을 눌렀다가 떼세요. 오래 누르면 파워가 올라가요. 팀 동료에게 자동으로 패스해요.',goal:'우리 팀이 공을 잡으면 S 또는 패스 버튼을 눌러 보세요.',target:'[data-fh-action="pass"]'},
  {key:'switch',title:'5. 조작 선수를 바꿀 수 있어요',text:'수비할 때 원하는 선수를 잡고 싶다면 Q를 누르세요. 태블릿에서는 “전환” 버튼입니다.',goal:'Q 또는 전환 버튼으로 선수를 한 번 바꿔 보세요.',target:'[data-fh-action="switch"]'},
  {key:'tackle',title:'6. 태클은 초록색일 때!',text:'상대 공 보유자에게 가까이 가면 노란 표시가 뜨고, 더 가까워지면 초록색으로 바뀝니다. 초록색에서 D를 누르는 것이 핵심이에요.',goal:'초록색 “지금! D 태클” 표시에서 태클을 시도해 보세요.',target:'#shootTackleBtn'},
  {key:'shoot',title:'7. 공격에서는 D가 슛이에요',text:'공을 가진 채 D나 슛 버튼을 눌러 파워를 채우고 떼면 슛을 해요. 좌우 버튼을 누르면 방향도 바꿀 수 있어요.',goal:'공을 잡으면 D 또는 슛 버튼으로 한 번 슛해 보세요.',target:'#shootTackleBtn'},
  {key:'tactic',title:'8. 감독처럼 전술도 바꿔 봐요',text:'감독 지시에서 공격 방식·압박·라인·템포를 바꿀 수 있어요. 태블릿에서는 경기장 위의 전술·교체 버튼으로 감독 패널을 열어요.',goal:'감독 지시에서 아무 전술 버튼이나 하나 눌러 보세요.',target:'#liveTacticText'},
  {key:'direct_off',title:'9. 힘들면 언제든 다시 관전',text:'직접 조종이 버거우면 👀 관전으로 전환을 누르면 됩니다. 선수들이 다시 알아서 경기하고 감독 역할만 해도 돼요.',goal:'👀 관전으로 전환을 눌러 튜토리얼을 마쳐 보세요.',target:'#directControlBtn'}
];
function clearTutorialTarget(){
  document.querySelectorAll('.tutorial-target').forEach(function(el){el.classList.remove('tutorial-target');});
}
function tutorialStep(){
  return matchTutorial&&MATCH_TUTORIAL_STEPS[matchTutorial.index]||null;
}
function renderMatchTutorial(){
  var box=$('matchTutorial');if(!box)return;
  clearTutorialTarget();
  if(!matchTutorial||!matchTutorial.active){box.classList.add('hidden');return;}
  var step=tutorialStep();if(!step){finishFirstMatchTutorial(false);return;}
  if(step.key==='tactic')setCoachPanelOpen(true);
  box.classList.remove('hidden','intro','waiting','complete');box.classList.add(step.manual?'intro':'waiting');
  $('matchTutorialStep').textContent='첫 경기 튜토리얼 · '+(matchTutorial.index+1)+' / '+MATCH_TUTORIAL_STEPS.length;
  $('matchTutorialTitle').textContent=step.title;$('matchTutorialText').textContent=step.text;$('matchTutorialGoal').textContent='목표 · '+step.goal;$('matchTutorialGoal').classList.remove('done');
  $('matchTutorialNext').textContent=step.next||'다음';
  if(step.target){var target=document.querySelector(step.target);if(target)target.classList.add('tutorial-target');}
}
function beginFirstMatchTutorial(){
  matchTutorial={active:true,index:0,seen:{},paused:true};renderMatchTutorial();
}
function advanceMatchTutorial(){
  if(!matchTutorial||!matchTutorial.active)return;
  matchTutorial.paused=false;matchTutorial.index++;
  if(matchTutorial.index>=MATCH_TUTORIAL_STEPS.length){finishFirstMatchTutorial(false);return;}
  var step=tutorialStep();
  if(matchTutorial.seen[step.key]){advanceMatchTutorial();return;}
  renderMatchTutorial();
}
function matchTutorialAction(kind,extra){
  if(!matchTutorial||!matchTutorial.active)return;
  matchTutorial.seen[kind]=true;
  var step=tutorialStep();if(!step||step.key!==kind)return;
  var goal=$('matchTutorialGoal');if(goal){goal.textContent='✓ 성공! '+(kind==='tackle'&&extra&&extra.success?'공을 정확히 빼앗았어요.':'잘했어요.');goal.classList.add('done');}
  setTimeout(function(){advanceMatchTutorial();},420);
}
function finishFirstMatchTutorial(fromMatchEnd){
  if(!matchTutorial||!matchTutorial.active){
    if(state&&!state.matchTutorialDone){state.matchTutorialDone=true;save();}
    return;
  }
  matchTutorial.active=false;matchTutorial.paused=false;clearTutorialTarget();$('matchTutorial').classList.add('hidden');
  state.matchTutorialDone=true;save();
  if(!fromMatchEnd)toast('첫 경기 튜토리얼 완료! 이제 원하는 방식으로 경기하면 돼요.');
}
function skipFirstMatchTutorial(){
  if(!matchTutorial||!matchTutorial.active)return;
  state.matchTutorialDone=true;matchTutorial.active=false;matchTutorial.paused=false;clearTutorialTarget();$('matchTutorial').classList.add('hidden');save();toast('튜토리얼을 건너뛰었습니다.');
}
function setCoachPanelOpen(open){
  var layer=$('matchLayer'),btn=$('matchCoachToggle');
  if(!layer||!btn)return;
  layer.classList.toggle('coach-open',!!open);
  btn.setAttribute('aria-expanded',open?'true':'false');
  btn.textContent=open?'전술 닫기':'전술·교체';
}
function startMatch(){
  var f=myFixture();if(!f)return;if(state.lineup.length!==5){state.lineup=autoLineup(state.roster,state.formation);save();}var unavailable=state.lineup.map(playerById).filter(function(p){return p&&p.injury&&p.injury.games>0;});if(unavailable.length){state.lineup=autoLineup(state.roster,state.formation);save();toast('부상 선수를 제외하고 선발을 다시 구성했습니다.');}
  var own=clubById(state.clubId),o=opponent(f),opp=opponentSetup(o),isHome=f.home===state.clubId,seed=fixtureSeed(f.home,f.away),homeClub=isHome?own:o,awayClub=isHome?o:own;
  var opts=isHome?{homeClub:own,homeRoster:state.roster,homeLineup:state.lineup,homeFormation:state.formation,homeTactics:clone(state.tactics),homeCoach:clone(own.coachProfile||{}),awayClub:o,awayRoster:opp.roster,awayLineup:opp.lineup,awayFormation:opp.formation,awayTactics:opp.tactics,awayCoach:opp.coach}:{homeClub:o,homeRoster:opp.roster,homeLineup:opp.lineup,homeFormation:opp.formation,homeTactics:opp.tactics,homeCoach:opp.coach,awayClub:own,awayRoster:state.roster,awayLineup:state.lineup,awayFormation:state.formation,awayTactics:clone(state.tactics),awayCoach:clone(own.coachProfile||{})};
  var firstMatchTutorial=!state.matchTutorialDone&&state.matchHistory.length===0;
  opts.formations=D.formations;opts.seed=seed;opts.userSide=isHome?0:1;opts.onEvent=matchEvent;opts.onUserAction=matchTutorialAction;opts.onFinish=function(m){setTimeout(function(){showMatchResult(m,f,isHome);},400);};match=(H&&H.create)?H.create(opts):S.create(opts);match.userSide=isHome?0:1;match.fixture=f;if(!match.isPhysicalFutsal&&broadcastRenderer)broadcastRenderer.reset(match);matchSpeed=1;resultShown=false;$('homeName').textContent=homeClub.name;$('awayName').textContent=awayClub.name;$('matchScore').textContent='0 : 0';$('matchClock').textContent="0'";$('eventLog').innerHTML='';$('matchLayer').classList.remove('hidden');setCoachPanelOpen(false);if(match.setDirectControl)match.setDirectControl(false);setSpeed(1);updateDirectControlUI();updateLiveTactic();if(firstMatchTutorial)beginFirstMatchTutorial();else{$('matchTutorial').classList.add('hidden');matchTutorial=null;}startStadiumAmbience();whistleSfx(false);cancelAnimationFrame(raf);lastFrame=performance.now();raf=requestAnimationFrame(matchLoop);sound('start');
}
function matchEvent(e){
  var quiet=e.type==='call'||e.type==='tackle_hint'||e.type==='tackle_miss'||e.type==='control';
  if(!quiet){
    var log=$('eventLog'),div=document.createElement('div');
    div.className='event-line '+(e.type==='goal'?'goal':e.type==='fact'?'fact':e.type==='coach'?'coach':e.type==='foul'?'foul':e.type==='tackle'?'tackle':'');
    div.textContent=e.minute+"' · "+e.text;log.prepend(div);
    while(log.children.length>16)log.removeChild(log.lastChild);
  }
  if(e.type==='goal'){crowdSwell(.095);sound('success');}
  else if(e.type==='save'||e.type==='block')matchSfx('save',1.12);
  else if(e.type==='shot'){matchSfx('whoosh',1.08);passThump();}
  else if(e.type==='pass'||e.type==='cross'){matchSfx('pass',1.65);passThump();}
  else if(e.type==='tackle'){matchSfx('tackle',.92);crowdSwell(.040);}
  else if(e.type==='foul'||e.type==='kickin'||e.type==='corner'||e.type==='clearance'){whistleSfx(false);crowdSwell(.038);}
  else if(e.type==='call')teammateVoice(Math.random()<.48?'패스!':'여기!');
  else if(e.type==='tackle_hint'||e.type==='tackle_miss'){if($('controlHint'))$('controlHint').textContent=e.text;if(e.type==='tackle_miss')toast(e.text);}
  else if(e.type==='sub')matchSfx('confirm',1);
  else if(e.type==='end'){whistleSfx(true);stopStadiumAmbience();}
}
function setSpeed(s){
  if(match&&match.directControl&&Number(s)>1)s=1;
  matchSpeed=s;document.querySelectorAll('.speed[data-speed]').forEach(function(b){
    var n=Number(b.dataset.speed);b.classList.toggle('active',n===s);b.disabled=!!(match&&match.directControl&&n>1);
  });
}
function showControlTutorial(){
  modalBody.innerHTML='<h2>🎮 직접 조종은 3가지만 기억해요</h2><div class="fact-box"><b>① 이동</b><br>방향키 또는 왼쪽 방향 버튼으로 움직여요. Shift/질주는 꼭 필요할 때만 써요.<br><br><b>② 공을 가졌을 때</b><br><b>S 패스</b>는 빈 동료를 자동으로 찾아 줘요. W는 앞으로 찔러 주는 스루패스, A는 크로스, <b>D는 슛</b>이에요. 좌우 방향을 누른 채 슛하면 방향을 조절할 수 있어요. 슛·패스·스루·크로스 버튼을 길게 누르면 파워가 올라가고, 떼면 공을 찹니다.<br><br><b>③ 공이 없을 때 태클</b><br>상대 공 보유자에게 가까이 가세요. 상대 둘레 표시가 <b style="color:#4ade80">초록색</b>이 되고 내 선수 위에 <b>“지금! D 태클”</b>이 뜰 때 D를 누르면 성공률이 아주 높아요. 노란색이면 조금 더 가까이 가면 돼요.<br><br><b>반칙은?</b><br>좋은 거리에서도 태클이 빗나가면 가끔 반칙이 될 수 있고, 그때는 심판 휘슬이 들려요.</div><p class="muted">직접 조종이 어렵다면 언제든 👀 관전으로 바꾸면 나머지는 AI가 계속 경기합니다.</p>';
  modal.classList.remove('hidden');
}
function updateDirectControlUI(){
  if(!match)return;
  var direct=!!match.directControl,layer=$('matchLayer'),btn=$('directControlBtn');
  layer.classList.toggle('watch-mode',!direct);
  btn.classList.toggle('active',direct);
  btn.textContent=direct?'👀 관전으로 전환':'🎮 직접 조종 켜기';
  setSpeed(matchSpeed);
  updateControlCoach();
}
function toggleDirectControl(){
  if(!match||match.finished||!match.setDirectControl)return;
  var enabled=match.setDirectControl(!match.directControl);
  if(enabled){
    setSpeed(1);
    toast(directCoachSeen?'직접 조종 ON · 초록 표시에서 D 태클!':'직접 조종 ON · 수비할 때 초록 표시가 뜨면 D 태클!');
    directCoachSeen=true;
  }else toast('관전 모드 · 선수들이 스스로 경기합니다.');
  updateDirectControlUI();
}
function updateControlCoach(){
  if(!match||!match.getControlState)return;
  var st=match.getControlState(),box=$('controlCoach'),mode=$('controlModeText'),hint=$('controlHint'),action=$('shootTackleBtn');
  if(!box||!mode||!hint||!action)return;
  box.classList.toggle('watch',!st.direct);box.classList.toggle('direct',st.direct);
  mode.textContent=st.direct?'🎮 직접 조종 · '+(st.controlledName||'선수'):'👀 관전 모드';
  hint.textContent=st.text||'';
  var meter=$('kickPowerHud'),fill=$('kickPowerFill'),percent=$('kickPowerPercent'),label=$('kickPowerLabel');
  if(meter&&fill&&percent&&label){
    var powered=!!(st.direct&&st.chargeKind),level=Math.round((st.chargeLevel||0)*100);
    meter.classList.toggle('hidden',!powered);
    if(powered){
      label.textContent=({shoot:'슈팅',pass:'패스',through:'스루패스',lob:'크로스'}[st.chargeKind]||'킥')+' 파워';
      fill.style.width=level+'%';percent.textContent=level+'%';
    }
  }
  action.classList.remove('tackle-ready','tackle-near');
  if(!st.direct){action.innerHTML='슛/태클<br>D';return;}
  if(st.hasBall){action.innerHTML='슛!<br>D';return;}
  if(st.tackleState==='sweet'||st.tackleState==='ready'){action.classList.add('tackle-ready');action.innerHTML='태클!<br>D';}
  else if(st.tackleState==='approach'||st.tackleState==='protected'){action.classList.add('tackle-near');action.innerHTML='가까이!<br>D';}
  else action.innerHTML='태클<br>D';
}
function updateLiveTactic(){
  var t=state.tactics;function group(name,key,items){return '<div class="live-group"><small>'+name+'</small><div>'+items.map(function(x){return '<button type="button" class="'+(t[key]===x[0]?'active':'')+'" data-live="'+key+':'+x[0]+'">'+x[1]+'</button>';}).join('')+'</div></div>';}
  $('liveTacticText').innerHTML=group('공격','attack',[['short','연결'],['direct','직선'],['wide','측면']])+group('폭','width',[['narrow','좁게'],['normal','보통'],['wide','넓게']])+group('압박','press',[['press','강하게'],['shape','자리']])+group('라인','line',[['high','높게'],['standard','보통'],['low','낮게']])+group('템포','tempo',[['fast','빠름'],['normal','보통'],['slow','천천히']])+group('태도','mindset',[['attack','공격'],['balanced','균형'],['defend','수비']]);
  $('liveTacticText').querySelectorAll('[data-live]').forEach(function(b){b.onclick=function(){if(!match||match.finished)return;var a=b.dataset.live.split(':');state.tactics[a[0]]=a[1];match.setTactics(match.userSide,clone(state.tactics),'user');save();matchTutorialAction('tactic',{key:a[0],value:a[1]});updateLiveTactic();toast('작전을 바로 바꿨습니다.');};});
}
function drawTacticalMatch(){
  if(!match)return;
  var canvas=$('pitch'),ctx=canvas.getContext('2d'),W=canvas.width,H=canvas.height;
  ctx.clearRect(0,0,W,H);
  ctx.fillStyle='#1f824b';ctx.fillRect(0,0,W,H);
  for(var stripe=0;stripe<10;stripe++){
    ctx.fillStyle=stripe%2===0?'rgba(255,255,255,.035)':'rgba(0,0,0,.035)';
    ctx.fillRect(stripe*(W/10),0,W/10,H);
  }
  var glow=ctx.createRadialGradient(W/2,H/2,40,W/2,H/2,W*.62);
  glow.addColorStop(0,'rgba(255,255,255,.035)');glow.addColorStop(1,'rgba(0,0,0,.08)');
  ctx.fillStyle=glow;ctx.fillRect(0,0,W,H);

  ctx.strokeStyle='rgba(240,255,246,.88)';ctx.lineWidth=4;
  ctx.strokeRect(38,35,W-76,H-70);
  ctx.beginPath();ctx.moveTo(W/2,35);ctx.lineTo(W/2,H-35);ctx.stroke();
  ctx.beginPath();ctx.arc(W/2,H/2,72,0,Math.PI*2);ctx.stroke();
  ctx.strokeRect(38,H/2-125,135,250);ctx.strokeRect(W-173,H/2-125,135,250);
  ctx.strokeRect(38,H/2-64,48,128);ctx.strokeRect(W-86,H/2-64,48,128);
  ctx.fillStyle='rgba(255,255,255,.9)';
  ctx.beginPath();ctx.arc(128,H/2,3.5,0,Math.PI*2);ctx.fill();
  ctx.beginPath();ctx.arc(W-128,H/2,3.5,0,Math.PI*2);ctx.fill();

  match.teams.forEach(function(t,side){
    t.actors.forEach(function(a){
      if(!a.trail||a.trail.length<2)return;
      for(var i=1;i<a.trail.length;i++){
        var p1=a.trail[i-1],p2=a.trail[i],alpha=(i/a.trail.length)*.30;
        var x1=38+p1.x/100*(W-76),y1=35+p1.y/100*(H-70);
        var x2=38+p2.x/100*(W-76),y2=35+p2.y/100*(H-70);
        ctx.save();ctx.globalAlpha=alpha;ctx.strokeStyle=t.club.accent||(side===0?'#5eead4':'#f9a8d4');
        ctx.lineWidth=1.5+(i/a.trail.length)*5;ctx.lineCap='round';
        ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();ctx.restore();
      }
    });
  });

  if(match.ball.trail&&match.ball.trail.length>1){
    for(var j=1;j<match.ball.trail.length;j++){
      var b1=match.ball.trail[j-1],b2=match.ball.trail[j],ba=(j/match.ball.trail.length)*.36;
      var bx1=38+b1.x/100*(W-76),by1=35+b1.y/100*(H-70);
      var bx2=38+b2.x/100*(W-76),by2=35+b2.y/100*(H-70);
      ctx.beginPath();ctx.moveTo(bx1,by1);ctx.lineTo(bx2,by2);
      ctx.strokeStyle='rgba(255,246,184,'+ba+')';ctx.lineWidth=1.5+(j/match.ball.trail.length)*4;ctx.lineCap='round';ctx.stroke();
    }
  }

  (match.passVisuals||[]).forEach(function(pv){
    var x1=38+pv.x/100*(W-76),y1=35+pv.y/100*(H-70),x2=38+pv.toX/100*(W-76),y2=35+pv.toY/100*(H-70);
    ctx.save();ctx.globalAlpha=Math.max(.08,pv.life*.72);
    ctx.strokeStyle=pv.completed?(pv.progressive?'#facc15':'#a7f3d0'):'#fb7185';
    ctx.lineWidth=pv.progressive?4:3;if(!pv.completed)ctx.setLineDash([8,7]);
    ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();ctx.restore();
  });

  (match.effects||[]).forEach(function(fx){
    var x=38+fx.x/100*(W-76),y=35+fx.y/100*(H-70),life=fx.life,r=7+(1-life)*24;
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);
    if(fx.kind==='goal'){ctx.strokeStyle='rgba(250,204,21,'+(life*.95)+')';ctx.lineWidth=6;}
    else if(fx.kind==='save'){ctx.strokeStyle='rgba(96,165,250,'+(life*.85)+')';ctx.lineWidth=4;}
    else if(fx.kind==='sub'){ctx.strokeStyle='rgba(52,211,153,'+(life*.8)+')';ctx.lineWidth=4;}
    else{ctx.strokeStyle='rgba(255,255,255,'+(life*.5)+')';ctx.lineWidth=3;}
    ctx.stroke();
  });

  match.teams.forEach(function(t,side){
    t.actors.forEach(function(a){
      var x=38+a.x/100*(W-76),y=35+a.y/100*(H-70);
      if(a.id===match.lastTouchId||a.pulse>0){
        var pulseR=19+Math.sin(performance.now()*.012)*2+a.pulse*6;
        ctx.beginPath();ctx.arc(x,y,pulseR,0,Math.PI*2);
        ctx.strokeStyle=side===0?'rgba(94,234,212,'+(.22+a.pulse*.38)+')':'rgba(249,168,212,'+(.22+a.pulse*.38)+')';
        ctx.lineWidth=3;ctx.stroke();
      }
      ctx.beginPath();ctx.fillStyle=side===0?'#f8fafc':'#111827';
      ctx.strokeStyle=t.club.accent||(side===0?'#0f172a':'#f8fafc');ctx.lineWidth=3;
      ctx.arc(x,y,15,0,Math.PI*2);ctx.fill();ctx.stroke();

      if(a.flash>0){
        ctx.beginPath();ctx.arc(x,y,17+a.flash*10,0,Math.PI*2);
        ctx.strokeStyle='rgba(255,255,255,'+(a.flash*.55)+')';ctx.lineWidth=2;ctx.stroke();
      }

      var label=a.p.name.length>5?a.p.name.slice(0,5):a.p.name;
      ctx.font='800 9px system-ui';ctx.textAlign='center';
      var tw=Math.max(28,ctx.measureText(label).width+9);
      ctx.fillStyle='rgba(5,15,27,.76)';
      ctx.beginPath();
      if(ctx.roundRect)ctx.roundRect(x-tw/2,y+18,tw,16,6);else ctx.rect(x-tw/2,y+18,tw,16);
      ctx.fill();
      ctx.fillStyle='#f8fafc';ctx.fillText(label,x,y+29);

      if(a.side===match.userSide){
        ctx.fillStyle='rgba(4,17,31,.72)';ctx.fillRect(x-16,y+37,32,4);
        ctx.fillStyle=a.energy>55?'#34d399':a.energy>35?'#facc15':'#fb7185';
        ctx.fillRect(x-16,y+37,32*a.energy/100,4);
      }
    });
  });

  var bx=38+match.ball.x/100*(W-76),by=35+match.ball.y/100*(H-70);
  ctx.save();ctx.shadowColor='rgba(255,255,255,.7)';ctx.shadowBlur=12;
  if(soccerBallImg.complete&&soccerBallImg.naturalWidth)ctx.drawImage(soccerBallImg,bx-10,by-10,20,20);
  else{ctx.beginPath();ctx.arc(bx,by,7,0,Math.PI*2);ctx.fillStyle='#fff';ctx.fill();ctx.strokeStyle='#111827';ctx.lineWidth=2;ctx.stroke();}
  ctx.restore();
}
function drawMatch(){if(!match)return;if(typeof match.render==='function'){match.render($('pitch'));return;}if(broadcastRenderer&&window.SeedFCBroadcast){broadcastRenderer.render($('pitch'),match);return;}drawTacticalMatch();}
function matchLoop(ts){
  if(!match||$('matchLayer').classList.contains('hidden'))return;
  var dt=Math.min(.05,(ts-lastFrame)/1000||0);lastFrame=ts;if(!(matchTutorial&&matchTutorial.active&&matchTutorial.paused))match.update(dt,matchSpeed);drawMatch();updateControlCoach();
  $('matchScore').textContent=match.score[0]+' : '+match.score[1];$('matchClock').textContent=Math.floor(match.minute)+"'";
  if(!match.finished)raf=requestAnimationFrame(matchLoop);
}
function quickSub(){
  if(!match||match.finished)return;
  var side=match.userSide,t=match.teams[side];
  var on=t.actors.slice().sort(function(a,b){return a.energy-b.energy;})[0];
  var ids=t.actors.map(function(a){return a.id;});
  var bench=state.roster.filter(function(p){return ids.indexOf(p.id)<0;}).sort(function(a,b){return S.playerScore(b,on.slot)-S.playerScore(a,on.slot);})[0];
  if(!bench){toast('교체할 후보가 없어요.');return;}
  if(match.substitute(side,on.id,bench)){match.userSubs=(match.userSubs||0)+1;toast(on.p.name+' → '+bench.name+' · 풋살은 자유 교체예요.');}
}
function substitutionModal(){
  if(!match||match.finished)return;
  var actors=match.getActors(match.userSide),ids=actors.map(function(a){return a.id;}),bench=state.roster.filter(function(p){return ids.indexOf(p.id)<0;});
  if(!bench.length){toast('교체할 후보가 없어요.');return;}
  var on=actors.slice().sort(function(a,b){return a.energy-b.energy;});
  modalBody.innerHTML='<h2>선수 교체</h2><p class="muted">지친 선수만이 아니라 전술에 맞춰 직접 바꿀 수 있어요. 풋살은 교체 횟수 제한 없음</p><label class="sub-label">나갈 선수<select id="subOut">'+on.map(function(a){return '<option value="'+esc(a.id)+'">'+esc(a.p.name)+' · '+a.slot+' · 체력 '+Math.round(a.energy)+'</option>';}).join('')+'</select></label><label class="sub-label">들어올 선수<select id="subIn">'+bench.map(function(p){return '<option value="'+esc(p.id)+'">'+esc(p.name)+' · '+esc(p.footballStyle||p.pos)+' · '+p.pos+'</option>';}).join('')+'</select></label><div class="action-row"><button id="doSub" class="primary">교체하기</button><button id="autoSub" class="secondary">추천 교체</button></div>';
  modal.classList.remove('hidden');
  $('doSub').onclick=function(){
    var outId=$('subOut').value,p=playerById($('subIn').value),out=actors.find(function(a){return a.id===outId;});
    if(out&&p&&match.substitute(match.userSide,outId,p)){match.userSubs=(match.userSubs||0)+1;modal.classList.add('hidden');toast(out.p.name+' → '+p.name);}
  };
  $('autoSub').onclick=function(){modal.classList.add('hidden');quickSub();};
}
function instructionModal(){
  if(!match||match.finished)return;
  var actors=match.getActors(match.userSide);
  modalBody.innerHTML='<h2>개인 지시</h2><p class="muted">한 선수의 움직임을 바로 바꿉니다. 지시는 경기 중 언제든 다시 바꿀 수 있어요.</p><label class="sub-label">선수<select id="instructionPlayer">'+actors.map(function(a){return '<option value="'+esc(a.id)+'">'+esc(a.p.name)+' · '+a.slot+' · '+esc(a.p.footballStyle||'균형형')+'</option>';}).join('')+'</select></label><div class="instruction-grid"><button data-inst="auto">자유롭게<small>원래 성향대로</small></button><button data-inst="forward">더 올라가<small>평소보다 전진</small></button><button data-inst="hold">자리 지켜<small>앞으로 덜 나감</small></button><button data-inst="pass">패스 중심<small>연결과 배급 우선</small></button><button data-inst="shoot">슛 적극적<small>기회가 나면 마무리</small></button></div>';
  modal.classList.remove('hidden');
  modalBody.querySelectorAll('[data-inst]').forEach(function(b){b.onclick=function(){
    var id=$('instructionPlayer').value,a=actors.find(function(x){return x.id===id;});
    if(match.setInstruction(match.userSide,id,b.dataset.inst)){modal.classList.add('hidden');toast((a?a.p.name:'선수')+'에게 지시했습니다.');}
  };});
}
function showMatchResult(m,f,isHome){
  if(resultShown)return;resultShown=true;if(matchTutorial&&matchTutorial.active)finishFirstMatchTutorial(true);stopStadiumAmbience();try{window.speechSynthesis&&window.speechSynthesis.cancel();}catch(e){}var hg=m.score[0],ag=m.score[1],mine=isHome?hg:ag,theirs=isHome?ag:hg,o=opponent(f),replayData=m.exportReplay?m.exportReplay():null;var receipt=document.createElement('div');receipt.className='kr-summary';var resultViewToken=window.KidscadeResultAwards?.begin(receipt);finishRound(f,hg,ag,replayData,resultViewToken);
  var verdict=mine>theirs?'승리!':mine<theirs?'아쉬운 패배':'무승부',why=state.tactics.tempo==='fast'?'빠른 템포로 기회를 늘렸지만 체력도 더 썼습니다.':state.tactics.line==='high'?'라인을 높여 상대 진영에서 오래 싸웠습니다.':state.tactics.line==='low'?'라인을 낮춰 뒷공간을 먼저 지켰습니다.':state.tactics.attack==='wide'?'측면을 넓게 쓰며 공격 길을 만들었습니다.':state.tactics.attack==='direct'?'패스 수를 줄이고 빠르게 전진했습니다.':'짧게 연결하며 빈 공간을 찾았습니다.';
  var star=null,starStats=null,best=-1;if(replayData){replayData.players.forEach(function(p){var st=replayData.stats[p.id]||{},score=Number(st.goals||0)*8+Number(st.assists||0)*5+Number(st.keyPasses||0)*1.5+Number(st.progressivePasses||0)*.35+Number(st.saves||0)*2+Number(st.touches||0)*.03;if(score>best){best=score;star=p;starStats=st;}});}
  var historyMoment='',original=null;if(star){original=sourcePlayerById(star.id);discoverHistoryPlayer(star.id);var action=Number(starStats.goals||0)?starStats.goals+'골':Number(starStats.assists||0)?starStats.assists+'도움':Number(starStats.keyPasses||0)?starStats.keyPasses+'번의 키패스':Number(starStats.progressivePasses||0)?starStats.progressivePasses+'번의 전진 패스':Number(starStats.saves||0)?starStats.saves+'번의 선방':Number(starStats.touches||0)+'번의 주요 관여';historyMoment='<div class="history-moment"><b>오늘의 역사 카드 · '+esc(star.name)+'</b><span>'+esc((original&&original.footballStyle)||star.footballStyle||'균형형')+'으로 '+esc(action)+'을 기록했습니다.</span><small>'+esc((original&&original.memory)||star.memory||'')+'</small></div>';}
  modalBody.innerHTML='<section class="kc-result kc-result-football"><span class="kr-kicker">'+esc(o.name)+'전 · '+state.round+' / '+state.schedule.length+' 경기</span><h2 class="kr-title">'+verdict+'</h2><div class="kr-scoreboard"><div><span>우리 팀</span><strong>'+mine+'</strong></div><b>:</b><div><span>상대 팀</span><strong>'+theirs+'</strong></div></div><div class="fact-box"><b>감독 메모</b><br>'+esc(why)+'</div>'+historyMoment+'<div class="action-row" style="margin-top:16px"><button id="resultHome" class="primary" type="button">감독실로</button><button id="resultAnalysis" class="secondary" type="button">📊 경기 분석</button>'+(star?'<button id="resultHistory" class="secondary" type="button">📚 역사 카드</button>':'')+'<button id="resultTrain" class="secondary" type="button">바로 훈련</button></div></section>';
  var resultPanel=modalBody.querySelector('.kc-result-football');
  resultPanel.insertBefore(receipt,resultPanel.querySelector('.action-row'));
  if(state.pyramid&&state.round===state.schedule.length){
    var summary=document.createElement('div');summary.className='kr-league-summary';summary.textContent=(state.pyramid.division===1&&rank()===1?'1부 리그 우승!':'시즌 결산 · '+leagueLabel()+' '+rank()+'위');receipt.insertBefore(summary,receipt.firstChild);
  }
  if(state.pyramid&&state.round===state.schedule.length&&window.KidscadeRank){
    if(state.rankOwner&&state.rankOwner===window.KidscadeRank.seasonOwner){
      window.KidscadeRank.submit(receipt,{
        division:state.pyramid.division,rank:rank(),
        table:rows().map(function(t){return {w:t.w,l:t.l,draw:t.d,gf:t.gf,ga:t.ga};})
      });
    }else{
      const info=document.createElement('p');
      info.textContent='정규 시즌 첫 경기부터 같은 계정으로 접속해야 랭크가 기록돼요.';
      receipt.appendChild(info);
    }
  }
  modal.classList.remove('hidden');$('resultAnalysis').onclick=function(){modal.classList.add('hidden');$('matchLayer').classList.add('hidden');match=null;openReplay(0);};$('resultHome').onclick=function(){modal.classList.add('hidden');$('matchLayer').classList.add('hidden');match=null;render('home');};$('resultTrain').onclick=function(){modal.classList.add('hidden');$('matchLayer').classList.add('hidden');match=null;render('home');trainingModal();};if($('resultHistory'))$('resultHistory').onclick=function(){historyCardModal(star.id);};
}
function help(){
  modalBody.innerHTML='<h2>풋살 히스토리그 하는 법</h2><div class="fact-box"><b>1. 그냥 지켜봐도 돼요</b><br>경기는 관전 모드로 시작합니다. 선수들이 각자 성향대로 알아서 뛰고, 감독은 전술과 교체만 바꿔도 돼요.<br><br><b>2. 내가 뛰고 싶으면 직접 조종 ON</b><br>경기 위의 <b>🎮 직접 조종 켜기</b>를 누르면 한 선수를 잡아요. 방향키 이동, Shift 질주, Q 선수 전환, S 패스, W 스루, A 크로스, D 슛/태클이에요. 슛을 누를 때 좌우 방향을 함께 누르면 조준할 수 있어요. 슛·패스 버튼을 누르고 있으면 파워가 차오르고 손을 떼면 공을 차요. 직접 조종 중에는 어려워지지 않도록 경기 속도가 1×로 고정돼요.<br><br><b>3. 태클은 초록 표시에서</b><br>공이 없을 때 상대 공 보유자에게 가까이 가세요. 노란 표시가 보이면 조금 더 접근하고, <b style="color:#4ade80">초록 표시 + “지금! D 태클”</b>이 뜨면 D를 누르세요. 너무 멀리서 누르면 태클을 낭비하지 않고 “더 가까이”라고 알려 줍니다.<br><br><b>4. 경기장 소리를 들어요</b><br>패스·슛·태클 소리, 반칙 휘슬, 관중 웅성거림과 골 장면의 함성, 동료의 “여기!”·“패스!” 호출이 경기 상황에 맞춰 나와요.<br><br><b>5. 역사 기억</b><br>한 경기에서 10명만 뛰기 때문에 이름과 활약을 반복해서 보고, 경기 후 역사 카드로 실제 내용을 다시 연결합니다.</div><p class="muted">모든 풋살 역할과 능력치는 역사적 인물의 우열을 뜻하지 않는 가상의 게임 설정입니다.</p>';
  modal.classList.remove('hidden');
}

$('newGameBtn').onclick=showClubs;
$('continueBtn').onclick=function(){state=load();if(state)enter(true);};
document.querySelectorAll('.nav-btn').forEach(function(b){b.onclick=function(){render(b.dataset.view);};});
$('helpBtn').onclick=help;
function closeModalSmart(){
  modal.classList.add('hidden');
  if(match&&match.finished){
    $('matchLayer').classList.add('hidden');
    match=null;
    render('home');
  }
}
$('modalClose').onclick=closeModalSmart;
modal.addEventListener('pointerdown',function(e){if(e.target===modal)closeModalSmart();});
document.querySelectorAll('.speed[data-speed]').forEach(function(b){b.onclick=function(){setSpeed(Number(b.dataset.speed));};});
$('directControlBtn').onclick=toggleDirectControl;
$('matchCoachToggle').onclick=function(){setCoachPanelOpen(!$('matchLayer').classList.contains('coach-open'));};
$('controlTutorialBtn').onclick=showControlTutorial;
$('matchTutorialNext').onclick=function(){var step=tutorialStep();if(step&&step.manual)advanceMatchTutorial();};
$('matchTutorialSkipStep').onclick=function(){advanceMatchTutorial();};
$('matchTutorialSkipAll').onclick=skipFirstMatchTutorial;
$('quickSubBtn').onclick=substitutionModal;
$('playerInstructionBtn').onclick=instructionModal;
$('replayClose').onclick=closeReplay;
$('replayPlay').onclick=function(){
  if(!replayCurrent)return;
  replayPlaying=!replayPlaying;updateReplayButtons();
  if(replayPlaying){if(replayFrame>=replayCurrent.frames.length-1){replayFrame=0;replayCursor=0;}$('replayRange').value=replayFrame;replayLast=performance.now();cancelAnimationFrame(replayRaf);replayRaf=requestAnimationFrame(replayLoop);}
};
$('replaySpeed').onchange=function(){replayPlaySpeed=clamp(Number(this.value)||1,.5,4);};
$('replayRange').oninput=function(){
  if(!replayCurrent)return;replayPlaying=false;replayFrame=Number(this.value)||0;replayCursor=replayFrame;updateReplayButtons();drawReplayFrame();
};
$('replayPlayer').onchange=function(){replayFocus=this.value||'all';updateReplayStats();drawReplayFrame();};
document.querySelectorAll('[data-rmode]').forEach(function(b){b.onclick=function(){
  replayMode=b.dataset.rmode;replayPlaying=false;
  if(replayMode==='heat'&&replayFocus==='all'&&replayCurrent){
    var first=replayCurrent.players.find(function(p){return p.side===replayCurrent.userSide;});
    if(first){replayFocus=first.id;$('replayPlayer').value=first.id;}
  }
  updateReplayButtons();updateReplayStats();drawReplayFrame();
};});
$('replayPitch').addEventListener('pointerdown',function(e){
  if(!replayCurrent||replayMode!=='replay')return;
  var frame=replayCurrent.frames[replayFrame];if(!frame)return;
  var rect=this.getBoundingClientRect(),mx=(e.clientX-rect.left)*this.width/rect.width,my=(e.clientY-rect.top)*this.height/rect.height;
  var best=null,bestD=34;
  frame[6].forEach(function(row){
    var x=38+row[1]/100*(1000-76),y=35+row[2]/100*(600-70),d=Math.hypot(mx-x,my-y);
    if(d<bestD){bestD=d;best=row[0];}
  });
  if(best){replayFocus=best;$('replayPlayer').value=best;updateReplayStats();drawReplayFrame();}
});
$('matchBackBtn').onclick=function(){
  if(!match||match.finished){stopStadiumAmbience();try{window.speechSynthesis&&window.speechSynthesis.cancel();}catch(e){}$('matchLayer').classList.add('hidden');match=null;return;}
  modalBody.innerHTML='<h2>경기에서 나갈까요?</h2><p class="muted">이 경기는 저장되지 않고 라운드도 진행되지 않아요.</p><div class="action-row"><button id="leaveYes" class="primary" type="button">나가기</button><button id="leaveNo" class="secondary" type="button">계속 경기</button></div>';
  modal.classList.remove('hidden');$('leaveYes').onclick=function(){cancelAnimationFrame(raf);stopStadiumAmbience();try{window.speechSynthesis&&window.speechSynthesis.cancel();}catch(e){}match=null;modal.classList.add('hidden');$('matchLayer').classList.add('hidden');};$('leaveNo').onclick=function(){modal.classList.add('hidden');};
};

state=load();
if(state){$('continueBtn').classList.remove('hidden');$('continueBtn').textContent='시즌 '+state.season+' · '+(state.round+1)+'R 이어하기';}
})();