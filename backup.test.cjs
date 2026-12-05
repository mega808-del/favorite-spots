const {test}=require('node:test'), a=require('node:assert/strict'), {webcrypto}=require('node:crypto'), b=require('./backup.js'), {blank,wifiValue,wifiSegments}=require('./app.js');
const p=blank();Object.assign(p,{id:'fixture-1',name:'테스트 카페',address:'서울 테스트로 8',favorite:true,checked:'2026-12-05',wifi:{ssid:'테스트;Guest',pass:'PRIVATE-WIFI-8251;',mode:'WPA',hidden:true}});p.toilets.men={loc:'2층',pass:'0011'};p.toilets.women={loc:'3층',pass:'0022'};p.toilets.shared={loc:'4층',pass:'0033'};
const secret='a sufficiently long backup password';
test('new device gets every record and an identical connection payload',async()=>{
 const encrypted=await b.encrypt([p],secret,webcrypto);a.ok(!encrypted.includes(p.name)&&!encrypted.includes(p.address)&&!encrypted.includes(p.wifi.pass));
 const recovered=await b.decrypt(encrypted,secret,webcrypto);a.deepEqual(recovered,[p]);a.equal(wifiValue(recovered[0].wifi),wifiValue(p.wifi));a.deepEqual(wifiSegments(recovered[0].wifi),wifiSegments(p.wifi));
 a.notEqual(await b.encrypt([p],secret,webcrypto),encrypted);
});
test('wrong passphrase, tampered file, duplicate or invalid records do not restore',async()=>{
 const e=await b.encrypt([p],secret,webcrypto);
 await a.rejects(b.decrypt(e,'not the right password',webcrypto),/손상/);
 const box=JSON.parse(e);box.data=(box.data[0]==='X'?'Y':'X')+box.data.slice(1);
 await a.rejects(b.decrypt(JSON.stringify(box),secret,webcrypto),/손상/);
 await a.rejects(b.decrypt('{"wrong":1}',secret,webcrypto),/지원/);
 a.throws(()=>b.validate([p,p]),/장소 정보/);a.throws(()=>b.validate([{...p,checked:'2026-02-31'}]),/장소 정보/);
});
test('merge preserves existing record instead of overwriting and retains leading zeros',()=>{
 const source=[{...p,name:'이전 상호'},{...p,id:'fixture-2'}];
 const result=b.merge([p],source);a.deepEqual(result,[p,source[1]]);a.equal(result[1].toilets.women.pass,'0022');
});
test('내 카테고리와 내 정보 항목도 함께 백업하고 복원한다',async()=>{
 const withExtras={...p,kind:'xabc123',fields:[{id:'fabc123',label:'주차',value:'건물 뒤 3대'},{id:'fabc124',label:'추천 메뉴',value:'김치찌개'}]};
 const settings={categories:[{id:'xabc123',label:'병원'}],fields:[{id:'fabc123',label:'주차'},{label:'콘센트'}]};
 const encrypted=await b.encryptApp({places:[withExtras],settings},secret,webcrypto);
 const back=await b.decryptApp(encrypted,secret,webcrypto);
 a.equal(back.places[0].kind,'xabc123');
 a.deepEqual(back.places[0].fields,withExtras.fields);
 a.equal(back.settings.categories[0].label,'병원');
 a.deepEqual(back.settings.fields.map(f=>f.label),['주차','콘센트']);
 a.deepEqual(await b.decrypt(encrypted,secret,webcrypto),[withExtras]);
 const plain=await b.decrypt(await b.encrypt([withExtras],secret,webcrypto),secret,webcrypto);
 a.equal(plain[0].fields.length,2);
});
test('알 수 없는 카테고리나 깨진 항목은 복원을 막고, 예전 백업은 그대로 열린다',async()=>{
 a.throws(()=>b.validate([{...p,kind:'몰래바꾼값'}]),/장소 정보/);
 const unsafe={...p,fields:[{id:'fabc123',label:'주차',value:'3대'},{id:'BAD ID',label:'해킹',value:'x'}]};
 a.deepEqual(b.validate([unsafe])[0].fields,[{id:'fabc123',label:'주차',value:'3대'}]);
 a.deepEqual(b.validate([p])[0].fields,[]);
 const old=await b.encrypt([p],secret,webcrypto);
 a.equal((await b.decryptApp(old,secret,webcrypto)).settings,null);
});
