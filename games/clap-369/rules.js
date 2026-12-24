'use strict';
const Clap369 = (function rules(){
 const claps=n=>String(n).split('').filter(d=>'369'.includes(d)).length;
 const answer=n=>claps(n)?'짝!'.repeat(claps(n)):String(n);
 const correct=(n,typed,taps)=>claps(n)>0?typed===''&&taps===claps(n):taps===0&&typed===String(n);
 const next=(seat,alive)=>{for(let i=1;i<=alive.length;i++){const j=(seat+i)%alive.length;if(alive[j])return j;}return -1;};
 return {claps,answer,correct,next};
})();
if(typeof module!=='undefined')module.exports=Clap369;