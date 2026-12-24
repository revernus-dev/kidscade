// Shared V4 game adapter. Player data stays in the account/storage layer.
(function(root){
 'use strict';
 const kit=root.KidscadeAvatarV4;
 if(!kit)return;
 const cache=new Map();
 function readStoredCode(){
   try{
     const value=localStorage.getItem(kit.CODE_KEY);
     if(value&&kit.decode(value))return value;
   }catch{}
   return null;
 }
 function readCode(){return readStoredCode()||'000000000'}
 let code=readCode();
 function clear(){cache.clear();code=readCode()}
 function renderPreviewFrame(mode,time,options){
   return kit.ready?kit.frame(code,mode,time,options):'';
 }
 function preview(){return renderPreviewFrame('stand',0)}
 function frame(mode='idle',now=performance.now()){
   const name=({charge:'idle',fire:'attack',hit:'hurt',lose:'dead',win:'victory',cheer:'victory'})[mode]||mode;
   return renderPreviewFrame(name,now/1000);
 }
 // Canvas tiles avoid PNG encoding and asynchronous decoding during a draw call.
 function tile(mode='idle',step=0,outfit=code){
   if(!kit.ready)return null;
   const key=outfit+':'+mode+':'+step;
   if(cache.has(key))return cache.get(key);
   const parts=kit.decode(outfit);
   if(!parts)return null;
   const c=document.createElement('canvas');c.width=c.height=128;
   const ctx=c.getContext('2d'),scale=128/1080;
   ctx.translate((128-688*scale)/2,0);ctx.scale(scale,scale);
   kit.render(ctx,parts,kit.motionPose(mode,step),false);
   if(cache.size>=48)cache.delete(cache.keys().next().value);
   cache.set(key,c);return c;
 }
 // Physics-based games already move the actor vertically; do not add a second jump arc.
 function outfitCode(value){
   if(typeof value!=='string'||!/^(?:[01]{4}|[01]{6}|[0-9a-f]{9}|x[0-9a-n]{10})$/.test(value))return null;
   const parts=kit.decode(value);
   return parts&&kit.encode(parts)?kit.encode(parts):null;
 }
 function platformTile(mode='idle',step=0,outfit=outfitCode(readStoredCode())){
   if(!kit.ready||!outfit)return null;
   const valid=outfitCode(outfit);
   if(!valid)return null;
   const name=['idle','walk','run','jump','hurt','attack','pickup'].includes(mode)?mode:'idle';
   step=Math.max(0,Math.min(7,Math.floor(Number(step)||0)));
   const key='platform:'+valid+':'+name+':'+step;
   if(cache.has(key))return cache.get(key);
   const c=document.createElement('canvas');c.width=172;c.height=270;
   const ctx=c.getContext('2d');if(!ctx)return null;
   ctx.scale(.25,.25);
   const pose=kit.motionPose(name,step);
   pose.mirrorHead=true;
   if(name==='walk'||name==='run')pose.lean=-pose.lean;
   if(name==='jump'){pose.lift=0;pose.fold=.35;pose.drop=0;pose.raise=.4}
   kit.render(ctx,kit.decode(valid),pose,false);
   if(cache.size>=48)cache.delete(cache.keys().next().value);
   cache.set(key,c);return c;
 }
 function drawPlatform(ctx,x,foot,height,dir,mode,step,outfit){
   try{
     const tile=platformTile(mode,step,outfit);
     if(!tile)return false;
     const width=height*172/270;
     ctx.save();
     try{
       ctx.translate(x,foot);ctx.scale(dir<0?-1:1,1);
       ctx.imageSmoothingEnabled=false;
       ctx.drawImage(tile,-width/2,-height*1056/1080,width,height);
     }finally{ctx.restore()}
     return true;
   }catch{return false}
 }
 function applyImg(img,mode='idle'){
   const src=frame(mode);
   if(!img||!src)return false;
   if(img.src!==src)img.src=src;
   img.dataset.kidscadeAvatar='1';return true;
 }
 const ready=kit.init().catch(()=>false);
 root.KidscadeAvatarShop=Object.freeze({version:kit.VERSION,renderPreviewFrame,getPreviewDataURL:preview});
 root.KidscadeGameAvatar=Object.freeze({ready,frame,tile,platformTile,drawPlatform,applyImg,preview,clear,outfitCode,get outfit(){return outfitCode(readStoredCode())},isAvailable:()=>kit.ready,get code(){return code}});
 root.addEventListener('storage',e=>{if(!e.key||e.key===kit.CODE_KEY)clear()});
 document.addEventListener('kidscade:storage-changed',e=>{if(e.detail?.key===kit.CODE_KEY)clear()});
})(window);
