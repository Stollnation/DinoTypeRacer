const path=require('node:path');
const os=require('node:os');

let driver;
if(process.env.PLAYWRIGHT_PATH)driver=require(process.env.PLAYWRIGHT_PATH);
else {
  try{driver=require('playwright');}
  catch{driver=require(path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));}
}
const executablePath=process.env.CHROME_PATH || (process.platform==='win32' ? path.join(process.env.ProgramFiles,'Google/Chrome/Application/chrome.exe') : undefined);
module.exports={chromium:driver.chromium,executablePath};
