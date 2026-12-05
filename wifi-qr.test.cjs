const {test}=require('node:test'), a=require('node:assert/strict'), {parse}=require('./wifi-qr.js'), {wifiValue,wifiSegments}=require('./app.js'), fs=require('node:fs'), vm=require('node:vm'), jsQR=require('./vendor/jsQR.js');
function readQRCode(wifi){
 const ctx={TextEncoder};vm.runInNewContext(fs.readFileSync(require.resolve('./vendor/qrcode.min.js'),'utf8'),ctx);
 const q=ctx.QRCode.create(wifiSegments(wifi),{errorCorrectionLevel:'M'}).modules, cell=6, border=4, side=(q.size+2*border)*cell;
 const pixels=new Uint8ClampedArray(side*side*4).fill(255);
 q.data.forEach((v,i)=>{if(!v)return;const x0=(border+i%q.size)*cell,y0=(border+Math.floor(i/q.size))*cell;
 for(let y=y0;y<y0+cell;y++)for(let x=x0;x<x0+cell;x++){const j=4*(y*side+x);pixels[j]=pixels[j+1]=pixels[j+2]=0;}});
 return jsQR(pixels,side,side)?.data;
}
test('with a saved password, the QR decodes to the correct original credentials',()=>{
 const w={ssid:' 그린;카페 ',pass:' test;:a"\\b@0123 ',mode:'WPA',hidden:true};
 const raw=readQRCode(w);a.equal(raw,wifiValue(w));a.deepEqual(parse(raw),w);
});
test('free Wi-Fi, WPA2 aliases and personal WPA3 can be scanned',()=>{
 a.deepEqual(parse('WIFI:S:Free Cafe;T:nopass;;'),{ssid:'Free Cafe',pass:'',mode:'nopass',hidden:false});
 a.equal(parse('WIFI:S:Test;T:WPA2;P:Somepass1;;').mode,'WPA');
 const w={ssid:'Guest',pass:'Ab123456',mode:'SAE',hidden:false};a.deepEqual(parse(readQRCode(w)),w);
});
test('menu links, DPP, enterprise and missing or conflicting fields are not mis-saved',()=>{
 for(const raw of ['https://example.com/menu','DPP:K:abc;;','WIFI:S:Enterprise;T:WPA2-EAP;P:Example;;','WIFI:S:B;T:WPA;;','WIFI:S:B;S:C;T:nopass;;','WIFI:S:B;T:WPA;P:foo\\','WIFI:S:B;T:nopass;P:abc;;','WIFI:T:WPA;P:abc;;'])
  a.throws(()=>parse(raw));
});
