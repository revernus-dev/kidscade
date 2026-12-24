#!/usr/bin/env node
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const http=require('node:http');
const cp=require('node:child_process');
const ROOT=path.resolve(__dirname,'..');
const CHROME=['/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser'].find(fs.existsSync);
if(!CHROME)throw Error('Chromium required');
const fixture='<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><main><h1>게임 화면</h1></main><script src="/app/platform/return-nudge.js"></script></html>';
const server=http.createServer((req,res)=>{
 const name=new URL(req.url,'http://127.0.0.1').pathname;
 if(name==='/'){res.writeHead(200,{'content-type':'text/html; charset=utf-8'});res.end(fixture);return;}
 if(name!=='/app/platform/return-nudge.js'){res.writeHead(404);res.end();return;}
 fs.readFile(path.join(ROOT,'app/platform/return-nudge.js'),(e,bytes)=>{
  if(e){res.writeHead(404);res.end();return;}
  res.writeHead(200,{'content-type':'text/javascript'});res.end(bytes);
 });
});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let chrome,socket,dir;
async function audit(){
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 dir=fs.mkdtempSync(path.join(os.tmpdir(),'kc-return-audit-'));
 chrome=cp.spawn(CHROME,['--headless=new','--no-sandbox','--disable-dev-shm-usage','--disable-background-networking','--remote-debugging-port=0','--remote-allow-origins=*','--user-data-dir='+dir,'about:blank'],{stdio:['ignore','ignore','pipe']});
 let wsUrl='';
 for(let i=0;i<160;i++){
  if(chrome.exitCode!==null)throw Error('Chrome exited early');
  const file=path.join(dir,'DevToolsActivePort');
  if(fs.existsSync(file))try{
   const port=Number(fs.readFileSync(file,'utf8').split(/\r?\n/)[0]);
   const targets=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();
   wsUrl=targets.find(x=>x.type==='page')?.webSocketDebuggerUrl||'';
  }catch(_){}
  if(wsUrl)break;
  await sleep(100);
 }
 assert.ok(wsUrl,'CDP missing');
 socket=new WebSocket(wsUrl);
 await new Promise((r,j)=>{socket.onopen=r;socket.onerror=j});
 let id=0;const pending=new Map(),errors=[];
 socket.onmessage=event=>{
  const m=JSON.parse(event.data);
  if(m.method==='Runtime.exceptionThrown')errors.push(m.params?.exceptionDetails?.text||'error');
  if(!m.id)return;const p=pending.get(m.id);if(!p)return;
  pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result||{});
 };
 const send=(method,params={})=>new Promise((r,j)=>{const i=++id;pending.set(i,{resolve:r,reject:j});socket.send(JSON.stringify({id:i,method,params}));});
 const evaluate=async expr=>{const r=await send('Runtime.evaluate',{expression:expr,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails).slice(0,1300));return r.result?.value;};
 const waitFor=async(expr,desc)=>{for(let i=0;i<100;i++){if(await evaluate(expr))return;await sleep(100)}throw Error('Timeout: '+desc)};
 await send('Page.enable');await send('Runtime.enable');
 await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true});
 await send('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/'});
 await waitFor("document.querySelector('h1')?.textContent==='게임 화면' && document.readyState==='complete'",'fixture loaded');
 await evaluate("document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('pageshow'))");
 assert.equal(await evaluate("!!document.querySelector('#kidscade-return-nudge,dialog,button')"),false);
 assert.deepEqual(errors,[]);
 console.log('SILENT_RETURN_PASS');
}
audit().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{try{socket?.close()}catch(_){}try{chrome?.kill()}catch(_){}try{await new Promise(r=>server.close(r))}catch(_){}try{if(dir)fs.rmSync(dir,{recursive:true,force:true})}catch(_){}});
