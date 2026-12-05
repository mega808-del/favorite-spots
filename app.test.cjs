const {test}=require('node:test'), a=require('node:assert/strict');
const {group,match,parseQuery,wifiValue,wifiSegments,blank,has,isStale,mapUrl,placeAddress,normalizeSuggestions}=require('./app.js');
test('Hangul, Latin, numbers and tense consonants',()=>{a.equal(group('그린카페'),'ㄱ');a.equal(group('까치'),'ㄱ');a.equal(group('  blue'),'B');a.equal(group('123'),'#');a.equal(group(''),'#')});
test('Hangul initials and English name or SSID',()=>{a.ok(match('그린 카페','ㄱㄹㅋㅍ'));a.ok(match('까치','ㄱㅊ'));a.ok(match('Blue Room','blueroom'));a.equal(match('Blue Room','bluecafe'),false)});
test('Single-field search',()=>{a.deepEqual(parseQuery('ㄱㄹㅋㅍ 와이파이'),{q:'ㄱㄹㅋㅍ',info:'wifi'});a.deepEqual(parseQuery('남자 화장실'),{q:'',info:'men'});a.deepEqual(parseQuery('Blue Room 여자 화장실'),{q:'blueroom',info:'women'});a.deepEqual(parseQuery('주소 Blue Room'),{q:'blueroom',info:'address'})});
test('Wi-Fi quotes, punctuation, no password, hidden network',()=>{a.equal(wifiValue({ssid:'한글;네트워크',mode:'WPA',pass:'a:b,c"d\\e',hidden:true}),'WIFI:T:WPA;S:한글\\;네트워크;P:a\\:b\\,c\\"d\\\\e;H:true;;');a.equal(wifiValue({ssid:'Guest',mode:'nopass',pass:'do not use'}),'WIFI:T:nopass;S:Guest;;')});
test('field filtering, old information cutoff, encoded map',()=>{const p=blank();p.toilets.men.pass='0003';p.address='서울 & 부산';a.ok(has(p,'men'));a.ok(has(p,'toilet'));a.equal(has(p,'women'),false);a.equal(isStale('2026-11-05','2026-12-05'),true);a.equal(isStale('2026-11-06','2026-12-05'),false);a.ok(mapUrl(p).includes('%26'))});
test('readable Korean Wi-Fi SSID encoded as one UTF-8 byte segment',()=>{const wifi={ssid:'그린;Cafe',mode:'WPA',pass:'123q;w:er'}; const [seg,...rest]=wifiSegments(wifi);a.deepEqual(rest,[]);a.equal(seg.mode,'byte');a.equal(new TextDecoder().decode(seg.data),wifiValue(wifi));});
test('address suggestion: Korean road address from OSM parts',()=>{
 a.equal(placeAddress({city:'서울특별시',borough:'중구',road:'세종대로',house_number:'지하2'}),'서울특별시 중구 세종대로 지하2');
 a.equal(placeAddress({province:'경상남도',city:'진주시',road:'진주대로'}),'경상남도 진주시 진주대로');
 a.equal(placeAddress({city:'부산광역시',borough:'해운대구',suburb:'우동'}),'부산광역시 해운대구 우동');
 a.equal(placeAddress({province:'제주특별자치도',city:'제주특별자치도',road:'공항로'}),'제주특별자치도 공항로');
 a.equal(placeAddress({}),'');
});
test('address suggestion: names, tags, duplicates and count',()=>{
 const rows=[
  {name:'강남역',type:'subway',address:{city:'서울특별시',borough:'강남구',road:'강남대로'},display_name:'강남역, 강남대로, 역삼1동, 강남구, 서울특별시, 06241, 대한민국'},
  {name:'강남역',type:'subway',address:{city:'서울특별시',borough:'강남구',road:'강남대로'},display_name:'강남역, 강남대로, 역삼1동, 강남구, 서울특별시, 06614, 대한민국'},
  {type:'cafe',address:{city:'서울특별시',borough:'중구',road:'을지로',house_number:'228'},display_name:'카페 포르타, 228, 을지로, 광희동, 중구, 서울특별시, 04562, 대한민국'},
  {name:'주소없음',type:'place',display_name:'대한민국'},
  ...Array.from({length:8},(_,i)=>({name:'카페'+i,type:'cafe',address:{city:'서울특별시',borough:'마포구',road:'홍대'+i+'로'}}))
 ];
 const out=normalizeSuggestions(rows);
 a.equal(out.length,6);
 a.deepEqual(out[0],{name:'강남역',address:'서울특별시 강남구 강남대로',tag:'지하철'});
 a.equal(out[1].name,'카페 포르타');
 a.equal(out[1].tag,'카페');
 a.ok(out.every(row=>row.address&&row.name));
 a.deepEqual(normalizeSuggestions(null),[]);
});
