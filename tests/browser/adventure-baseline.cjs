// Capture a synthetic, transferable save using the original game's editor and race.
const {chromium,executablePath}=require('./chrome.cjs');
const fs = require('node:fs/promises');
const path = require('node:path');
const zlib = require('node:zlib');
(async () => {
  const browser = await chromium.launch({executablePath});
  try {
    const p = await browser.newPage({reducedMotion:'reduce'});
    await require('./local-game.cjs')(p.context());
    const git=require('node:child_process').execFileSync;
    for(const file of ['index.html','src/app.js','src/renderer.js','src/classroom.js','src/custom-racers.js','src/transfer-ui.js']) {
      const body=git('git',['show','fc154f8:'+file],{cwd:path.resolve(__dirname,'../..')});
      await p.route(file==='index.html'?/^http:\/\/127\.0\.0\.1:\d+\/$/:'**/'+file,r=>r.fulfill({body,contentType:file.endsWith('html')?'text/html':'text/javascript'}));
    }
    await p.clock.install();
    await p.goto(process.env.GAME_URL || 'http://127.0.0.1:4187');
    await p.locator('#dashboardPlayerName').fill('Trail Artist');
    await p.locator('#saveDashboardPlayer').click();
    await p.locator('#startingPaceButton').click();
    await p.locator('#manualPaceWpm').fill('20');
    await p.locator('#manualPaceForm button[type=submit]').click();
    await p.locator('#confirmGameSettingsButton').press('Enter');
    await p.locator('.creator-studio-disclosure summary').click();
    await p.locator('[data-action=racer-workshop]').first().click();
    const png=await p.evaluate(()=>{const c=document.createElement('canvas');c.width=190;c.height=130;const g=c.getContext('2d');g.fillStyle='#8530ce';g.fillRect(12,62,130,38);g.fillRect(110,31,55,50);g.fillRect(35,94,14,25);g.fillRect(109,94,14,25);g.fillStyle='#fcce45';g.beginPath();g.moveTo(114,32);g.lineTo(128,4);g.lineTo(143,32);g.fill();g.fillStyle='black';g.fillRect(147,42,6,6);return c.toDataURL().split(',')[1]});
    await p.locator('#customRacerFile').setInputFiles({name:'party-dino.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
    await p.locator('#customRacerTrackPreview[src^=data]').waitFor();
    await p.locator('#customRacerName').fill('Party Hat');
    await p.locator('[data-action=save-custom-racer]').click();
    await p.locator('#dashboardScreen.active #startChampionshipButton:enabled').waitFor();
    await p.locator('#startChampionshipButton').press('Enter');
    await p.locator('#raceScreen.active').waitFor();
    await p.locator('[data-action=confirm-first-race-help]').click();
    await p.clock.fastForward(4000);
    await p.clock.fastForward(12000);
    await p.locator('#raceTyping').evaluate(e=>{for(const c of e.querySelectorAll('.typing-char'))e.dispatchEvent(new KeyboardEvent('keydown',{key:c.textContent,bubbles:true,cancelable:true}));});
    await p.clock.fastForward(4000);
    const record=await p.evaluate(()=>JSON.parse(localStorage.getItem('typing-race:v1')).records[0]);
    if(!record?.perfect)throw Error('Missing reference finish');
    await p.goto((process.env.GAME_URL || 'http://127.0.0.1:4187')+'/#ready');
    if(!await p.locator('#exportBrowserSave').isVisible())await p.locator('.creator-studio-disclosure summary').click();
    const down=p.waitForEvent('download');await p.locator('#exportBrowserSave').click();
    const bytes=await fs.readFile(await (await down).path());
    await fs.writeFile(path.join(__dirname,'adventure-before.dinobackup.gz'),zlib.gzipSync(bytes));
    console.log('Original Championship',record.passageId,record.wpm,record.accuracy,record.place,'backup bytes',bytes.length);
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
