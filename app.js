'use strict';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const KEY='favorite-spots.v1', DAYS=30;
const INITIALS='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', SHORT='ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ', FOLD={'ㄲ':'ㄱ','ㄸ':'ㄷ','ㅃ':'ㅂ','ㅆ':'ㅅ','ㅉ':'ㅈ'};
const ORDER=[...SHORT,...'ABCDEFGHIJKLMNOPQRSTUVWXYZ','#'];
const TYPES={cafe:'카페',food:'음식점',other:'기타'}, TOILETS={men:'남자',women:'여자',shared:'공용'};
const INFO={all:'전체 정보',address:'주소',wifi:'와이파이',toilet:'화장실',men:'남자 화장실',women:'여자 화장실',shared:'공용 화장실'};
const ICON={book:'<path d="M5 3h13a2 2 0 0 1 2 2v15H6a2 2 0 0 1 0-4h14M5 3v13M9 7h7m-7 4h5"/>',plus:'<path d="M12 5v14M5 12h14"/>',search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',pin:'<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',star:'<path d="m12 3 2.8 5.6 6.2.9-4.5 4.4 1.1 6.2-5.6-2.9-5.6 2.9 1.1-6.2L3 9.5l6.2-.9Z"/>',x:'<path d="m6 6 12 12M18 6 6 18"/>',wifi:'<path d="M2 8a16 16 0 0 1 20 0M5 12a11 11 0 0 1 14 0m-11 4a6 6 0 0 1 8 0m-4 4h.01"/>',door:'<path d="M3 21h18m-15 0V4h12v17m-4-8h.01"/>',share:'<path d="M12 16V3m-4 4 4-4 4 4M5 12v8h14v-8"/>'};
const svg=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(ICON[k]||'')+'</svg>';
const icons=(r=document)=>$$('[data-icon]',r).forEach(e=>e.innerHTML=svg(e.dataset.icon));
const esc=(x='')=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const ch=c=>{const n=c?.charCodeAt(0)-44032;return n>=0&&n<11172?INITIALS[Math.floor(n/588)]:c||''};
const fold=c=>FOLD[c]||c;
const group=name=>{const c=fold(ch(String(name).trim().normalize('NFC')[0])).toUpperCase();return ORDER.includes(c)?c:'#'};
const compact=s=>String(s??'').normalize('NFC').toLowerCase().replace(/\s/g,'');
const fullInitials=s=>[...compact(s)].map(ch).join('');
const match=(s,q)=>compact(s).includes(q)||(/^[ㄱ-ㅎ]+$/.test(q)&&(fullInitials(s).includes(q)||[...fullInitials(s)].map(fold).join('').includes([...q].map(fold).join(''))));
const dateKey=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const isStale=(checked,today=dateKey())=>!checked||(Date.parse(today)-Date.parse(checked))>=DAYS*86400000;
const wifiValue=w=>{const e=s=>String(s??'').replace(/[\\;,":]/g,m=>'\\'+m);return 'WIFI:T:'+w.mode+';S:'+e(w.ssid)+';'+(w.mode==='nopass'?'':'P:'+e(w.pass)+';')+(w.hidden?'H:true;':'')+';'};
const has=(p,k)=>k==='all'||(k==='address'?!!p.address:k==='wifi'?!!p.wifi.ssid:k==='toilet'?Object.keys(TOILETS).some(t=>has(p,t)):!!(p.toilets[k]?.loc||p.toilets[k]?.pass));
const mapUrl=p=>'https://map.kakao.com/?q='+encodeURIComponent(p.address);
const aliases=[['남자화장실','men'],['여자화장실','women'],['공용화장실','shared'],['와이파이','wifi'],['화장실','toilet'],['wifi','wifi'],['qr','wifi'],['주소','address']];
function parseQuery(raw){
  const s=raw.trim().normalize('NFC').toLowerCase().replace(/(남자|여자|공용)\s+화장실/g,'$1화장실');
  const flat=compact(s);
  for(const [a,k] of aliases){
    if(flat===a)return {q:'',info:k};
    if(s.endsWith(' '+a))return {q:compact(s.slice(0,-a.length)),info:k};
    if(s.startsWith(a+' '))return {q:compact(s.slice(a.length)),info:k};
  }
  const tail=s.match(/^(.*)\s+(남자|여자|공용)\s+화장실$/);
  if(tail)return {q:compact(tail[1]),info:{남자:'men',여자:'women',공용:'shared'}[tail[2]]};
  return {q:flat,info:''};
}
const wifiSegments=w=>[{data:new TextEncoder().encode(wifiValue(w)),mode:'byte'}];
const SUGGEST_URL='https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&accept-language=ko&countrycodes=kr&limit=8';
const PLACE_TAG={station:'역',stop:'역',halt:'역',railway:'역',subway:'지하철',bus_stop:'버스',bus_station:'버스터미널',cafe:'카페',restaurant:'음식점',fast_food:'음식점',convenience:'편의점',pharmacy:'약국',hospital:'병원',clinic:'병원',bank:'은행',school:'학교',university:'학교',fuel:'주유소',marketplace:'시장',department_store:'백화점',mall:'쇼핑몰',hotel:'숙소',parking:'주차장',place:'지역',road:'도로',neighbourhood:'동네',quarter:'동네',government:'관공서',post_office:'우체국',library:'도서관',theatre:'극장',cinema:'영화관',bakery:'빵집'};
const cleanPart=s=>String(s??'').replace(/\s+/g,' ').trim();
function placeAddress(a={}){
  const road=cleanPart([a.road||a.pedestrian||a.footway||a.square||'',a.house_number||''].filter(Boolean).join(' '));
  const area=[a.province||'',a.city&&a.city!==a.province?a.city:'',a.borough||a.city_district||''].filter(Boolean).map(cleanPart);
  const local=road||cleanPart([a.suburb||a.quarter||a.neighbourhood||'',a.hamlet||''].filter(Boolean).join(' '));
  return [...area,local].filter(Boolean).join(' ').trim();
}
function placeLabel(item={}){return cleanPart(item.name)||cleanPart(String(item.display_name||'').split(',')[0])}
function normalizeSuggestions(list){
  const out=[],seen=new Set();
  for(const item of Array.isArray(list)?list:[]){
    const name=placeLabel(item);if(!name)continue;
    const fallback=cleanPart(String(item.display_name||'').split(',').filter((part,i)=>i&&!/^(대한민국|South Korea|\d{5})$/.test(part.trim())).join(' '));
    const address=placeAddress(item.address)||fallback;
    const key=name+'|'+address;if(!address||seen.has(key))continue;
    seen.add(key);
    out.push({name,address,tag:PLACE_TAG[item.type]||PLACE_TAG[item.category]||''});
    if(out.length>=6)break;
  }
  return out;
}
function blank(){return {id:'',name:'',kind:'cafe',address:'',checked:'',favorite:false,wifi:{ssid:'',pass:'',mode:'WPA',hidden:false},toilets:Object.fromEntries(Object.keys(TOILETS).map(k=>[k,{loc:'',pass:''}]))}}
if(typeof module!=='undefined')module.exports={group,match,parseQuery,wifiValue,wifiSegments,blank,has,isStale,mapUrl,placeAddress,normalizeSuggestions};
if(typeof document!=='undefined'){
let places=[], loadFailed=false;
try{const saved=localStorage.getItem(KEY);if(saved){places=JSON.parse(saved);if(!Array.isArray(places))throw Error('저장 형식');}}catch{places=[];loadFailed=true;}
const dialog=$('#dialog'), body=$('#modal-body'), toast=$('#toast'), search=$('#search');
let category='all', info='all', filterLetter='', favorites=false, state={}, toastTimer, qrTask=0;
const btn=(label,action,opts={})=>'<button type="button" class="'+(opts.cls||'')+'" data-action="'+action+'"'+(opts.val?' data-val="'+esc(opts.val)+'"':'')+(opts.id?' data-id="'+esc(opts.id)+'"':'')+(opts.pressed!==undefined?' aria-pressed="'+opts.pressed+'"':'')+(opts.disabled?' disabled':'')+'>'+(opts.icon?'<i data-icon="'+opts.icon+'"></i> ':'')+esc(label)+'</button>';
function announce(msg){clearTimeout(toastTimer);(dialog.open?$('.modal',dialog):document.body).append(toast);toast.textContent=msg;toastTimer=setTimeout(()=>{toast.textContent=''},3600)}
function persist(next){try{if(loadFailed)throw Error();localStorage.setItem(KEY,JSON.stringify(next));places=next;render();return true}catch{announce('브라우저에 저장하지 못했어요. 저장 권한과 남은 공간을 확인하세요. 기존 정보는 덮어쓰지 않았어요.');return false}}
function fresh(p){return p.checked?(isStale(p.checked)?'오래된 정보':'최근 확인'):'확인일 없음'}
function byId(id){return places.find(p=>p.id===id)}
const select=(label,a,v,b)=>btn(label,a,{val:v,pressed:b,cls:'filter'+(b?' selected':'')});
function render(){
  const parsed=parseQuery(search.value), selected=parsed.info||info;
  $('#infoFilters').innerHTML=Object.entries(INFO).filter(([k])=>!Object.hasOwn(TOILETS,k)||k===selected).map(([k,n])=>select(n,'info-filter',k,k===selected)).join('');
  $('#categoryFilters').innerHTML=Object.entries({all:'전체',...TYPES}).map(([k,n])=>select(n,'category',k,k===category)).join('');
  $('#favorites').setAttribute('aria-pressed',favorites);
  const result=places.filter(p=>(category==='all'||p.kind===category)&&(!favorites||p.favorite)&&has(p,selected)&&(!parsed.q||[p.name,p.address,p.wifi.ssid,...Object.values(p.toilets).map(t=>t.loc)].some(s=>match(s,parsed.q))))
    .sort((a,b)=>ORDER.indexOf(group(a.name))-ORDER.indexOf(group(b.name))||a.name.localeCompare(b.name,'ko',{numeric:true,sensitivity:'base'}));
  const active=new Set(result.map(p=>group(p.name)));
  if(filterLetter&&!active.has(filterLetter))filterLetter='';
  $('#index').innerHTML=[btn('전체','index',{val:'all',pressed:!filterLetter,cls:!filterLetter?'selected':''}),...ORDER.map(k=>btn(k,'index',{val:k,pressed:k===filterLetter,cls:k===filterLetter?'selected':'',disabled:!active.has(k)}))].join('');
  const out=result.filter(p=>!filterLetter||group(p.name)===filterLetter);
  $('#count').textContent=out.length+'곳';
  const results=$('#results');
  if(!out.length){results.innerHTML='<div class="empty"><strong>'+(places.length?'조건에 맞는 장소가 없어요.':'아직 저장한 장소가 없어요.')+'</strong><p>'+(places.length?'검색어를 바꾸거나 필터를 풀고 다시 찾아보세요.':'자주 가는 카페나 음식점부터 기록해 보세요.')+'</p>'+btn(places.length?'필터 초기화':'첫 장소 추가',places.length?'reset':'add',{cls:'primary',icon:places.length?null:'plus'})+'</div>';icons(results);return}
  const groups=Map.groupBy?Map.groupBy(out,p=>group(p.name)):out.reduce((m,p)=>{const k=group(p.name);if(!m.has(k))m.set(k,[]);m.get(k).push(p);return m},new Map());
  results.innerHTML=[...groups].map(([k,items])=>'<section aria-label="'+k+' 장소"><h3 class="group-title">'+k+'</h3><div class="cards">'+items.map(p=>card(p,selected)).join('')+'</div></section>').join('');
  icons(results);
}
function card(p,selection){
  const quick=[['address','주소','pin'],['wifi','와이파이 QR','wifi'],['toilet','화장실','door']];
  const actions=selection==='all'?quick:[quick.find(x=>x[0]===selection)||[selection,INFO[selection],'door']];
  return '<article class="card"><div class="card-top"><div><span class="tag">'+esc(TYPES[p.kind]||'기타')+'</span> <span class="tag '+(isStale(p.checked)?'stale':'')+'">'+fresh(p)+'</span><h3>'+esc(p.name)+'</h3><p>마지막 확인: '+esc(p.checked||'기록 없음')+'</p></div>'+btn(p.favorite?'★':'☆','favorite',{id:p.id,cls:'icon-button',pressed:p.favorite}).replace(' type="button"',' type="button" aria-label="즐겨찾기"')+'</div><div class="actions">'+actions.filter(([k])=>has(p,k)).map(([k,n,i])=>btn(n,'quick',{id:p.id,val:k,icon:i,cls:selection!=='all'?'selected':''})).join('')+btn('수정','edit',{id:p.id,cls:'secondary'})+btn('공유','share',{id:p.id,icon:'share',cls:'secondary'})+'</div></article>';
}
function modal(title,html,newState){stopWifiScan();resetSuggest();++qrTask;toast.textContent='';state=newState;$('#modal-title').textContent=title;body.innerHTML=html;icons(dialog);dialog.scrollTop=0;if(!dialog.open)dialog.showModal()}
function textField(name,label,value='',opts={}){return '<label class="field '+(opts.full?'full':'')+'">'+label+'<input name="'+name+'" type="'+(opts.type||'text')+'" value="'+esc(value)+'" maxlength="'+(opts.max||180)+'" '+(opts.required?'required ':'')+(opts.type==='password'?'autocomplete="new-password" spellcheck="false" ':'')+(opts.type==='date'?'max="'+dateKey()+'" ':'')+'></label>'}
function comboField(name,label,value='',opts={}){
  const id=name+'-input',list=name+'-suggest';
  return '<div class="field combo-field'+(opts.full?' full':'')+'"><label for="'+id+'">'+label+'</label><div class="combo-row"><input id="'+id+'" name="'+name+'" type="text" value="'+esc(value)+'" maxlength="'+(opts.max||180)+'" '+(opts.required?'required ':'')+'autocomplete="off" spellcheck="false" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="'+list+'">'+(opts.find?'<button type="button" class="secondary addr-find" data-action="addr-find">주소 찾기</button>':'')+'</div><div class="suggest" id="'+list+'" role="listbox" aria-label="'+esc(label)+' 후보" hidden></div>'+(opts.find?'<p class="suggest-note" id="addr-note" role="status" hidden></p><div class="postcode" id="postcode-wrap" hidden><div class="postcode-head"><strong>주소 찾기</strong><button type="button" class="secondary" data-action="addr-find-close">닫기</button></div><div id="postcode-layer"></div></div>':'')+'</div>';
}
const suggest={timer:0,ticket:0,controller:null,items:[],active:-1,box:null,input:null,cache:new Map(),lastAt:0};
function resetSuggest(){clearTimeout(suggest.timer);suggest.controller?.abort();suggest.controller=null;suggest.items=[];suggest.active=-1;suggest.box=null;suggest.input=null}
function hideSuggest(){
  if(suggest.box){suggest.box.hidden=true;suggest.box.innerHTML=''}
  if(suggest.input)suggest.input.setAttribute('aria-expanded','false');
  suggest.items=[];suggest.active=-1;suggest.box=null;suggest.input=null;
}
function setAddrNote(message){const note=$('#addr-note',body);if(!note)return;note.hidden=!message;note.textContent=message||''}
function showSuggest(input,box,items){
  suggest.items=items;suggest.active=-1;suggest.box=box;suggest.input=input;
  if(!items.length){box.hidden=true;input.setAttribute('aria-expanded','false');if(input.name==='address')setAddrNote('연관 주소를 찾지 못했어요. 입력한 주소를 그대로 저장할 수 있어요.');return}
  setAddrNote('');
  box.innerHTML=items.map((item,i)=>'<button type="button" class="suggest-item" role="option" id="'+input.name+'-opt-'+i+'" data-index="'+i+'" aria-selected="false"><strong>'+esc(item.name)+'</strong><span>'+(item.tag?'<em>'+esc(item.tag)+'</em> ':'')+esc(item.address)+'</span></button>').join('')+'<button type="button" class="suggest-item suggest-manual" data-manual="1"><strong>직접 입력으로 계속하기</strong><span>입력한 내용을 그대로 주소로 저장해요.</span></button>';
  box.hidden=false;input.setAttribute('aria-expanded','true');
}
function applySuggestion(input,item){
  const form=$('#editor');if(!form||!item)return;
  if(input.name==='name'){
    input.value=item.name;
    if(!form.elements.address.value.trim()&&item.address)form.elements.address.value=item.address;
  }else{
    input.value=item.address;
    if(!form.elements.name.value.trim()&&item.name)form.elements.name.value=item.name;
  }
  hideSuggest();setAddrNote('');
}
async function runSuggest(input,box,query){
  const ticket=++suggest.ticket;
  suggest.controller?.abort();
  const controller=new AbortController();suggest.controller=controller;
  const gap=suggest.lastAt+900-Date.now();
  if(gap>0)await new Promise(resolve=>setTimeout(resolve,gap));
  if(ticket!==suggest.ticket)return;
  suggest.lastAt=Date.now();
  const key=query.toLowerCase();
  let items=suggest.cache.get(key);
  if(!items){
    try{
      const response=await fetch(SUGGEST_URL+'&q='+encodeURIComponent(query),{signal:controller.signal,headers:{Accept:'application/json'}});
      if(!response.ok)throw Error('HTTP '+response.status);
      items=normalizeSuggestions(await response.json());
    }catch(error){
      if(error.name==='AbortError'||ticket!==suggest.ticket)return;
      hideSuggest();
      if(input.name==='address'&&dialog.open&&$('#editor'))setAddrNote('연관 주소를 불러오지 못했어요. 직접 입력한 주소로 저장할 수 있어요.');
      return;
    }
    suggest.cache.set(key,items);
    if(suggest.cache.size>24)suggest.cache.delete(suggest.cache.keys().next().value);
  }
  if(ticket!==suggest.ticket||!dialog.open||!body.contains(input))return;
  showSuggest(input,box,items);
}
function suggestKey(e,input,box){
  if(box.hidden||!suggest.items.length)return;
  const options=$$('[role="option"]',box);
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
    e.preventDefault();
    suggest.active=e.key==='ArrowDown'?Math.min(options.length-1,suggest.active+1):Math.max(0,suggest.active-1);
    options.forEach((option,i)=>{option.setAttribute('aria-selected',String(i===suggest.active));if(e.key==='ArrowDown'&&i===suggest.active)option.scrollIntoView({block:'nearest'})});
    return;
  }
  if(e.key==='Enter'&&suggest.active>=0){e.preventDefault();applySuggestion(input,suggest.items[suggest.active]);return}
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();hideSuggest();return}
}
function wireSuggest(){
  const form=$('#editor');if(!form)return;
  for(const input of $$('input[role="combobox"]',form)){
    const box=$('#'+input.getAttribute('aria-controls'),form);
    if(!box)continue;
    input.addEventListener('input',()=>{
      clearTimeout(suggest.timer);
      const query=input.value.trim();
      setAddrNote('');
      if(query.length<2){hideSuggest();return}
      suggest.timer=setTimeout(()=>runSuggest(input,box,query),300);
    });
    input.addEventListener('keydown',e=>suggestKey(e,input,box));
    input.addEventListener('blur',()=>setTimeout(()=>{if(!box.contains(document.activeElement))hideSuggest()},140));
    box.addEventListener('mousedown',e=>e.preventDefault());
    box.addEventListener('click',e=>{
      if(e.target.closest('[data-manual]')){hideSuggest();input.focus();return}
      const option=e.target.closest('[data-index]');
      if(option)applySuggestion(input,suggest.items[Number(option.dataset.index)]);
    });
  }
}
const POSTCODE_SCRIPT='https://t1.kakaocdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js';
let postcodeLoader=null;
function loadPostcode(){
  if(window.daum?.Postcode)return Promise.resolve(window.daum.Postcode);
  if(postcodeLoader)return postcodeLoader;
  postcodeLoader=new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src=POSTCODE_SCRIPT;script.async=true;
    script.onload=()=>window.daum?.Postcode?resolve(window.daum.Postcode):reject(Error('주소 찾기를 불러오지 못했어요.'));
    script.onerror=()=>reject(Error('주소 찾기를 불러오지 못했어요.'));
    document.head.append(script);
  }).catch(error=>{postcodeLoader=null;throw error});
  return postcodeLoader;
}
function closePostcode(){const wrap=$('#postcode-wrap',body);if(wrap)wrap.hidden=true;const layer=$('#postcode-layer',body);if(layer)layer.innerHTML=''}
async function openPostcode(){
  const wrap=$('#postcode-wrap',body),layer=$('#postcode-layer',body),form=$('#editor');
  if(!wrap||!layer||!form)return;
  wrap.hidden=false;
  layer.innerHTML='<p class="subtle">주소 찾기를 불러오는 중이에요.</p>';
  wrap.scrollIntoView({block:'nearest'});
  try{
    const Postcode=await loadPostcode();
    if(!dialog.open||form!==$('#editor'))return;
    layer.innerHTML='';
    new Postcode({
      width:'100%',height:'420px',
      oncomplete:data=>{
        if(form!==$('#editor'))return;
        const road=String(data.roadAddress||data.jibunAddress||data.address||'').trim(),building=String(data.buildingName||'').trim();
        form.elements.address.value=road&&building&&!road.includes(building)?road+' ('+building+')':road;
        if(!form.elements.name.value.trim()&&building)form.elements.name.value=building;
        hideSuggest();closePostcode();
        announce(road?'주소를 채웠어요. 나머지 정보를 확인하고 저장하세요.':'주소를 받지 못했어요. 직접 입력하세요.');
      }
    }).embed(layer);
  }catch(error){
    layer.innerHTML='<p class="subtle">'+esc(error.message||'주소 찾기를 열지 못했어요.')+' 주소를 직접 입력해도 저장할 수 있어요.</p>';
  }
}
const scan={ticket:0,stream:null,timer:0};
function stopWifiScan(){
  ++scan.ticket;clearTimeout(scan.timer);scan.timer=0;
  scan.stream?.getTracks().forEach(track=>track.stop());scan.stream=null;
  const preview=$('#wifi-camera',body);
  if(preview){preview.srcObject=null;preview.hidden=true}
  const stopper=$('#wifi-camera-stop',body);
  if(stopper)stopper.hidden=true;
}
function wifiScanNotice(message){const box=$('#wifi-scan-status',body);if(box)box.textContent=message}
function applyWifiQR(w,form){
  if(!dialog.open||form!==$('#editor'))return;
  stopWifiScan();
  form.elements.ssid.value=w.ssid;form.elements.mode.value=w.mode;
  form.elements.wifiPass.value=w.pass;form.elements.hidden.checked=w.hidden;form.elements.today.checked=true;
  fixMode();
  wifiScanNotice('와이파이 정보를 채웠어요. 네트워크 이름을 확인하고 저장을 누르세요.');
}
async function startWifiScan(){
  const form=$('#editor'),video=$('#wifi-camera',body);
  if(!form||!video)return;
  stopWifiScan();
  if(!navigator.mediaDevices?.getUserMedia){wifiScanNotice('카메라를 열 수 없어요. Chrome으로 앱을 열거나 QR 사진을 선택하세요.');return;}
  const ticket=scan.ticket;
  const valid=()=>ticket===scan.ticket&&dialog.open&&form===$('#editor');
  $('#wifi-camera-stop',body).hidden=false;
  wifiScanNotice('카메라 권한을 허용한 뒤 와이파이 QR을 화면 중앙에 맞추세요.');
  try{
    const stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}}});
    if(!valid()){stream.getTracks().forEach(t=>t.stop());return;}
    scan.stream=stream;video.srcObject=stream;video.hidden=false;
    await video.play();
    if(!valid())return;
    const canvas=document.createElement('canvas'),start=performance.now();
    let rejected='',frame=0;
    const loop=()=>{
      if(!valid())return;
      if(performance.now()-start>60000){stopWifiScan();wifiScanNotice('1분 동안 QR을 읽지 못해 카메라를 껐어요. 다시 스캔하거나 QR 사진을 선택하세요.');return}
      try{
        const value=FavoriteWifiQR.decode(canvas,video,{longEdge:850,inverted:++frame%5===0});
        if(value&&value!==rejected){
          try{applyWifiQR(FavoriteWifiQR.parse(value),form);return;}
          catch(error){rejected=value;wifiScanNotice(error.message+' 다른 QR을 비추거나 사진을 선택하세요.')}
        }
      }catch(error){stopWifiScan();wifiScanNotice(error.message||'QR을 읽지 못했어요.');return}
      scan.timer=setTimeout(loop,220);
    };
    loop();
  }catch(error){
    if(!valid())return;
    stopWifiScan();
    const denied=['NotAllowedError','PermissionDeniedError','SecurityError'].includes(error.name);
    wifiScanNotice(denied?'카메라 권한이 꺼져 있어요. 브라우저에서 권한을 허용하거나 QR 사진을 선택하세요.':'이 기기에서 카메라를 열지 못했어요. QR 사진을 선택하세요.');
  }
}
async function scanWifiPhoto(input){
  const file=input.files[0],form=$('#editor');
  input.value='';
  if(!file||!form)return;
  stopWifiScan();const ticket=scan.ticket;
  wifiScanNotice('사진에서 와이파이 QR을 찾고 있어요.');
  try{
    const result=await FavoriteWifiQR.photo(file);
    if(scan.ticket===ticket)applyWifiQR(result,form);
  }catch(error){
    if(scan.ticket===ticket&&dialog.open&&form===$('#editor'))wifiScanNotice(error.message||'사진에서 QR을 읽지 못했어요.');
  }
}
function wifiScanControls(){
  return '<div class="wifi-scan full"><div class="actions">'+btn('카메라로 QR 스캔','wifi-camera',{icon:'wifi',cls:'secondary'})+btn('QR 사진 불러오기','wifi-photo',{cls:'secondary'})+'<button type="button" class="secondary" id="wifi-camera-stop" data-action="wifi-camera-stop" hidden>카메라 끄기</button></div><input type="file" id="wifi-photo-input" accept="image/*" hidden><video id="wifi-camera" class="wifi-camera" autoplay playsinline muted aria-label="와이파이 QR 카메라 미리보기" hidden></video><p class="subtle" id="wifi-scan-status" role="status">매장 연결용 QR을 읽으면 이름과 비밀번호를 채워요. 사진은 이 기기에서만 처리합니다.</p></div>';
}

function wifiFields(p){return '<div class="form-grid">'+textField('ssid','네트워크 이름 (SSID)',p.wifi.ssid,{full:true,max:64})+'<label class="field">보안 방식<select name="mode">'+Object.entries({WPA:'WPA / WPA2 개인용',SAE:'WPA3 개인용',WEP:'WEP',nopass:'비밀번호 없음'}).map(([v,n])=>'<option value="'+v+'"'+(p.wifi.mode===v?' selected':'')+'>'+n+'</option>').join('')+'</select></label>'+textField('wifiPass','와이파이 비밀번호',p.wifi.pass,{type:'password',max:128})+'<label class="subtle full"><input type="checkbox" name="hidden"'+(p.wifi.hidden?' checked':'')+'> 숨겨진 네트워크</label>'+wifiScanControls()+'</div>'}
function toiletFields(p,keys=Object.keys(TOILETS)){return keys.map(t=>'<div class="toilet-form"><h3>'+TOILETS[t]+' 화장실</h3><div class="form-grid">'+textField(t+'Loc','위치 안내',p.toilets[t].loc,{max:160})+textField(t+'Pass','비밀번호',p.toilets[t].pass,{type:'password',max:64})+'</div></div>').join('')}
function editor(p=blank(),part='all'){
  const main=part==='all';
  let fields=main?'<div class="form-grid">'+comboField('name','상호명 *',p.name,{full:true,required:true,max:100})+'<label class="field">장소 유형<select name="kind">'+Object.entries(TYPES).map(([v,n])=>'<option value="'+v+'"'+(p.kind===v?' selected':'')+'>'+n+'</option>').join('')+'</select></label>'+textField('checked','마지막 확인일',p.checked,{type:'date'})+comboField('address','주소',p.address,{full:true,find:true})+'</div>':'';
  if(main||part==='wifi')fields+='<fieldset><legend>와이파이</legend>'+wifiFields(p)+'</fieldset>';
  if(main||part==='toilet'||Object.hasOwn(TOILETS,part))fields+='<fieldset><legend>화장실</legend>'+toiletFields(p,Object.hasOwn(TOILETS,part)?[part]:undefined)+'</fieldset>';
  modal(main?(p.id?'장소 정보 수정':'장소 추가'):INFO[part]+' 수정','<form id="editor">'+fields+'<label class="subtle"><input type="checkbox" name="today"'+(!p.id||!main?' checked':'')+'> 마지막 확인일을 오늘로 갱신</label><p class="error" id="form-error" role="alert" hidden></p><div class="actions"><button type="submit" class="primary">저장</button>'+(window.FavoriteAndroid&&(main||part==='wifi')?'<button type="submit" class="secondary" data-connect="yes">저장하고 연결</button>':'')+btn('취소','back',{cls:'secondary'})+(p.id&&main?btn('장소 삭제','remove',{cls:'danger'}):'')+'</div></form>',{view:'editor',id:p.id,part});fixMode();if(main)wireSuggest();
}
function fixMode(){const f=$('#editor');if(!f?.elements.mode)return;f.elements.wifiPass.disabled=f.elements.mode.value==='nopass'}
function saveForm(f,connect=false){
  const p=structuredClone(byId(state.id)||blank()), part=state.part, main=part==='all', was=!!p.id, values=new FormData(f);
  const v=k=>String(values.get(k)??''); const trimmed=k=>v(k).trim();
  const err=msg=>{const x=$('#form-error');x.hidden=false;x.textContent=msg};
  if(main){p.name=trimmed('name');if(!p.name){err('상호명을 입력하세요.');f.elements.name.focus();return}p.kind=v('kind');p.address=trimmed('address');p.checked=v('checked');}
  if(main||part==='wifi'){
    p.wifi={ssid:trimmed('ssid')?v('ssid'):'',pass:v('mode')==='nopass'?'':v('wifiPass'),mode:v('mode'),hidden:values.has('hidden')};
    if(p.wifi.pass&&!p.wifi.ssid){err('와이파이 비밀번호를 저장하려면 네트워크 이름도 입력하세요.');f.elements.ssid.focus();return}
  }
  if(main||part==='toilet'||Object.hasOwn(TOILETS,part)){
    for(const t of Object.keys(TOILETS))if(main||part==='toilet'||t===part)p.toilets[t]={loc:trimmed(t+'Loc'),pass:v(t+'Pass')};
  }
  if(values.has('today'))p.checked=dateKey();
  if(!p.id)p.id=self.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
  if(!persist(was?places.map(x=>x.id===p.id?p:x):[...places,p]))return;
  if(connect&&window.FavoriteAndroid){dialog.close();window.FavoriteAndroid.connect(p.wifi);return;}
  if(!main&&has(p,part))quick(p,part);else dialog.close();announce(was?'수정 내용을 저장했어요.':'장소를 저장했어요.');
}
const mini=(p,n)=>'<p class="subtle">'+esc(p.name)+' · 마지막 확인 '+esc(p.checked||'기록 없음')+(isStale(p.checked)&&p.checked?' · 오래된 정보':'')+(n?' · '+esc(n):'')+'</p>';
function secretHtml(key){return '<div class="actions">'+btn('비밀번호 보기','reveal',{val:key,cls:'secondary'})+'<span data-secret="'+key+'" hidden></span></div>'}
function quick(p,k){
  let html=mini(p), title=INFO[k];
  if(k==='address')html+='<div class="info-panel"><p>'+esc(p.address)+'</p><div class="actions">'+btn('주소 복사','copy',{val:'address',cls:'primary'})+'<a class="button secondary" href="'+esc(mapUrl(p))+'" target="_blank" rel="noopener noreferrer">카카오맵 열기 ↗</a></div></div>';
  if(k==='wifi')html+='<div class="info-panel"><strong>네트워크 이름</strong><p>'+esc(p.wifi.ssid)+'</p><div class="actions">'+btn('이름 복사','copy',{val:'ssid',cls:'secondary'})+(p.wifi.pass?btn('비밀번호 복사','copy',{val:'wifi-pass',cls:'secondary'}):'')+'</div>'+(p.wifi.pass?secretHtml('wifi'):'')+'<section id="qr-area" aria-label="와이파이 연결 QR">'+(p.wifi.mode!=='nopass'&&!p.wifi.pass?'<p class="subtle">비밀번호를 입력하면 연결 QR을 만들 수 있어요.</p>':'<p class="subtle">연결 QR을 만드는 중이에요.</p>')+'</section></div>';
  if(k==='toilet'||Object.hasOwn(TOILETS,k)){
    for(const t of k==='toilet'?Object.keys(TOILETS):[k]){
      const d=p.toilets[t];
      html+='<div class="info-panel"><strong>'+TOILETS[t]+' 화장실</strong><p>'+esc(d.loc||'위치 안내 없음')+'</p>'+(d.pass?secretHtml(t):'<p class="subtle">저장한 비밀번호 없음</p>')+'</div>';
    }
  }
  html+='<div class="actions">'+btn(k==='address'?'장소 정보 수정':k==='wifi'?'와이파이 수정':'화장실 정보 수정','edit',{id:p.id,val:k==='address'?'all':k,cls:'secondary'})+btn('오늘 확인','checked',{id:p.id,cls:'secondary'})+btn('이 정보 공유','share',{id:p.id,val:k,cls:'secondary',icon:'share'})+'</div>';
  modal(title,html,{id:p.id,part:k,view:'quick'});
  if(k==='wifi'&&(p.wifi.mode==='nopass'||p.wifi.pass))showQR(p,qrTask);
}
async function showQR(p,task){
  try{
    const url=await QRCode.toDataURL(wifiSegments(p.wifi),{width:304,margin:4,errorCorrectionLevel:'M'});
    if(task!==qrTask||!dialog.open)return;
    const area=$('#qr-area');area.innerHTML='<img class="qr" width="304" height="304" alt="와이파이 연결 QR 코드"><p class="subtle">다른 휴대폰의 카메라로 스캔하세요. 이 QR에는 접속 정보가 들어 있어요.</p><div class="actions">'+btn('QR 이미지 공유','qr-share',{cls:'secondary'})+'<a class="button secondary" id="qr-download" download="wifi-qr.png">PNG 저장</a></div>';
    area.querySelector('img').src=url;$('#qr-download').href=url;state.qr=url;
  }catch{if(task===qrTask&&dialog.open)$('#qr-area').textContent='QR을 만들지 못했어요. 네트워크 이름과 비밀번호를 확인하세요.'}
}
function shareOptions(p,k){
  const keys=k==='all'?['address','wifi',...Object.keys(TOILETS)]:k==='toilet'?Object.keys(TOILETS):[k], rows=[];
  for(const key of keys){
    if(!has(p,key))continue;
    const check=(v,label,on=false,secret=false)=>'<label><input type="checkbox" value="'+v+'"'+(on?' checked':'')+(secret?' data-private':'')+'>'+label+'</label>';
    if(key==='address')rows.push(check('address','주소와 지도 링크',true));
    if(key==='wifi'){rows.push(check('wifi','와이파이 이름',true));if(p.wifi.pass)rows.push(check('wifi-secret','와이파이 비밀번호',true,true));}
    if(Object.hasOwn(TOILETS,key)){if(p.toilets[key].loc)rows.push(check(key,INFO[key]+' 위치',true));if(p.toilets[key].pass)rows.push(check(key+'-secret',INFO[key]+' 비밀번호',true,true));}
  }
  return rows;
}
function shareView(p,k='all'){
  const rows=shareOptions(p,k);
  modal('공유할 정보 선택',mini(p)+'<div class="checks"><label><input type="checkbox" id="share-date" checked>마지막 확인일</label>'+(rows.some(r=>r.includes('data-private'))?'<label><input type="checkbox" id="allow-secret" checked>저장한 손님용 비밀번호 포함</label>':'')+'<div class="checks" id="share-fields">'+rows.join('')+'</div></div><pre class="preview" id="share-preview"></pre><div class="actions">'+btn('카카오톡 공유','kakao',{cls:'primary'})+btn('문자 보내기','sms',{cls:'secondary'})+btn('내용 복사','share-copy',{cls:'secondary'})+(k==='all'?btn('매장 링크 만들기','place-share',{cls:'secondary'}):'')+'</div><p class="subtle">공유창에서 받는 사람을 확인하세요. 카카오톡·문자에 내용을 직접 보내면 비밀번호도 읽을 수 있는 글자로 표시됩니다. 암호로 보호하려면 매장 링크를 만드세요.</p>',{id:p.id,part:k,view:'share'});updateShare();
}
function updateShare(){
  const p=byId(state.id), permit=$('#allow-secret')?.checked;
  $$('[data-private]',body).forEach(el=>{el.disabled=!permit});
  const sel=new Set($$('#share-fields input:checked:not(:disabled)',body).map(x=>x.value)), lines=['[단골수첩] '+p.name];
  if(sel.has('address'))lines.push('주소: '+p.address,mapUrl(p));
  if(sel.has('wifi'))lines.push('와이파이: '+p.wifi.ssid);
  if(sel.has('wifi-secret')){if(!sel.has('wifi'))lines.push('와이파이: '+p.wifi.ssid);lines.push('와이파이 비밀번호: '+p.wifi.pass)}
  for(const t of Object.keys(TOILETS)){if(sel.has(t))lines.push(TOILETS[t]+' 화장실 위치: '+p.toilets[t].loc);if(sel.has(t+'-secret'))lines.push(TOILETS[t]+' 화장실 비밀번호: '+p.toilets[t].pass)}
  if($('#share-date').checked)lines.push('마지막 확인: '+(p.checked||'기록 없음'));
  $('#share-preview').textContent=lines.join('\n');return lines.join('\n');
}
async function copy(value,done){
  if(navigator.clipboard&&isSecureContext)try{await navigator.clipboard.writeText(value);announce(done||'복사했어요.');return true}catch{}
  const area=document.createElement('textarea');area.value=value;area.setAttribute('readonly','');area.className='copy-area';area.setAttribute('aria-label','복사할 내용');(dialog.open?body:document.body).append(area);area.select();
  try{if(document.execCommand('copy')){area.remove();announce(done||'복사했어요.');return true}}catch{}
  announce('선택된 내용을 직접 복사하세요.');return false;
}
async function shareText(value){if(navigator.share)try{await navigator.share({text:value});return}catch(e){if(e.name==='AbortError')return} await copy(value,'내용을 복사했어요. 카카오톡 대화창에 붙여넣으세요.')}
async function shareQR(){
  if(!state.qr)return;
  const bytes=Uint8Array.from(atob(state.qr.split(',')[1]),s=>s.charCodeAt(0));
  const file=new File([bytes],'wifi-qr.png',{type:'image/png'});
  if(navigator.canShare?.({files:[file]}))try{await navigator.share({files:[file]});return}catch(e){if(e.name==='AbortError')return}
  $('#qr-download').click();announce('PNG를 저장했어요. 카카오톡이나 문자에 첨부하세요.');
}
function backupView(){
  modal('백업 · 복원','<p class="subtle">백업은 암호화 파일로 저장됩니다. 브라우저는 보통 다운로드 폴더에, 갤럭시 앱은 저장 화면에서 직접 선택한 폴더에 저장합니다. 새 폰으로 옮기려면 파일을 Google Drive 등 본인 저장소에 따로 보관하세요.</p><div class="actions">'+btn('백업 파일 만들기','backup-export',{cls:'primary',disabled:!places.length||loadFailed})+btn('백업에서 복원','backup-import',{cls:'secondary'})+'</div><p class="subtle">이 기능은 파일을 직접 옮기는 방식이에요. 기록이 바뀌면 새 백업을 만들어야 하며, 백업 비밀번호를 잊으면 파일을 열 수 없어요.</p>',{view:'backup-menu'});
}
function backupForm(exporting){
  const mode=exporting?'export':'import';
  modal(exporting?'암호화 백업 만들기':'백업에서 복원',
    '<form id="backup-form"><div class="form-grid">'+
    (exporting?'<p class="subtle full">저장된 '+places.length+'곳의 주소, 와이파이, 화장실 정보, 즐겨찾기와 확인일을 백업해요. QR은 복원된 와이파이 정보로 다시 만들어집니다.</p>':'<label class="field full">암호화 백업 파일<input name="file" type="file" accept=".fspbackup,.json,application/json,application/octet-stream" required></label>')+
    '<label class="field full">백업 비밀번호 (10자 이상)<input name="password" type="password" minlength="10" maxlength="256" autocomplete="'+(exporting?'new-password':'off')+'" required></label>'+
    (exporting?'<label class="field full">백업 비밀번호 다시 입력<input name="repeat" type="password" minlength="10" maxlength="256" autocomplete="new-password" required></label>':'')+
    '</div><p id="backup-message" class="error" role="status"></p><div class="actions"><button type="submit" class="primary">'+(exporting?'백업 준비':'파일 열기')+'</button>'+btn('뒤로','backup-menu',{cls:'secondary'})+'</div></form>',{view:'backup-'+mode});
}
let backupUrl='';
function clearBackupUrl(){if(backupUrl){URL.revokeObjectURL(backupUrl);backupUrl=''}}
async function backupSubmit(form){
  const current=state, exporting=state.view==='backup-export', msg=$('#backup-message'), submit=$('button[type=submit]',form);
  const pw=form.elements.password.value;
  msg.textContent='';
  if(exporting&&pw!==form.elements.repeat.value){msg.textContent='백업 비밀번호가 서로 달라요.';return}
  submit.disabled=true;msg.textContent=exporting?'정보를 암호화하고 있어요.':'백업 파일을 확인하고 있어요.';
  try{
    if(exporting){
      const encrypted=await FavoriteBackup.encrypt(places,pw);
      if(state!==current||!dialog.open)return;
      const name='favorite-spots-'+dateKey()+'.fspbackup';
      const file=new File([encrypted],name,{type:'application/octet-stream'});
      modal('백업 파일 준비 완료','<p class="subtle">파일을 내려받거나, 공유창에서 Google Drive 등 안전한 곳에 보관하세요. 백업 비밀번호는 파일과 따로 보관하세요.</p><div class="actions"><a class="button primary" id="backup-save">백업 파일 저장</a>'+btn('파일 공유','backup-share-file',{cls:'secondary'})+'</div>',{view:'backup-file',file});
      clearBackupUrl();backupUrl=URL.createObjectURL(file);const save=$('#backup-save');save.href=backupUrl;save.download=name;
    }else{
      const file=form.elements.file.files[0];
      if(!file||file.size>FavoriteBackup.MAX)throw Error('8MB 이하의 단골수첩 백업 파일을 선택하세요.');
      const incoming=await FavoriteBackup.decrypt(await file.text(),pw);
      if(state!==current||!dialog.open)return;
      const matches=incoming.filter(item=>places.some(existing=>existing.id===item.id)).length;
      modal('복원할 기록 확인','<p>백업에 <strong>'+incoming.length+'곳</strong>의 기록이 있어요.</p><p class="subtle">추가 복원은 현재 기록을 유지하며, 같은 기록 '+matches+'곳은 건너뜁니다. 전체 교체는 현재 기록을 지우고 백업 내용으로 바꿉니다.</p><div class="actions">'+btn('추가 복원','backup-merge',{cls:'primary'})+(places.length?btn('전체 교체','backup-replace',{cls:'danger'}):'')+btn('취소','backup-menu',{cls:'secondary'})+'</div>',{view:'backup-confirm',incoming});
    }
  }catch(e){if(state===current&&dialog.open)msg.textContent=e.message||'백업 처리를 완료하지 못했어요.'}
  finally{if(state===current&&dialog.open)submit.disabled=false;}
}
async function shareBackupFile(){
  const file=state.file;
  if(!file)return;
  if(navigator.canShare?.({files:[file]}))try{await navigator.share({files:[file]});return}catch(e){if(e.name==='AbortError')return}
  $('#backup-save').click();announce('파일을 저장했어요. Google Drive 등 안전한 곳에 옮겨 두세요.');
}
function applyBackup(replace){
  const incoming=state.incoming;if(!Array.isArray(incoming))return;
  if(replace&&!window.confirm('현재 저장된 기록을 백업 내용으로 바꿀까요?'))return;
  const result=replace?incoming:FavoriteBackup.merge(places,incoming);
  if(!persist(result))return;
  dialog.close();announce(result.length+'곳의 기록이 저장됐어요.');
}

function placePasswordFields(pws,label){
 if(!pws.length)return '';
 return '<fieldset><legend>손님용 비밀번호</legend><div class="checks"><label><input type="checkbox" id="place-secret-allow" checked>저장한 손님용 비밀번호 포함</label><details><summary>포함할 비밀번호 종류</summary>'+pws.map(([k,n])=>'<label><input type="checkbox" name="secret" value="'+k+'" checked>'+esc(n)+' 비밀번호</label>').join('')+'</details></div><label class="field">'+label+' (10자 이상)<input name="sharePassword" type="password" minlength="10" maxlength="256" autocomplete="new-password" required></label><p class="subtle">매장이 공유를 허용한 손님용 비밀번호만 보내세요. 공유 암호는 링크·파일을 열 때만 사용합니다. 매장 비밀번호와 다른 암호를 정해 받는 사람에게 따로 알려주세요.</p></fieldset>';
}
function placeShareView(p){
 const pws=[['wifi','와이파이',p.wifi.pass],...Object.keys(TOILETS).map(k=>[k,TOILETS[k]+' 화장실',p.toilets[k].pass])].filter(([, ,v])=>v);
 const extras=placePasswordFields(pws,'링크 암호');
 modal('매장 링크 만들기',mini(p)+'<p>이 매장 한 곳의 정보만 보냅니다. 저장한 손님용 비밀번호는 기본으로 포함됩니다.</p><form id="place-share-form">'+extras+'<p class="error" id="place-error" role="status"></p><div class="actions"><button type="submit" class="primary">보낼 링크 준비</button>'+btn('취소','close',{cls:'secondary'})+'</div></form>',{view:'place-share',id:p.id});
}
function placeShareUpdate(form){
 const allow=$('#place-secret-allow',form)?.checked;
 $$('input[name=secret]',form).forEach(field=>{field.disabled=!allow});
 const pass=form.elements.sharePassword;
 if(pass){pass.disabled=!allow||!$('input[name=secret]:checked',form);pass.required=!pass.disabled;}
}
async function finishPlaceShare(form){
 const p=byId(state.id),old=state,status=$('#place-error',form),submit=$('button[type=submit]',form);
 if(!p)return;
 const allowed=$('#place-secret-allow',form)?.checked;
 const secrets=allowed?new Set($$('input[name=secret]:checked',form).map(i=>i.value)):new Set();
 submit.disabled=true;status.textContent='';
 try{
  let url;
  if(secrets.size){
   const item=FavoritePlaceShare.sanitize(p,true);
   if(!secrets.has('wifi'))item.wifi.pass='';
   for(const k of Object.keys(TOILETS))if(!secrets.has(k))item.toilets[k].pass='';
   url=FavoritePlaceShare.makeSecure(await FavoriteBackup.encrypt([item],form.elements.sharePassword.value));
  }else url=FavoritePlaceShare.make(p);
  if(state!==old||!dialog.open)return;
  modal('매장 링크 보내기',mini(p)+'<p class="subtle">'+(secrets.size?'선택한 비밀번호를 암호화했습니다. 링크와 암호를 같은 메시지에 보내지 마세요.':'비밀번호가 없는 링크입니다. 받은 사람이 링크를 열어 자기 수첩에 저장할 수 있어요.')+'</p><div class="actions">'+btn('공유하기','place-send',{cls:'primary',icon:'share'})+btn('링크 복사','place-copy',{cls:'secondary'})+'</div>',{view:'place-send',url});
 }catch(e){if(state===old&&dialog.open)status.textContent=e.message;}
 finally{if(state===old)submit.disabled=false}
}
async function sendPlaceLink(url){
 if(window.FavoriteAndroid?.sharePlace?.(url))return;
 if(navigator.share)try{await navigator.share({title:'단골수첩 매장 공유',url});return}catch(e){if(e.name==='AbortError')return}
 await copy(url,'링크를 복사했어요. 카카오톡이나 문자에 붙여넣으세요.');
}
function receivePlaceView(){
 modal('받은 매장 가져오기','<p class="subtle">카카오톡이나 문자로 받은 단골수첩 매장 링크를 붙여넣으세요. 내용을 확인한 뒤 내 수첩에 추가합니다.</p><label class="field">또는 매장 공유 파일 선택<input id="places-file-in" type="file" accept=".fspshare,application/octet-stream,application/json"></label><form id="place-receive-form"><label class="field">매장 링크<textarea class="copy-area" name="url" maxlength="11000" rows="3" required></textarea></label><p class="error" id="place-error" role="status"></p><div class="actions"><button type="submit" class="primary">내용 확인</button></div></form>',{view:'place-receive'});
}
function startPlaceImport(text){
 const data=FavoritePlaceShare.unpack(text);
 if(!data.encrypted){placeImportPreview(data.place,false);return;}
 modal('암호로 보호된 매장 링크','<p class="subtle">보낸 사람이 알려준 링크 암호를 입력하세요.</p><form id="place-unlock-form"><label class="field">링크 암호<input name="password" type="password" minlength="10" maxlength="256" autocomplete="off" required></label><p class="error" id="place-error" role="status"></p><div class="actions"><button type="submit" class="primary">내용 확인</button>'+btn('취소','close',{cls:'secondary'})+'</div></form>',{view:'place-unlock',encrypted:data.encrypted});
}
async function unlockPlace(form){
 const old=state,submit=$('button[type=submit]',form),status=$('#place-error',form);
 submit.disabled=true;status.textContent='링크를 열고 있어요.';
 try{
  const list=await FavoriteBackup.decrypt(old.encrypted,form.elements.password.value);
  if(old.batch){if(!list.length||list.some((p,i)=>p.id!=='shared-place-'+(i+1)))throw Error('매장 공유 파일만 가져올 수 있어요.');if(state===old&&dialog.open)placesPreview(list,true);}
  else {if(list.length!==1||list[0].id!=='shared-place')throw Error('매장 링크 한 곳만 가져올 수 있어요.');if(state===old&&dialog.open)placeImportPreview(list[0],true);}
 }catch(e){if(state===old&&dialog.open)status.textContent=e.message;}
 finally{if(state===old)submit.disabled=false;}
}
function placeImportPreview(p,secret){
 const fields=[p.address&&'주소: '+p.address,p.wifi.ssid&&'와이파이: '+p.wifi.ssid,...Object.keys(TOILETS).map(k=>p.toilets[k].loc&&TOILETS[k]+' 화장실 위치: '+p.toilets[k].loc),p.checked&&'확인일: '+p.checked].filter(Boolean);
 const duplicate=places.some(x=>FavoritePlaceShare.duplicate(x,p));
 const passwordCount=[p.wifi.pass,...Object.values(p.toilets).map(x=>x.pass)].filter(Boolean).length;
 modal('받은 매장 확인','<h3>'+esc(p.name)+'</h3><pre class="preview">'+fields.map(esc).join('\n')+'</pre><p class="subtle">'+(secret&&passwordCount?'암호로 보호된 비밀번호 '+passwordCount+'개가 함께 저장됩니다.':'이 링크에는 비밀번호가 없습니다.')+'</p>'+(duplicate?'<p class="subtle">같은 매장이 이미 있어요. 기존 기록은 덮어쓰지 않습니다.</p>':'')+'<div class="actions">'+btn('내 수첩에 추가','place-add',{cls:'primary',disabled:duplicate})+btn('취소','close',{cls:'secondary'})+'</div>',{view:'place-preview',incoming:p});
}
function saveImportedPlace(){
 const p=state.incoming;
 if(state.view!=='place-preview'||!p)return;
 const additions=FavoritePlaceShare.diff(places,Array.isArray(p)?p:[p]);if(!additions.length)return;
 const items=additions.map(row=>({...row,id:self.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)}));
 if(!persist([...places,...items]))return;
 search.value='';category=info='all';filterLetter='';favorites=false;render();
 dialog.close();announce('받은 매장 '+items.length+'곳을 내 수첩에 추가했어요.');
}
function openPlaceHash(){
 if(!/^#place(?:-secure)?=/.test(location.hash))return;
 const code=location.hash;
 try{history.replaceState(history.state,'',location.pathname+location.search)}catch{}
 try{startPlaceImport(code)}catch(e){announce(e.message)}
}

function placeHub(){
 modal('매장 보내기 · 받기','<p class="subtle">한 곳만 보내려면 그 매장 카드의 공유를 누르세요. 이곳에서는 내 전체 매장을 한 파일로 보내거나, 다른 사람이 보낸 파일·링크를 가져올 수 있어요.</p><div class="actions">'+btn('전체 매장 보내기','places-all',{cls:'primary',disabled:!places.length||loadFailed})+btn('받은 매장 가져오기','place-receive',{cls:'secondary'})+'</div>',{view:'place-hub'});
}
function placesAll(){
 if(!places.length||loadFailed)return;
 const pws=[['wifi','와이파이'],...Object.keys(TOILETS).map(k=>[k,TOILETS[k]+' 화장실'])].filter(([k])=>places.some(p=>k==='wifi'?p.wifi.pass:p.toilets[k].pass));
 const extras=placePasswordFields(pws,'공유 파일 암호');
 modal('전체 매장 보내기','<p>내 수첩 '+places.length+'곳을 공유 파일로 만듭니다. 저장한 손님용 비밀번호는 기본으로 포함됩니다. 즐겨찾기 표시는 보내지 않습니다.</p><form id="places-all-form">'+extras+'<p id="place-error" class="error" role="status"></p><div class="actions"><button type="submit" class="primary">공유 파일 준비</button>'+btn('취소','close',{cls:'secondary'})+'</div></form>',{view:'places-all'});
}
async function finishPlacesAll(form){
 const old=state,status=$('#place-error',form),submit=$('button[type=submit]',form);
 const secret=$('#place-secret-allow',form)?.checked?new Set($$('input[name=secret]:checked',form).map(i=>i.value)):new Set();
 submit.disabled=true;
 try{
  let enc='';
  if(secret.size){
   status.textContent='선택한 정보를 암호화하고 있어요.';
   const records=places.map((p,i)=>{
    const x=FavoritePlaceShare.sanitize(p,true);x.id='shared-place-'+(i+1);
    if(!secret.has('wifi'))x.wifi.pass='';
    for(const k of Object.keys(TOILETS))if(!secret.has(k))x.toilets[k].pass='';
    return x;
   });
   enc=await FavoriteBackup.encrypt(records,form.elements.sharePassword.value);
  }
  const data=FavoritePlaceShare.makeFile(places,enc);
  if(state!==old||!dialog.open)return;
  const file=new File([data],'favorite-spots-shared.fspshare',{type:'application/octet-stream'});
  modal('전체 매장 공유 파일','<p class="subtle">'+(secret.size?'비밀번호가 포함된 암호화 파일입니다. 받는 사람에게 암호를 별도로 알려주세요.':'비밀번호가 포함되지 않은 공유 파일입니다. 받는 사람에게 파일을 보내세요.')+'</p><div class="actions">'+btn('파일 공유','places-send',{cls:'primary',icon:'share'})+'<a class="button secondary" id="places-download" download="favorite-spots-shared.fspshare">파일 저장</a></div>',{view:'places-send',file});
  clearBackupUrl();backupUrl=URL.createObjectURL(file);$('#places-download').href=backupUrl;
 }catch(e){if(state===old&&dialog.open)status.textContent=e.message;}
 finally{if(state===old)submit.disabled=false;}
}
async function sendPlacesFile(){
 const file=state.file;if(!file)return;
 if(window.FavoriteAndroid?.sharePlacesFile?.(file))return;
 if(navigator.canShare?.({files:[file]}))try{await navigator.share({files:[file]});return}catch(e){if(e.name==='AbortError')return}
 $('#places-download').click();announce('파일을 저장했어요. 카카오톡 등에서 파일을 첨부하세요.');
}
async function readPlacesFile(input){
 const file=input.files[0],old=state,status=$('#place-error');
 if(!file||!status)return;
 try{
  if(file.size>FavoritePlaceShare.FILE_MAX)throw Error('8MB 이하의 매장 공유 파일을 선택하세요.');
  const data=FavoritePlaceShare.unpackFile(await file.text());
  if(state!==old||!dialog.open)return;
  if(data.encrypted)openBatchUnlock(data.encrypted);
  else placesPreview(data.places,false);
 }catch(e){if(state===old&&dialog.open)status.textContent=e.message;}
 finally{input.value='';}
}
function openBatchUnlock(encrypted){
 modal('암호로 보호된 매장 파일','<p class="subtle">보낸 사람이 알려준 공유 파일 암호를 입력하세요.</p><form id="place-unlock-form"><label class="field">파일 암호<input name="password" type="password" minlength="10" maxlength="256" autocomplete="off" required></label><p class="error" id="place-error" role="status"></p><div class="actions"><button type="submit" class="primary">내용 확인</button>'+btn('취소','close',{cls:'secondary'})+'</div></form>',{view:'place-unlock',encrypted,batch:true});
}
function placesPreview(list,secret){
 const additions=FavoritePlaceShare.diff(places,list);
 const preview=list.map(p=>esc(p.name+(p.address?' · '+p.address:''))).join('\n');
 const count=list.reduce((n,p)=>n+[p.wifi.pass,...Object.values(p.toilets).map(x=>x.pass)].filter(Boolean).length,0);
 modal('받은 매장 확인','<p><strong>받은 매장 '+list.length+'곳</strong> · 새로 추가 '+additions.length+'곳</p><p class="subtle">중복 '+(list.length-additions.length)+'곳은 건너뛰고 기존 기록은 유지합니다. '+(secret&&count?'암호로 보호된 비밀번호가 포함돼 있어요.':'비밀번호는 포함되지 않았어요.')+'</p><pre class="preview place-list-preview">'+preview+'</pre><div class="actions">'+btn('새 매장 '+additions.length+'곳 추가','place-add',{cls:'primary',disabled:!additions.length})+btn('취소','close',{cls:'secondary'})+'</div>',{view:'place-preview',incoming:list});
}

function actionFrom(e){return e.target.closest('button[data-action]')}
search.addEventListener('input',()=>{filterLetter='';render()});
search.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){const b=$('#results [data-action="quick"]'); if(b&&$('#count').textContent==='1곳'&&(parseQuery(search.value).info||info!=='all')){e.preventDefault();b.click()}}});
dialog.addEventListener('close',()=>{if(dialog.open)return;stopWifiScan();clearBackupUrl();++qrTask;state={};body.replaceChildren();if(dialog.contains(toast)){document.body.append(toast);toast.textContent=''}});
dialog.addEventListener('click',e=>{if(e.target===dialog){const rect=dialog.getBoundingClientRect();if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)dialog.close()}});
document.addEventListener('submit',e=>{if(e.target.id==='editor'){e.preventDefault();saveForm(e.target,e.submitter?.dataset.connect==='yes')}if(e.target.id==='backup-form'){e.preventDefault();backupSubmit(e.target)}
 if(e.target.id==='place-share-form'){e.preventDefault();finishPlaceShare(e.target)}
 if(e.target.id==='places-all-form'){e.preventDefault();finishPlacesAll(e.target)}
 if(e.target.id==='place-receive-form'){e.preventDefault();try{startPlaceImport(e.target.elements.url.value.trim())}catch(error){$('#place-error').textContent=error.message}}
 if(e.target.id==='place-unlock-form'){e.preventDefault();unlockPlace(e.target)}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&scan.stream){stopWifiScan();wifiScanNotice('앱이 배경으로 이동해 카메라를 껐어요.')}});
document.addEventListener('change',e=>{if(e.target.id==='wifi-photo-input')scanWifiPhoto(e.target);
 if(e.target.id==='places-file-in')readPlacesFile(e.target);
 const placeForm=e.target.closest('#place-share-form,#places-all-form');if(placeForm)placeShareUpdate(placeForm);if(state.view==='share'&&body.contains(e.target))updateShare();if(state.view==='editor'&&e.target.name==='mode')fixMode()});
document.addEventListener('click',async e=>{
  const b=actionFrom(e);if(!b)return;
  const {action:a,val:v,id}=b.dataset, p=byId(id||state.id);
  if(a==='add')editor();
  if(a==='place-hub')placeHub();
  if(a==='places-all')placesAll();
  if(a==='places-send')sendPlacesFile();
  if(a==='place-share'&&p)placeShareView(p);
  if(a==='place-receive')receivePlaceView();
  if(a==='place-send'&&state.url)sendPlaceLink(state.url);
  if(a==='place-copy'&&state.url)copy(state.url,'매장 링크를 복사했어요.');
  if(a==='place-add')saveImportedPlace();
  if(a==='wifi-camera')startWifiScan();
  if(a==='addr-find')openPostcode();
  if(a==='addr-find-close')closePostcode();
  if(a==='wifi-camera-stop'){stopWifiScan();wifiScanNotice('카메라를 껐어요.')}
  if(a==='wifi-photo')$('#wifi-photo-input',body)?.click();
  if(a==='backup-menu')backupView();
  if(a==='backup-export')backupForm(true);
  if(a==='backup-import')backupForm(false);
  if(a==='backup-share-file')shareBackupFile();
  if(a==='backup-merge')applyBackup(false);
  if(a==='backup-replace')applyBackup(true);
  if(a==='category'){category=v;filterLetter='';render();$('#categoryFilters [data-val="'+v+'"]')?.focus()}
  if(a==='info-filter'){const parsed=parseQuery(search.value);if(parsed.info)search.value=parsed.q;info=v;filterLetter='';render();$('#infoFilters [data-val="'+v+'"]')?.focus()}
  if(a==='favorites'){favorites=!favorites;filterLetter='';render()}
  if(a==='index'){const old=$('#index').scrollLeft;filterLetter=v==='all'?'':v;render();$('#index').scrollLeft=old;$('#index [data-val="'+v+'"]')?.focus({preventScroll:true})}
  if(a==='reset'){category=info='all';filterLetter='';favorites=false;search.value='';render();search.focus()}
  if(a==='favorite'&&p){if(persist(places.map(x=>x.id===p.id?{...x,favorite:!x.favorite}:x)))announce(p.favorite?'즐겨찾기를 해제했어요.':'즐겨찾기에 넣었어요.')}
  if(a==='quick'&&p)quick(p,v);
  if(a==='edit'&&p)editor(p,v||'all');
  if(a==='close')dialog.close();
  if(a==='back'){if(p&&state.part!=='all')quick(p,state.part);else dialog.close()}
  if(a==='checked'&&p){if(persist(places.map(x=>x.id===p.id?{...x,checked:dateKey()}:x))){quick(byId(p.id),state.part);announce('마지막 확인일을 오늘로 갱신했어요.')}}
  if(a==='remove'&&p){modal('장소를 삭제할까요?','<p>'+esc(p.name)+'의 저장 정보가 이 브라우저에서 삭제됩니다.</p><div class="actions">'+btn('돌아가기','edit',{id:p.id,cls:'secondary'})+btn('삭제','remove-confirm',{id:p.id,cls:'danger'})+'</div>',{view:'remove',id:p.id});}
  if(a==='remove-confirm'&&p){if(persist(places.filter(x=>x.id!==p.id))){dialog.close();announce('장소를 삭제했어요.')}}
  if(a==='reveal'&&p){const item=$('[data-secret="'+v+'"]',body);const showing=item.hidden;item.textContent=showing?(v==='wifi'?p.wifi.pass:p.toilets[v].pass):'';item.hidden=!showing;b.textContent=showing?'비밀번호 숨기기':'비밀번호 보기';b.setAttribute('aria-expanded',showing);}
  if(a==='copy'&&p)copy({address:p.address,ssid:p.wifi.ssid,'wifi-pass':p.wifi.pass}[v]);
  if(a==='share'&&p)shareView(p,v||'all');
  if(a==='share-copy')copy(updateShare());
  if(a==='kakao')shareText(updateShare());
  if(a==='sms'){const sep=/iPad|iPhone|iPod/.test(navigator.userAgent)||(/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>1)?'&':'?';const val=updateShare(); if(!/Android|iPad|iPhone|iPod|Mobile/i.test(navigator.userAgent)&&sep!=='&'){copy(val,'문자 내용을 복사했어요. 문자 앱에 붙여넣으세요.');}else location.href='sms:'+sep+'body='+encodeURIComponent(val);}
  if(a==='qr-share'&&window.confirm('이 QR에는 와이파이 접속 정보가 들어 있어요. 매장이 공유를 허용한 QR인가요?'))shareQR();
});
icons();render();if(loadFailed)announce('저장된 정보를 읽지 못했어요. 기존 데이터는 덮어쓰지 않았어요.');
openPlaceHash();window.addEventListener('hashchange',openPlaceHash);
if(!window.FavoriteAndroid&&'serviceWorker' in navigator&&/^https?:$/.test(location.protocol))navigator.serviceWorker.register('./sw.js').catch(()=>{});
}
