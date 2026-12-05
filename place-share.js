'use strict';
(function(root){
 const BASE='https://mega808-del.github.io/favorite-spots/';
 const MODES=['WPA','SAE','WEP','nopass'], KEYS=['men','women','shared'], MAX=10000;
 const KIND=/^(?:cafe|food|other|x[a-z0-9]{2,12})$/, FIELD=/^f[a-z0-9]{2,12}$/;
 const clean=(v,n)=>typeof v==='string'?v.slice(0,n):'';
 const record=o=>!!o&&typeof o==='object'&&!Array.isArray(o);
 const utf=new TextEncoder(), decoder=new TextDecoder('utf-8',{fatal:true});
 const error=()=>Error('단골수첩 장소 링크를 읽을 수 없어요. 받은 링크 전체를 다시 복사하세요.');
 function sanitize(p,withPasswords=false){
   if(!record(p)||!clean(p.name,100).trim())throw error();
   const day=clean(p.checked,10);
   const mode=MODES.includes(p.wifi?.mode)?p.wifi.mode:'WPA';
   const ssid=clean(p.wifi?.ssid,64);
   const fields=[];
   for(const f of Array.isArray(p.fields)?p.fields:[]){if(fields.length>=40)break;if(!record(f)||typeof f.id!=='string'||!FIELD.test(f.id)||fields.some(x=>x.id===f.id))continue;const label=clean(f.label,20).trim(),value=clean(f.value,120).trim();if(label&&value)fields.push({id:f.id,label,value});}
   return {id:'shared-place',name:clean(p.name,100).trim(),kind:KIND.test(String(p.kind))?p.kind:'other',
     address:clean(p.address,180),checked:/^\d{4}-\d{2}-\d{2}$/.test(day)&&Number.isFinite(Date.parse(day))&&new Date(day).toISOString().slice(0,10)===day?day:'',favorite:false,
     wifi:{ssid,mode,pass:withPasswords&&ssid&&mode!=='nopass'?clean(p.wifi?.pass,128):'',hidden:!!p.wifi?.hidden},
     toilets:Object.fromEntries(KEYS.map(k=>[k,{loc:clean(p.toilets?.[k]?.loc,160),pass:withPasswords?clean(p.toilets?.[k]?.pass,64):''}])),fields};
 }
 function encode(text){
   const bytes=utf.encode(text); let str=''; for(const byte of bytes)str+=String.fromCharCode(byte);
   const en=btoa(str).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
   if(en.length>MAX)throw Error('링크로 보내기에는 정보가 너무 길어요. 위치 안내를 줄이고 다시 시도하세요.');
   return en;
 }
 function decode(en){
   if(typeof en!=='string'||en.length>MAX||!/^[A-Za-z0-9_-]+$/.test(en))throw error();
   try{return decoder.decode(Uint8Array.from(atob(en.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0)))}catch{throw error()}
 }
 function make(p){return BASE+'#place='+encode(JSON.stringify({v:1,p:sanitize(p)}))}
 function makeSecure(encrypted){return BASE+'#place-secure='+encode(encrypted)}
 function unpack(raw){
   if(typeof raw!=='string'||raw.length>MAX+1000)throw error();
   const match=raw.match(/(?:^#|https:\/\/mega808-del\.github\.io\/favorite-spots\/#)(place|place-secure)=([A-Za-z0-9_-]+)(?=$|[\s<>,.)\]])/);
   if(!match)throw error();
   const data=decode(match[2]);
   if(match[1]==='place-secure'){let box;try{box=JSON.parse(data)}catch{throw error()};if(box?.format!=='favorite-spots-encrypted-backup'||box?.version!==1)throw error();return {encrypted:data};}
   let box;try{box=JSON.parse(data)}catch{throw error()}
   if(box?.v!==1)throw error();
   return {place:sanitize(box.p)};
 }
 const norm=s=>s.normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();
 const duplicate=(a,b)=>{
   if(norm(a.name)!==norm(b.name))return false;
   if(a.address||b.address)return !!a.address&&!!b.address&&norm(a.address)===norm(b.address);
   return norm(a.wifi?.ssid||'')===norm(b.wifi?.ssid||'');
 };
 const FILE_MAX=8*1024*1024;
 function makeFile(places,encrypted){
   const file=JSON.stringify({format:'favorite-spots-place-exchange',v:1,...(encrypted?{encrypted}:{places:places.map(p=>sanitize(p))})});
   if(utf.encode(file).length>FILE_MAX)throw Error('8MB보다 큰 공유 파일은 만들 수 없어요.');
   return file;
 }
 function unpackFile(raw){
   if(typeof raw!=='string'||raw.length>FILE_MAX)throw error();
   let box;try{box=JSON.parse(raw)}catch{throw Error('단골수첩 공유 파일이 아니에요.')}
   if(box?.format!=='favorite-spots-place-exchange'||box.v!==1)throw Error('매장 공유 파일을 선택하세요. 전체 백업 파일은 백업 메뉴에서 복원할 수 있어요.');
   if(typeof box.encrypted==='string'&&box.encrypted.length<=FILE_MAX&&!Object.hasOwn(box,'places'))return {encrypted:box.encrypted};
   if(!Array.isArray(box.places)||box.places.length<1||box.places.length>5000||Object.hasOwn(box,'encrypted'))throw Error('공유 파일의 매장 목록을 읽을 수 없어요.');
   return {places:box.places.map(p=>sanitize(p))};
 }
 function diff(current,incoming){
   const result=[];
   for(const p of incoming)if(!current.some(q=>duplicate(q,p))&&!result.some(q=>duplicate(q,p)))result.push(p);
   return result;
 }
 const api={BASE,sanitize,make,makeSecure,unpack,duplicate,makeFile,unpackFile,diff,FILE_MAX};
 if(typeof module!=='undefined')module.exports=api;else root.FavoritePlaceShare=api;
})(typeof globalThis==='undefined'?this:globalThis);
