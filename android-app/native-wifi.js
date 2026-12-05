'use strict';
(function(){
 let port=null, counter=0, id='', ssid='', panel=null;
 const labels={
  opening:'안드로이드 확인창을 여는 중이에요.',
  checking:'이 네트워크에 연결됐는지 확인하는 중이에요.',
  connected:'와이파이 연결 확인',
  cancelled:'와이파이 연결 취소 · 수첩 기록은 그대로예요.',
  failed:'와이파이 연결 실패 · 비밀번호, 매장 범위 및 휴대폰 Wi-Fi 설정을 확인하세요.',
  denied:'연결 확인 권한을 허용하지 않았어요. 휴대폰 Wi-Fi 설정에서 확인하세요.',
  locationOff:'휴대폰의 위치 기능이 꺼져 있어 연결을 확인하지 못했어요. Wi-Fi 설정에서 확인하세요.',
  saved:'안드로이드에 네트워크가 등록됐어요. 실제 연결은 아직 확인하지 않았어요.',
  unsupported:'이 보안 방식은 자동 연결을 지원하지 않아요. 휴대폰 Wi-Fi 설정을 이용하세요.',
  invalid:'와이파이 이름 또는 비밀번호 형식이 맞지 않아요. 수첩에는 저장했어요.',
  unavailable:'안드로이드 연결 요청을 열 수 없었어요. 휴대폰 Wi-Fi 설정을 이용하세요.',
  fileSaved:'파일을 저장했어요.',fileError:'파일을 저장하지 못했어요.',fileCancelled:'파일 저장을 취소했어요.'
 };
 function getPanel(){
  if(panel)return panel;
  panel=document.createElement('section');panel.id='android-wifi-status';panel.setAttribute('aria-live','polite');
  panel.className='android-wifi-status';
  panel.innerHTML='<strong>수첩 저장 완료</strong><p></p><div class="actions"><button type="button" class="secondary" data-native-verify hidden>연결 상태 확인</button><button type="button" class="secondary" data-native-settings>Wi-Fi 설정</button><button type="button" class="secondary" data-native-dismiss>닫기</button></div>';
  panel.querySelector('[data-native-verify]').onclick=()=>{show('checking');post({type:'verify',id,ssid});};
  panel.querySelector('[data-native-settings]').onclick=()=>post({type:'settings'});
  panel.querySelector('[data-native-dismiss]').onclick=()=>{panel.hidden=true};
  // Keep the status inside an open dialog so controls remain accessible.
  const dialog=document.querySelector('#dialog');
  new MutationObserver(()=>{
   if(panel&&!panel.hidden)mount();
  }).observe(dialog,{attributes:true,attributeFilter:['open']});
  return panel;
 }
 function mount(){
  const dialog=document.querySelector('#dialog');
  const parent=dialog.open?dialog.querySelector('.modal'):document.querySelector('main');
  if(panel&&parent&&panel.parentElement!==parent)parent.append(panel);
 }
 function show(code){
  const box=getPanel();mount();box.hidden=false;box.dataset.state=code;
  box.querySelector('p').textContent=labels[code]||labels.unavailable;
  box.querySelector('[data-native-verify]').hidden=!['saved','denied','locationOff','failed'].includes(code);
  box.querySelector('[data-native-settings]').hidden=['opening','checking','connected','cancelled'].includes(code);
 }
 function flash(code){
  let box=document.querySelector('#android-file-status');
  if(!box){
   box=document.createElement('div');box.id='android-file-status';box.className='android-file-status';box.setAttribute('role','status');
  }
  const dialog=document.querySelector('#dialog');(dialog.open?dialog.querySelector('.modal'):document.querySelector('main')).append(box);
  box.textContent=labels[code];clearTimeout(flash.timer);flash.timer=setTimeout(()=>box.remove(),4500);
 }
 function post(body){
  try{if(!port)throw Error();port.postMessage(JSON.stringify(body));return true;}
  catch{show('unavailable');return false;}
 }
 window.FavoriteAndroid={
  get ready(){return !!port;},
  sharePlace(url){return port?post({type:'placeLink',url}):false;},
  sharePlacesFile(file){
   if(!port)return false;
   const read=new FileReader();
   read.onload=()=>post({type:'placesFile',data:String(read.result).split(',')[1]});
   read.onerror=()=>flash('fileError');read.readAsDataURL(file);return true;
  },
  connect(wifi){id=String(++counter);ssid=wifi.ssid;show('opening');post({type:'connect',id,wifi:{ssid,pass:wifi.pass,mode:wifi.mode,hidden:!!wifi.hidden}});}
 };
 window.addEventListener('message',function bind(event){
  if(event.data!=='favorite-spots-android:v1'||!event.ports?.[0]||port)return;
  port=event.ports[0];
  port.onmessage=e=>{
   let result;try{result=JSON.parse(e.data)}catch{return}
   if(result.type==='file'){flash(result.code);return}
   if(result.id===id)show(result.code);
  };
  port.start();
 });
 document.addEventListener('click',async event=>{
  const a=event.target.closest('a[download]');
  if(!a||!port||!['backup-save','qr-download','places-download'].includes(a.id)||!['blob:','data:'].some(x=>a.href.startsWith(x)))return;
  event.preventDefault();
  try{
   const file=await (await fetch(a.href)).blob();
   if(file.size>8*1024*1024)throw Error();
   const read=new FileReader();
   read.onload=()=>post({type:'file',name:a.download,data:String(read.result).split(',')[1]});
   read.onerror=()=>flash('fileError');read.readAsDataURL(file);
  }catch{flash('fileError');}
 },true);
})();
