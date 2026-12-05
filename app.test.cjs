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
test('주소 검색: 새 행정구역 이름을 지도가 아는 이름으로 바꾸고 짧게 줄여 다시 찾는다',()=>{
 const {tidyAddress,standardAddress,addressQueries,isFieldKey}=require('./app.js');
 a.equal(tidyAddress('  전남광주통합특별시  남구, 봉선로52번길  49 '),'전남광주통합특별시 남구 봉선로52번길 49');
 a.equal(standardAddress('전남광주통합특별시 남구 봉선로52번길 49'),'광주광역시 남구 봉선로52번길 49');
 a.equal(standardAddress('서울특별시 중구 세종대로 지하2'),'서울특별시 중구 세종대로 지하2');
 a.equal(standardAddress('전남광주통합특별시'),'광주광역시');
 a.equal(standardAddress('   '),'');
 a.deepEqual(addressQueries('전남광주통합특별시 남구 봉선로52번길 49'),['광주광역시 남구 봉선로52번길 49','광주광역시 남구 봉선로52번길','남구 봉선로52번길 49','남구 봉선로52번길']);
 a.deepEqual(addressQueries('봉선로52번길 49'),['봉선로52번길 49','봉선로52번길']);
 a.deepEqual(addressQueries('광주 남구 봉선로 49'),['광주 남구 봉선로 49','광주 남구 봉선로','남구 봉선로 49','남구 봉선로']);
 a.deepEqual(addressQueries(''),[]);
 a.ok(isFieldKey('fabc123'));a.equal(isFieldKey('cafe'),false);a.equal(isFieldKey('주소'),false);
});
test('내 카테고리·내 정보 항목 설정을 안전하게 읽고 합친다',()=>{
 const {normalizeSettings,mergeSettings,catLabel,cleanFields}=require('./app.js');
 const raw={categories:[{id:'xabc123',label:'병원'},{id:'cafe',label:'카페'},{label:'  '},{label:'미용실'},{label:'병원'}],fields:[{id:'fabc123',label:'주차'},{label:'주소'},{label:'콘센트'}]};
 const s=normalizeSettings(raw);
 a.deepEqual(s.categories.map(c=>c.label),['병원','미용실']);
 a.equal(s.categories[0].id,'xabc123');
 a.ok(/^x[a-z0-9]{2,12}$/.test(s.categories[1].id));
 a.deepEqual(s.fields.map(f=>f.label),['주차','콘센트']);
 a.ok(/^f[a-z0-9]{2,12}$/.test(s.fields[1].id));
 a.deepEqual(normalizeSettings(null),{categories:[],fields:[]});
 const merged=mergeSettings(s,{categories:[{id:'xzzz111',label:'병원'},{id:'xyyy222',label:'세탁소'}],fields:[{id:'fzzz111',label:'주차'}]});
 a.deepEqual(merged.categories.map(c=>c.label),['병원','미용실','세탁소']);
 a.deepEqual(merged.fields.map(f=>f.label),['주차','콘센트']);
 a.equal(catLabel('cafe'),'카페');a.equal(catLabel('xabc123',s.categories),'병원');a.equal(catLabel('없는id',s.categories),'기타');
 a.deepEqual(cleanFields([{id:'fabc123',label:'주차',value:'지하 1층'},{id:'fabc123',label:'중복',value:'x'},{id:'nope',label:'아이디',value:'x'},{id:'fabc124',label:'빈 값',value:'  '},{id:'fabc125',label:'',value:'내용'}]),[{id:'fabc123',label:'주차',value:'지하 1층'}]);
});
test('내 항목이 있는 장소는 정보 칸으로 걸러지고 검색에도 잡힌다',()=>{
 const {blank,has}=require('./app.js');
 const p={...blank(),name:'본죽',fields:[{id:'fabc123',label:'주차',value:'건물 뒤 3대'}]};
 a.ok(has(p,'fabc123'));a.equal(has(p,'fabc999'),false);a.equal(has(blank(),'fabc123'),false);
});
