(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.FestivalSound=api})(globalThis,function(){
'use strict';
const cues={tap:[[440,0,.08]],throw:[[330,0,.09],[490,.06,.12]],hit:[[620,0,.1],[825,.09,.15]],miss:[[294,0,.11],[220,.09,.14]],kick:[[520,0,.07],[780,.06,.11]],land:[[370,0,.08]],perfect:[[587,0,.08],[880,.07,.16]],slam:[[155,0,.08],[330,.025,.10]],flip:[[392,0,.08],[660,.065,.14]],roll:[[330,0,.06],[440,.065,.06],[550,.13,.10]],capture:[[440,0,.08],[660,.07,.08],[880,.14,.14]],win:[[392,0,.12],[523,.13,.12],[659,.26,.12],[784,.39,.28]],cup:[[392,0,.1],[523,.11,.1],[587,.22,.1],[659,.33,.1],[784,.44,.18],[1047,.63,.28]]};
const melody=[392,0,440,523,440,392,330,0,392,440,587,523,440,0,392,0];
function create(getContext){let ctx=null,master=null,enabled=true,music=false,beat=0,step=0,voices=new Set();
function unlock(){if(!enabled)return false;try{if(!ctx){ctx=getContext();if(!ctx)return false;master=ctx.createGain();master.gain.value=.75;master.connect(ctx.destination)}if(ctx.state==='suspended')ctx.resume()?.catch?.(()=>{});return true}catch{return false}}
function note(freq,offset,duration,volume,type='triangle'){if(!enabled||!ctx||ctx.state!=='running'||!master||voices.size>=24||!freq)return;try{const start=ctx.currentTime+Math.max(0,offset),osc=ctx.createOscillator(),gain=ctx.createGain();osc.type=type;osc.frequency.value=freq;gain.gain.setValueAtTime(.001,start);gain.gain.exponentialRampToValueAtTime(volume,start+.012);gain.gain.exponentialRampToValueAtTime(.001,start+duration);osc.connect(gain);gain.connect(master);voices.add(osc);osc.onended=()=>{voices.delete(osc);try{osc.disconnect();gain.disconnect()}catch{}};osc.start(start);osc.stop(start+duration+.02)}catch{}}
function silence(){for(const osc of voices){try{osc.stop()}catch{}}voices.clear();beat=0}
function configure(sfx,bgm){const next=!!sfx,nextMusic=!!bgm;if(enabled!==next||music&&!nextMusic)silence();enabled=next;music=nextMusic;if(master&&ctx)master.gain.setValueAtTime(enabled?.75:0,ctx.currentTime)}
function play(name){for(const [freq,offset,duration] of cues[name]||cues.tap)note(freq,offset,duration,name==='slam'?.065:.045,name==='slam'?'sine':'triangle')}
function tick(dt,active){if(!active||!enabled||!music||!ctx||ctx.state!=='running'){beat=0;return}beat+=Math.max(0,Math.min(.05,Number(dt)||0));if(beat<.32)return;beat-=.32;const n=melody[step++%melody.length];if(n)note(n,0,.24,.018,'sine')}
return{unlock,configure,play,tick,silence}}
return{create,cues,melody}
});
