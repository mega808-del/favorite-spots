const {test}=require('node:test'), a=require('node:assert/strict'), s=require('./place-share.js'), b=require('./backup.js'), {blank}=require('./app.js'), {webcrypto}=require('node:crypto');
const one={...blank(),name:'한글 & <카페>',address:'서울 테스트길 12',id:'orig'};
one.favorite=true;one.wifi={ssid:'CafeWiFi',pass:'NOT-PUBLIC-SECRET',hidden:false,mode:'WPA'};
one.toilets.men={loc:'2층',pass:'0990'};
const two={...blank(),name:'다른 매장',address:'서울 테스트길 15'};
test('single link transfers only the intended store and excludes private fields',()=>{
 const p=s.unpack('제가 다녀온 곳입니다.\n'+s.make(one)).place;
 a.equal(p.name,one.name);a.equal(p.wifi.ssid,'CafeWiFi');a.equal(p.toilets.men.loc,'2층');
 a.equal(p.favorite,false);a.equal(p.wifi.pass,'');a.equal(p.toilets.men.pass,'');
 a.throws(()=>s.unpack('https://example.com/#place=fake'));
 a.throws(()=>s.unpack(s.BASE+'#place='+ 'a'.repeat(10500)));
});
test('whole list file preserves addresses, hides credentials and skips duplicates',()=>{
 const file=s.makeFile([one,two]);a.ok(!file.includes('NOT-PUBLIC-SECRET'));a.ok(!file.includes('0990'));
 const records=s.unpackFile(file).places;a.deepEqual(records.map(p=>p.name),[one.name,two.name]);
 a.deepEqual(s.diff([one],[...records,records[1]]),[records[1]]);
 a.throws(()=>s.unpackFile('{"format":"favorite-spots-encrypted-backup","version":1}'));
});
test('optional protected single and bulk exchange require the right separate password',async()=>{
 const pass='a good sharing phrase', selected=s.sanitize(one,true);
 selected.toilets.men.pass='';
 const single=await b.encrypt([selected],pass,webcrypto);a.ok(!single.includes(one.wifi.pass));
 const token=s.unpack(s.makeSecure(single)).encrypted;
 await a.rejects(b.decrypt(token,'incorrect phrase',webcrypto));
 a.equal((await b.decrypt(token,pass,webcrypto))[0].wifi.pass,one.wifi.pass);
 selected.id='shared-place-1'; const enc=await b.encrypt([selected],pass,webcrypto);
 const file=s.makeFile([one],enc);a.ok(!file.includes(one.wifi.pass));
 const received=await b.decrypt(s.unpackFile(file).encrypted,pass,webcrypto);
 a.equal(received[0].toilets.men.pass,'');
});
