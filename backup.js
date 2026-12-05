'use strict';
(function(root){
  const TYPE='favorite-spots-encrypted-backup', VERSION=1, ROUNDS=600000, MAX=8*1024*1024;
  const utf=new TextEncoder(), decoder=new TextDecoder('utf-8',{fatal:true});
  const b64=buf=>{let s='';for(let i=0;i<buf.length;i+=8192)s+=String.fromCharCode(...buf.subarray(i,i+8192));return btoa(s)};
  const bytes=s=>{
    if(typeof s!=='string'||s.length>MAX||!/^[A-Za-z0-9+/]*={0,2}$/.test(s))throw Error('백업 파일 형식이 올바르지 않아요.');
    return Uint8Array.from(atob(s),c=>c.charCodeAt(0));
  };
  const header=utf.encode(TYPE+':'+VERSION);
  async function derive(password,salt,api){
    const material=await api.subtle.importKey('raw',utf.encode(password),'PBKDF2',false,['deriveKey']);
    return api.subtle.deriveKey({name:'PBKDF2',salt,iterations:ROUNDS,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  }
  const record=o=>!!o&&typeof o==='object'&&!Array.isArray(o);
  const str=(x,len)=>typeof x==='string'&&x.length<=len;
  function validate(places){
    if(!Array.isArray(places)||places.length>5000)throw Error('백업의 장소 목록을 읽을 수 없어요.');
    const ids=new Set(), result=[];
    for(const p of places){
      const w=p?.wifi, t=p?.toilets;
      if(!record(p)||!str(p.id,128)||!/^[a-zA-Z0-9_-]+$/.test(p.id)||ids.has(p.id)||!str(p.name,100)||!p.name.trim()||
       !['cafe','food','other'].includes(p.kind)||!str(p.address,180)||typeof p.favorite!=='boolean'||
       !str(p.checked,10)||(p.checked&&(!/^\d{4}-\d{2}-\d{2}$/.test(p.checked)||!Number.isFinite(Date.parse(p.checked))||new Date(p.checked).toISOString().slice(0,10)!==p.checked))||
       !record(w)||!str(w.ssid,64)||!str(w.pass,128)||!['WPA','SAE','WEP','nopass'].includes(w.mode)||typeof w.hidden!=='boolean'||!record(t))
        throw Error('읽을 수 없는 장소 정보가 들어 있어 복원하지 않았어요.');
      const toilets={};
      for(const key of ['men','women','shared']){
        const row=t[key];if(!record(row)||!str(row.loc,160)||!str(row.pass,64))throw Error('화장실 정보의 형식이 맞지 않아요.');
        toilets[key]={loc:row.loc,pass:row.pass};
      }
      const {id,name,kind,address,checked,favorite}=p;ids.add(id);
      result.push({id,name,kind,address,checked,favorite,wifi:{ssid:w.ssid,pass:w.pass,mode:w.mode,hidden:w.hidden},toilets});
    }
    return result;
  }
  async function encrypt(places,password,api=root.crypto){
    if(!api?.subtle)throw Error('백업은 HTTPS나 localhost에서 사용할 수 있어요.');
    if(typeof password!=='string'||password.length<10||password.length>256)throw Error('백업 비밀번호는 10~256자로 입력하세요.');
    const clean=validate(places),salt=api.getRandomValues(new Uint8Array(16)),iv=api.getRandomValues(new Uint8Array(12));
    const payload=utf.encode(JSON.stringify({places:clean}));
    if(payload.length>Math.floor(MAX*0.70))throw Error('백업 크기가 너무 커요.');
    const key=await derive(password,salt,api);
    const data=await api.subtle.encrypt({name:'AES-GCM',iv,additionalData:header},key,payload);
    return JSON.stringify({format:TYPE,version:VERSION,salt:b64(salt),iv:b64(iv),data:b64(new Uint8Array(data))});
  }
  async function decrypt(file,password,api=root.crypto){
    if(!api?.subtle)throw Error('복원은 HTTPS나 localhost에서 사용할 수 있어요.');
    if(!str(file,MAX)||!str(password,256)||password.length<10)throw Error('백업 파일 또는 비밀번호를 확인하세요.');
    let box;try{box=JSON.parse(file.replace(/^\uFEFF/,''))}catch{throw Error('단골수첩 백업 파일이 아니에요.')}
    if(!record(box)||box.format!==TYPE||box.version!==VERSION)throw Error('지원하는 단골수첩 백업 파일이 아니에요.');
    const salt=bytes(box.salt),iv=bytes(box.iv),data=bytes(box.data);
    if(salt.length!==16||iv.length!==12||data.length<17)throw Error('백업 파일 형식이 올바르지 않아요.');
    const key=await derive(password,salt,api);
    let raw;
    try{raw=await api.subtle.decrypt({name:'AES-GCM',iv,additionalData:header},key,data)}
    catch{throw Error('백업 비밀번호가 틀렸거나 파일이 손상됐어요. 현재 기록은 변경하지 않았어요.')}
    let plain;try{plain=JSON.parse(decoder.decode(raw))}catch{throw Error('백업의 장소 목록을 읽을 수 없어요.')}
    return validate(plain.places);
  }
  function merge(current,incoming){
    const ids=new Set(current.map(p=>p.id));
    return [...current,...incoming.filter(p=>!ids.has(p.id))];
  }
  const backup={encrypt,decrypt,merge,validate,MAX};
  if(typeof module!=='undefined')module.exports=backup;else root.FavoriteBackup=backup;
})(typeof globalThis!=='undefined'?globalThis:this);
