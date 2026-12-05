'use strict';
(function(root){
 const fail=(code,message)=>Object.assign(new Error(message),{code});
 const notWifi=()=>fail('not-wifi','와이파이 연결용 QR이 아니에요. 메뉴판·웹주소 QR은 저장하지 않아요.');
 function parse(raw){
  if(typeof raw!=='string'||raw.length>1024)throw fail('invalid','QR 정보가 비어 있거나 너무 길어요.');
  const s=raw.replace(/^\uFEFF/,'').trimStart();
  if(/^DPP:/i.test(s))throw fail('security','이 QR은 네트워크 이름·비밀번호가 들어 있는 일반 와이파이 QR이 아니에요. 매장의 안내에 따라 연결하세요.');
  if(!/^WIFI:/i.test(s))throw notWifi();
  const out=Object.create(null);let k='',v='',reading=false;
  const commit=()=>{
   if(!k&&!reading)return;
   if(!reading||!/^[A-Z0-9_-]{1,10}$/i.test(k)||Object.hasOwn(out,k.toUpperCase()))throw fail('invalid','와이파이 QR의 형식을 읽을 수 없어요.');
   out[k.toUpperCase()]=v;k='';v='';reading=false;
  };
  for(let i=5;i<s.length;i++){
   const c=s[i];
   if(c==='\\'&&reading){
    if(++i>=s.length)throw fail('invalid','와이파이 QR의 형식을 읽을 수 없어요.');
    const next=s[i];v+=/[\\;,":]/.test(next)?next:'\\'+next;
   }else if(c===';')commit();
   else if(c===':'&&!reading)reading=true;
   else if(reading)v+=c;else k+=c;
  }
  if(!reading&&!k.trim())k='';
  commit();
  const mode=({WPA:'WPA',WPA2:'WPA','WPA/WPA2':'WPA',WPA3:'SAE',SAE:'SAE',WEP:'WEP',NOPASS:'nopass',OPEN:'nopass',NONE:'nopass'})[(out.T||(!out.P?'nopass':'')).toUpperCase()];
  if(!mode||['E','A','I','PH2'].some(field=>out[field]))throw fail('security','이 보안 방식은 저장할 수 없어요. 매장에서 안내한 연결 방법을 이용하세요.');
  const ssid=out.S||'',pass=out.P||'',controls=/[\x00-\x1f\x7f]/;
  if(!ssid.trim()||ssid.length>64||pass.length>128||controls.test(ssid)||controls.test(pass))throw fail('invalid','QR의 네트워크 이름이나 비밀번호를 저장할 수 없어요.');
  if(mode!=='nopass'&&!pass)throw fail('invalid','이 QR에서 와이파이 비밀번호를 읽지 못했어요.');
  if(mode==='nopass'&&pass)throw fail('invalid','QR의 보안 방식과 비밀번호가 서로 맞지 않아요.');
  if(out.H&&!/^(true|false|1|0)$/i.test(out.H))throw fail('invalid','QR의 숨겨진 네트워크 설정을 읽을 수 없어요.');
  return {ssid,pass,mode,hidden:/^(true|1)$/i.test(out.H||'')};
 }
 function decode(canvas,media,{longEdge=850,inverted=false}={}){
  const width=media.videoWidth||media.naturalWidth||media.width,height=media.videoHeight||media.naturalHeight||media.height;
  if(!width||!height)return null;
  const ratio=Math.min(1,longEdge/Math.max(width,height));
  const w=Math.max(1,Math.round(width*ratio)),h=Math.max(1,Math.round(height*ratio));
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  if(!ctx)throw fail('image','사진을 읽을 수 없어요.');
  ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);ctx.drawImage(media,0,0,w,h);
  if(typeof root.jsQR!=='function')throw fail('decoder','QR 인식 기능을 불러오지 못했어요. 페이지를 새로고침하세요.');
  const img=ctx.getImageData(0,0,w,h);
  return root.jsQR(img.data,w,h,{inversionAttempts:inverted?'attemptBoth':'dontInvert'})?.data||null;
 }
 async function photo(file){
  if(!file||file.size<1||file.size>20*1024*1024)throw fail('image','20MB 이하의 QR 사진을 선택하세요.');
  if(file.type&&!/^image\/(?:jpeg|png|webp|gif|bmp|heic|heif|avif)$/i.test(file.type))throw fail('image','JPG, PNG 등 QR 이미지 파일을 선택하세요.');
  const url=URL.createObjectURL(file);
  try{
    const img=new Image();img.src=url;
    try{await img.decode()}catch{throw fail('image','사진을 열 수 없어요. JPG나 PNG 사진으로 다시 시도하세요.')}
    const canvas=document.createElement('canvas');
    const value=decode(canvas,img,{longEdge:1100,inverted:true})||decode(canvas,img,{longEdge:1800,inverted:true});
    if(!value)throw fail('not-found','사진에서 QR을 찾지 못했어요. QR이 선명하게 보이도록 다시 찍거나 잘라서 선택하세요.');
    return parse(value);
  }finally{URL.revokeObjectURL(url)}
 }
 if(typeof module!=='undefined')module.exports={parse};else root.FavoriteWifiQR={parse,decode,photo};
})(typeof globalThis!=='undefined'?globalThis:this);
