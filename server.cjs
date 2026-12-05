'use strict';
const http=require('node:http'), fs=require('node:fs'), path=require('node:path');
const files={'/':'index.html','/index.html':'index.html','/style.css':'style.css','/app.js':'app.js','/backup.js':'backup.js','/place-share.js':'place-share.js','/wifi-qr.js':'wifi-qr.js','/vendor/jsQR.js':'vendor/jsQR.js','/icon.svg':'icon.svg','/icon-192.png':'icon-192.png','/icon-512.png':'icon-512.png','/icon-maskable.png':'icon-maskable.png','/manifest.webmanifest':'manifest.webmanifest','/sw.js':'sw.js','/vendor/qrcode.min.js':'vendor/qrcode.min.js'};
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json'};
http.createServer((req,res)=>{const p=files[req.url.split('?')[0]];if(!p||!['GET','HEAD'].includes(req.method)){res.writeHead(404);res.end();return}fs.readFile(path.join(__dirname,p),(err,bytes)=>{if(err){res.writeHead(404);res.end();return}res.writeHead(200,{'Content-Type':mime[path.extname(p)],'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(req.method==='HEAD'?undefined:bytes)})}).listen(Number(process.env.PORT||8793),'localhost',()=>{
  const url='http://localhost:'+(process.env.PORT||8793)+'/';
  console.log('단골수첩: '+url);
  if(process.platform==='win32'&&process.argv.includes('--open')){
    const browser=require('node:child_process').spawn(path.join(process.env.SystemRoot||'C:\\Windows','explorer.exe'),[url],{stdio:'ignore',windowsHide:true,detached:true});
    browser.once('error',()=>console.log('Open '+url+' in your browser.'));browser.unref();
  }
});
