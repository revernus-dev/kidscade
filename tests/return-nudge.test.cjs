const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
test('returning has no mandatory sound, overlay or wait',()=>{
 const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
 assert.doesNotMatch(read('main-bootstrap.js'),/return-nudge/);
 assert.doesNotMatch(read('app/platform/return-nudge.js')+read('activity-feed.js'),/speechSynthesis|SpeechSynthesisUtterance|kidscade-return-nudge/);
});
