import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
const policy=createRequire(import.meta.url)('../app/features/avatar/avatar-achievement-rewards.js');
test('wardrobe popup shows each locked item, game and goal and closes',()=>{
 const html=fs.readFileSync(new URL('../avatar-v4.html',import.meta.url),'utf8');
 const {games}=JSON.parse(fs.readFileSync(new URL('../data/games.json',import.meta.url),'utf8'));
 const nodes={goalDialog:{showModal(){this.open=true},close(){this.open=false}},goalClose:{},goalItem:{},goalGame:{},goalText:{}};
 const groups=policy.SLOT_COUNTS.map(()=>[]);
 const explain=new Function('$','groups','policy','window',html.slice(html.indexOf("$('goalClose').onclick"),html.indexOf('let state=blank()'))+'return explain;')(id=>nodes[id],groups,policy,{parent:{KidscadeCatalog:{games}}});
 for(const r of policy.rewards){
   groups[r.slot][r.option+1]=r.label;
   explain(r.slot,r.option);
   assert.equal(nodes.goalDialog.open,true);
   assert.equal(nodes.goalItem.textContent,r.label);
   assert.equal(nodes.goalGame.textContent,games.find(g=>g.id===r.gameId).title);
   assert.equal(nodes.goalText.textContent,r.condition);
   nodes.goalClose.onclick();
   assert.equal(nodes.goalDialog.open,false);
 }
});
