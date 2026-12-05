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
