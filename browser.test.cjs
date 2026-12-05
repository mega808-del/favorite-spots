'use strict';
const {spawn}=require('node:child_process'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),a=require('node:assert/strict');
const origin='http://localhost:8797';
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'favorite-spots-qa-'));
const chrome=spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',['--headless=new','--remote-debugging-port=0','--user-data-dir='+tmp,'--no-first-run','--disable-extensions','about:blank'],{stdio:'ignore',windowsHide:true});
const web=spawn(process.execPath,['server.cjs'],{env:{...process.env,PORT:'8797'},stdio:'ignore',windowsHide:true});
let sock;
async function retry(fn){for(let n=0;n<90;n++){try{const r=await fn();if(r)return r}catch{}await new Promise(r=>setTimeout(r,150))}throw Error('Readiness timeout')}
async function main(){
await retry(async()=>(await fetch(origin)).ok);
const port=await retry(()=>fs.readFileSync(path.join(tmp,'DevToolsActivePort'),'utf8').split('\n')[0]);
const tabs=await (await fetch('http://127.0.0.1:'+port+'/json')).json();
sock=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
await new Promise((resolve,reject)=>{sock.addEventListener('open',resolve,{once:true});sock.addEventListener('error',reject,{once:true})});
let id=0;const pending=new Map();
sock.addEventListener('message',e=>{const m=JSON.parse(e.data);if(pending.has(m.id)){const [resolve,reject]=pending.get(m.id);pending.delete(m.id);m.error?reject(m.error):resolve(m.result)}});
const c=(method,params={})=>new Promise((resolve,reject)=>{pending.set(++id,[resolve,reject]);sock.send(JSON.stringify({id,method,params}))});
const run=async(fn)=>{const r=await c('Runtime.evaluate',{expression:'('+fn.toString()+')()',awaitPromise:true,returnByValue:true,userGesture:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value};
await c('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
await c('Page.navigate',{url:origin});
await retry(()=>run(()=>!!document.querySelector('#results .empty')));
const results=await run(async()=>{
const q=s=>document.querySelector(s), click=s=>{const el=q(s);if(!el)throw Error('Missing '+s);el.click()}, input=(s,v)=>{const el=q(s);el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))};
const expect=(v,m)=>{if(!v)throw Error(m)};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const close=async()=>{click('dialog [data-action=close]');await sleep(45)};
function add(n,addr,ssid,pass){
click('header .add');input('[name=name]',n);input('[name=address]',addr);input('[name=ssid]',ssid);input('[name=wifiPass]',pass);input('[name=menLoc]','2층 오른쪽');input('[name=menPass]','0123');input('[name=womenLoc]','3층 왼쪽');input('[name=womenPass]','0042');input('[name=sharedLoc]','1층');input('[name=sharedPass]','0011');
q('#editor [name=today]').checked=false;input('[name=checked]','2025-12-03');q('#editor').requestSubmit();
}
add('그린카페','서울 테스트로 5','그린;WiFi','old:test12');await sleep(45);add('Blue Room','서울 테스트로 9','BlueGuest','blue1234');await sleep(45);
expect(q('#count').textContent==='2곳','two places saved');expect(document.body.scrollWidth<=390,'mobile overflows');
click('#index [data-val=B]');expect(q('.card h3').textContent==='Blue Room'&&q('#count').textContent==='1곳','English index');
input('#search','ㄱㄹㅋㅍ 와이파이');expect(q('.card h3').textContent==='그린카페','Hangul initial search');expect(!q('.card [data-val=address]')&&q('.card [data-val=wifi]'),'selected info only');expect(q('.card .stale').textContent==='오래된 정보','old badge');
const payloads=[];const before=QRCode.toDataURL;QRCode.toDataURL=(data,...rest)=>{payloads.push(new TextDecoder().decode(data[0].data));return before(data,...rest)};
q('#search').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));await sleep(160);expect(q('.qr')?.src.startsWith('data:image/png'),'QR generated');const img=q('.qr').src;
click('dialog [data-action=edit]');input('[name=wifiPass]','new;value999');q('#editor').requestSubmit();await sleep(160);expect(q('.qr')?.src!==img,'QR updated');expect(payloads[0].includes('old\\:test12')&&payloads[1].includes('new\\;value999'),'old and new QR payloads');expect(!q('.card .stale'),'check date renewed');
Object.defineProperty(navigator,'share',{value:async args=>window.__shared=args,configurable:true});
click('dialog [data-action=share]');expect(q('#share-preview').textContent.includes('new;value999')&&q('[value=wifi-secret]').checked,'guest passwords included by default');click('#allow-secret');expect(!q('#share-preview').textContent.includes('new;value999'),'text opt-out');click('#allow-secret');click('dialog [data-action=kakao]');await sleep(40);expect(window.__shared.text.includes('new;value999')&&!window.__shared.text.includes('서울 테스트로'),'selective native sharing');
await close();input('#search','그린카페 남자 화장실');click('.card [data-val=men]');expect(!q('[data-secret=men]').textContent&&!q('[data-secret=women]'),'default hidden and men only');click('[data-action=reveal]');expect(q('[data-secret=men]').textContent==='0123','leading zeros kept');click('dialog [data-action=edit]');input('[name=menPass]','0007');q('#editor').requestSubmit();click('[data-action=reveal]');expect(q('[data-secret=men]').textContent==='0007','toilet quick update');
await close();input('#search','그린카페 주소');click('.card [data-val=address]');expect(q('dialog a[href^="https://map.kakao.com/"]').href.includes(encodeURIComponent('서울 테스트로 5')),'map URL');expect(!!q('dialog [data-val=address][data-action=copy]'),'address copy');
await close();click('.card [data-action=edit]');input('[name=name]','새 이름');q('#editor').requestSubmit();await sleep(40);input('#search','새 이름');expect(q('.card h3').textContent==='새 이름','renamed and searchable');return 'mobile flow passed';
});
console.log(results);
await c('Emulation.setDeviceMetricsOverride',{width:1280,height:900,deviceScaleFactor:1,mobile:false});
await c('Page.reload');
await retry(()=>run(()=>document.querySelector('#count')?.textContent==='2곳'));
const desktop=await run(()=>{const saved=JSON.parse(localStorage.getItem('favorite-spots.v1'));return {fits:document.body.scrollWidth<=1280,places:saved.length,name:saved[0].name,wm:saved[0].toilets.women.pass,w:saved[0].wifi.pass,m:saved[0].toilets.men.pass}});
a.deepEqual(desktop,{fits:true,places:2,name:'새 이름',wm:'0042',w:'new;value999',m:'0007'});
console.log('desktop reload and persisted updates passed');
await retry(()=>run(()=>!!navigator.serviceWorker.controller));
const encrypted=await run(async()=>{
 const q=s=>document.querySelector(s), click=s=>q(s).click(), wait=ms=>new Promise(r=>setTimeout(r,ms));
 click('header [data-action=backup-menu]');click('dialog [data-action=backup-export]');
 const f=q('#backup-form');f.elements.password.value='browser-backup-password';f.elements.repeat.value='browser-backup-password';f.requestSubmit();
 for(let i=0;i<80&&!q('#backup-save');i++)await wait(50);
 if(!q('#backup-save'))throw Error(q('#backup-message')?.textContent||'Backup unavailable');
 const data=await (await fetch(q('#backup-save').href)).text();if(data.includes('new;value999'))throw Error('Secret leaked as text');
 return data;
});
await run(()=>localStorage.removeItem('favorite-spots.v1'));
await c('Page.reload');
await retry(()=>run(()=>document.querySelector('#count')?.textContent==='0곳'));
const restored=await c('Runtime.evaluate',{expression:'('+ (async(str)=>{
 const q=s=>document.querySelector(s), click=s=>q(s).click(), wait=ms=>new Promise(r=>setTimeout(r,ms));
 click('header [data-action=backup-menu]');click('dialog [data-action=backup-import]');
 const f=q('#backup-form'), files=new DataTransfer();files.items.add(new File([str],'backup.fspbackup',{type:'application/octet-stream'}));
 f.elements.file.files=files.files;f.elements.password.value='wrong-backup-password';f.requestSubmit();
 for(let i=0;i<80&&!q('#backup-message')?.textContent.includes('손상');i++)await wait(50);
 if(q('#count').textContent!=='0곳'||!q('#backup-message').textContent.includes('손상'))throw Error('Wrong password changed data');
 f.elements.password.value='browser-backup-password';f.requestSubmit();
 for(let i=0;i<80&&!q('[data-action=backup-merge]');i++)await wait(50);
 click('dialog [data-action=backup-merge]');await wait(75);
 const first=JSON.parse(localStorage.getItem('favorite-spots.v1'))[0];return [first.name,first.address,first.wifi.pass,first.toilets.men.pass,first.toilets.women.pass,first.toilets.shared.pass];
 }).toString()+')('+JSON.stringify(encrypted)+')',awaitPromise:true,returnByValue:true,userGesture:true});
if(restored.exceptionDetails)throw Error(restored.exceptionDetails.exception?.description||restored.exceptionDetails.text);
a.deepEqual(restored.result.value,['새 이름','서울 테스트로 5','new;value999','0007','0042','0011']);
console.log('encrypted backup exported and restored into a fresh browser storage; wrong password rejected');
const scanFlow=await run(async()=>{
 const q=s=>document.querySelector(s), click=s=>q(s).click(), wait=ms=>new Promise(r=>setTimeout(r,ms));
 const search=q('#search');search.value='새 이름 와이파이';search.dispatchEvent(new Event('input',{bubbles:true}));
 click('.card [data-val=wifi]');click('dialog [data-action=edit]');
 const f=q('#editor'), before=f.elements.wifiPass.value, canvas=document.createElement('canvas');
 async function pick(text){
  await QRCode.toCanvas(canvas,[{data:new TextEncoder().encode(text),mode:'byte'}],{width:464,margin:4});
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  const chooser=q('#wifi-photo-input'), transfer=new DataTransfer();transfer.items.add(new File([blob],'shop-qr.png',{type:'image/png'}));chooser.files=transfer.files;chooser.dispatchEvent(new Event('change',{bubbles:true}));
 }
 async function seen(word){for(let i=0;i<80;i++){if(q('#wifi-scan-status')?.textContent.includes(word))return;await wait(40)}throw Error('Expected '+word+': '+q('#wifi-scan-status')?.textContent);}
 await pick('https://example.com/menu');await seen('메뉴판');if(f.elements.wifiPass.value!==before)throw Error('Non-WiFi QR changed credentials');
 await pick('WIFI:T:WPA;S:푸른\\;카페;P:photo\\:pass123;;');await seen('채웠어요');if(f.elements.ssid.value!=='푸른;카페'||f.elements.wifiPass.value!=='photo:pass123')throw Error('Photo credentials mismatch');
 const original=document.createElement('canvas');await QRCode.toCanvas(original,'WIFI:T:WPA;S:Live Guest;P:camera1234;H:true;;',{width:464,margin:4});
 canvas.width=464;canvas.height=464;const ctxt=canvas.getContext('2d');ctxt.drawImage(original,0,0);
 const stream=canvas.captureStream(12),track=stream.getVideoTracks()[0],timer=setInterval(()=>ctxt.drawImage(original,0,0),85);
 Object.defineProperty(navigator.mediaDevices,'getUserMedia',{configurable:true,value:async req=>{if(req.audio!==false||req.video.facingMode.ideal!=='environment')throw Error('Expected rear-camera request');return stream;}});
 q('#wifi-scan-status').textContent='';
 try{click('dialog [data-action=wifi-camera]');await seen('채웠어요');}
 finally{clearInterval(timer);}
 if(track.readyState!=='ended'||f.elements.ssid.value!=='Live Guest'||f.elements.wifiPass.value!=='camera1234'||!f.elements.hidden.checked)throw Error('Camera result or cleanup incorrect');
 f.requestSubmit();
 for(let i=0;i<80&&!q('img.qr')?.naturalWidth;i++)await wait(40);
 const photo=q('img.qr');
 if(!photo)throw Error('QR not recreated after saving scanned details');
 const stored=JSON.parse(localStorage.getItem('favorite-spots.v1')).find(p=>p.name==='새 이름');
 if(stored.wifi.pass!=='camera1234'||stored.toilets.men.pass!=='0007')throw Error('QR import did not save or overwrote unrelated data');
 const qrCanvas=document.createElement('canvas');qrCanvas.width=photo.naturalWidth;qrCanvas.height=photo.naturalHeight;
 const ctx=qrCanvas.getContext('2d');ctx.drawImage(photo,0,0);const data=ctx.getImageData(0,0,qrCanvas.width,qrCanvas.height);
 const roundtrip=jsQR(data.data,data.width,data.height)?.data;
 if(!roundtrip?.includes('P:camera1234;'))throw Error('New QR does not include saved Wi-Fi details');
 return 'photo, fake live camera, credential storage, QR decode and camera shutdown passed';
});
console.log(scanFlow);
if(await run(()=>!!window.FavoriteAndroid))throw Error('Native bridge appeared in normal web app');
await c('Runtime.evaluate',{expression:require('node:fs').readFileSync('android-app/native-wifi.js','utf8')});
const nativeFlow=await run(async()=>{
 const q=s=>document.querySelector(s), click=s=>q(s).click(), wait=ms=>new Promise(r=>setTimeout(r,ms));
 const channel=new MessageChannel(), sent=[];
 channel.port1.onmessage=e=>{const req=JSON.parse(e.data);sent.push(req);if(req.type==='connect')channel.port1.postMessage(JSON.stringify({type:'wifi',id:req.id,code:'cancelled'}));};
 window.postMessage('favorite-spots-android:v1',location.origin,[channel.port2]);
 await wait(50);
 if(!FavoriteAndroid.ready)throw Error('Test bridge did not bind');
 if(q('#dialog').open)click('dialog [data-action=close]');await wait(30);
 click('header .add');const f=q('#editor');f.elements.name.value='네이티브 저장 검사';f.elements.ssid.value='Native Guest';f.elements.wifiPass.value='samplepass123';
 const connectButton=q('#editor [data-connect=yes]');
 if(!connectButton)throw Error('Native save button missing');
 f.requestSubmit(connectButton);
 for(let i=0;i<60&&q('#android-wifi-status')?.dataset.state!=='cancelled';i++)await wait(35);
 const saved=JSON.parse(localStorage.getItem('favorite-spots.v1')).find(p=>p.name==='네이티브 저장 검사');
 const first=sent.find(r=>r.type==='connect');
 if(saved?.wifi.pass!=='samplepass123'||first?.wifi.ssid!=='Native Guest'||!q('#android-wifi-status').textContent.includes('수첩 저장 완료')||q('#android-wifi-status').dataset.state!=='cancelled')
  throw Error('Cancellation did not preserve notebook record');
 channel.port1.postMessage(JSON.stringify({type:'wifi',id:first.id,code:'failed'}));await wait(60);
 if(!q('#android-wifi-status').textContent.includes('와이파이 연결 실패'))throw Error('Failure is not separated from save');
 channel.port1.postMessage(JSON.stringify({type:'wifi',id:first.id,code:'saved'}));await wait(60);
 if(!q('#android-wifi-status [data-native-verify]')||q('#android-wifi-status [data-native-verify]').hidden||!q('#android-wifi-status').textContent.includes('아직 확인'))throw Error('Settings saved must not present as connected');
 click('#android-wifi-status [data-native-verify]');await wait(60);
 if(!sent.some(r=>r.type==='verify'&&r.ssid==='Native Guest'))throw Error('Verification request missing');
 channel.port1.postMessage(JSON.stringify({type:'wifi',id:first.id,code:'connected'}));await wait(60);
 if(q('#android-wifi-status').dataset.state!=='connected')throw Error('Did not show verified connection');
 return 'Native-only save and connect: saved, cancellation, failure, unverified and confirmed states passed';
});
console.log(nativeFlow);
const sharedFlow=await run(async()=>{
 const q=s=>document.querySelector(s), click=s=>{const el=q(s);if(!el)throw Error('Missing '+s);el.click();}, wait=ms=>new Promise(r=>setTimeout(r,ms));
 const records=()=>JSON.parse(localStorage.getItem('favorite-spots.v1'));
 if(q('#dialog').open)click('dialog [data-action=close]');await wait(55);
 const p=records()[0],existing=records().length;
 let sentUrl='',sentFile;
 if(window.FavoriteAndroid){FavoriteAndroid.sharePlace=url=>{sentUrl=url;return true};FavoriteAndroid.sharePlacesFile=f=>{sentFile=f;return true};}
 const match=[...document.querySelectorAll('.card')].find(c=>c.querySelector('h3').textContent===p.name);
 match.querySelector('[data-action=share]').click();click('dialog [data-action=place-share]');
 const waitFor=async s=>{for(let i=0;i<150&&!q(s);i++)await wait(35);if(!q(s))throw Error('Missing '+s+': '+q('#place-error')?.textContent);};
 const form=q('#place-share-form');
 if(!q('#place-share-form input[name=secret][value=wifi]').checked||!form.elements.sharePassword.required)throw Error('Guest passwords not included and protected by default');
 form.requestSubmit();
 if(!q('#place-share-form'))throw Error('Link created without a separate encryption passphrase');
 const pass='sharing-browser-pass';
 form.elements.sharePassword.value=pass;form.requestSubmit();await waitFor('dialog [data-action=place-send]');click('dialog [data-action=place-send]');
 const box=FavoritePlaceShare.unpack(sentUrl).encrypted;
 if(!box||box.includes(p.wifi.pass))throw Error('Secure link exposed a Wi-Fi password');
 const guest=(await FavoriteBackup.decrypt(box,pass))[0];
 if(guest.wifi.pass!==p.wifi.pass||guest.toilets.men.pass!==p.toilets.men.pass)throw Error('Secure link missing saved guest passwords');
 click('dialog [data-action=close]');await wait(40);match.querySelector('[data-action=share]').click();click('dialog [data-action=place-share]');
 click('#place-secret-allow');if(!q('#place-share-form').elements.sharePassword.disabled)throw Error('Opt-out did not disable the passphrase field');
 q('#place-share-form').requestSubmit();click('dialog [data-action=place-send]');
 if(!FavoritePlaceShare.unpack(sentUrl).place||FavoritePlaceShare.unpack(sentUrl).place.wifi.pass)throw Error('Single share includes secrets');
 click('dialog [data-action=close]');await wait(40);click('[data-action=place-hub]');click('dialog [data-action=places-all]');
 const bulk=q('#places-all-form');
 if(!q('#places-all-form input[name=secret][value=wifi]').checked||!bulk.elements.sharePassword.required)throw Error('Bulk file must include passwords by default and require an encryption passphrase');
 bulk.elements.sharePassword.value=pass;bulk.requestSubmit();await waitFor('dialog [data-action=places-send]');click('dialog [data-action=places-send]');
 const cipher=FavoritePlaceShare.unpackFile(await sentFile.text()).encrypted;
 const back=await FavoriteBackup.decrypt(cipher,pass);
 if(back.length!==existing||back.find(row=>row.name===p.name)?.wifi.pass!==p.wifi.pass)throw Error('Encrypted bulk file missing guest passwords');
 click('dialog [data-action=close]');await wait(40);click('[data-action=place-hub]');click('dialog [data-action=places-all]');click('#place-secret-allow');
 q('#places-all-form').requestSubmit();click('dialog [data-action=places-send]');
 const without=FavoritePlaceShare.unpackFile(await sentFile.text()).places;
 if(without.length!==existing||without.some(row=>row.wifi.pass||Object.values(row.toilets).some(t=>t.pass)))throw Error('Bulk opt-out did not remove all passwords');
 const other={...p,id:'other',name:'보낸 매장',address:'서울 새 주소 35',wifi:{...p.wifi,pass:'not shared'}};
 click('dialog [data-action=close]');await wait(40);click('[data-action=place-hub]');click('dialog [data-action=place-receive]');
 const input=q('#places-file-in'), t=new DataTransfer();
 t.items.add(new File([FavoritePlaceShare.makeFile([p,other])],'favorite-spots-shared.fspshare',{type:'application/octet-stream'}));input.files=t.files;input.dispatchEvent(new Event('change',{bubbles:true}));
 for(let i=0;i<60&&!q('dialog [data-action=place-add]');i++)await wait(40);
 if(!q('#modal-body').textContent.includes('중복 1곳')||records().length!==existing)throw Error('Import saved without user approval or failed duplicate check');
 click('dialog [data-action=place-add]');await wait(40);
 if(records().length!==existing+1||!records().find(a=>a.name==='보낸 매장')||records().find(a=>a.id===p.id).wifi.pass!==p.wifi.pass)throw Error('Import overwrote existing data');
 const direct=FavoritePlaceShare.make({...other,name:'직접 연 링크'});
 location.hash=new URL(direct).hash;
 for(let i=0;i<60&&!(q('#dialog').open&&q('#modal-body').textContent.includes('직접 연 링크'));i++)await wait(40);
 if(!q('#modal-body').textContent.includes('직접 연 링크')||records().length!==existing+1)throw Error('Direct link did not preview');
 return 'single link, whole file, duplicate handling and no automatic save passed';
});
console.log(sharedFlow);




}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{sock?.close();web.kill();chrome.kill()});
