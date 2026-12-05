'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const out=path.resolve(process.argv[2]), res=path.resolve(process.argv[3]);
const files=['index.html','app.js','style.css','wifi-qr.js','backup.js','place-share.js','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png','icon-maskable.png','vendor/jsQR.js','vendor/qrcode.min.js','vendor/jsQR-LICENSE.txt','vendor/NOTICES.txt'];
for(const f of files){
 const dest=path.join(out,f);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(path.join(root,f),dest);
}
const html=path.join(out,'index.html'),css=path.join(out,'style.css');
const text=fs.readFileSync(html,'utf8'),str='<script src="./app.js" defer></script>';
if(!text.includes(str))throw Error('Cannot find the app script in index.html');
fs.writeFileSync(html,text.replace(str,'<script src="./native-wifi.js" defer></script>'+str));
fs.copyFileSync(path.join(__dirname,'native-wifi.js'),path.join(out,'native-wifi.js'));
fs.appendFileSync(css,'\n'+fs.readFileSync(path.join(__dirname,'native.css'),'utf8'));
const icon=path.join(res,'drawable-xxxhdpi','ic_notebook.png');
fs.mkdirSync(path.dirname(icon),{recursive:true});fs.copyFileSync(path.join(root,'icon-192.png'),icon);
