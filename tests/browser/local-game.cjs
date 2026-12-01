const path = require('node:path');
const fs = require('node:fs/promises');
const root=path.resolve(__dirname,'../..');
const mime={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',webp:'image/webp',png:'image/png',mp3:'audio/mpeg',txt:'text/plain',ogg:'audio/ogg',gif:'image/gif',svg:'image/svg+xml'};
module.exports=async function localGame(context){
  await context.route('**/*',async route=>{
    const url=new URL(route.request().url());
    if(url.hostname!=='127.0.0.1')return route.abort();
    const pathname=decodeURIComponent(url.pathname);
    const file=path.resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
    const body=file.startsWith(root+path.sep)?await fs.readFile(file).catch(()=>null):null;
    return route.fulfill({status:body?200:404,body:body||'',contentType:mime[path.extname(file).slice(1)]||'application/octet-stream'});
  });
};
