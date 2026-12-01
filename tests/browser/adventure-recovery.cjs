const assert=require('node:assert/strict'),path=require('node:path');
const {chromium,executablePath}=require('./chrome.cjs');
const origin=process.env.GAME_URL||'http://127.0.0.1:4174';
(async()=>{
  const b=await chromium.launch({executablePath});
  try{
    const ctx=await b.newContext({reducedMotion:'reduce',viewport:{width:1280,height:850}});
    await ctx.route('**/.netlify/**',r=>r.fulfill({status:404,body:''}));
    await ctx.route('**/api/classroom**',r=>r.abort());
    const a=await ctx.newPage();a.setDefaultTimeout(10000);await a.goto(origin+'/#adventure');
    await a.locator('#dashboardPlayerName').fill('First Trail');
    await a.locator('#saveDashboardPlayer').click();
    await a.locator('#adventureScreen.active').waitFor();await a.locator('#trailSubtitle').filter({hasText:'Level 1'}).waitFor();
    await a.locator('#adventureScreen [data-action=home]').click();
    await a.locator('#browserBackupFile').setInputFiles(path.join(__dirname,'Fernflash-Level-5.dinobackup'));
    await a.locator('#confirmRestore').click();await a.waitForFunction(()=>document.querySelector('#dashboardPlayerName')?.value==='Trail Artist');
    await a.locator('#adventureButton').click();await a.locator('#trailSubtitle').filter({hasText:'Level 5'}).waitFor();
    await a.locator('#adventureScreen').screenshot({path:path.join(process.env.QA_OUTPUT_DIR||require('node:os').tmpdir(),'fern-trail-map.png')});
    assert.equal(await a.locator('#joinDailyRace').isVisible(),false);
    const c=await ctx.newPage();await c.goto(origin+'/#sanctuary');
    await a.locator('#adventureScreen [data-trail=sanctuary]').click();
    const buy=p=>p.locator('#habitatBuilds [value=pond]').press('Enter');
    await Promise.all([buy(a),buy(c)]);
    const status=p=>p.locator('#habitatPlayer').filter({hasText:'10 stones'}).waitFor();
    await Promise.all([status(a),status(c)]);
    const key=await a.evaluate(()=>JSON.parse(localStorage.getItem('typing-race:v1')).adventureArchive.generation+'/trail-artist');
    const id=await a.evaluate(async key=>{
      const {adventureStore}=await import('/src/adventure-store.js'),{beginAttempt}=await import('/src/adventure.js');
      const {state}=await adventureStore().change(key,'nova',s=>beginAttempt(s,{},s.run,s.level));return state.attempt.id;
    },key);
    const finish=p=>p.evaluate(async({key,id})=>{
      const {adventureStore}=await import('/src/adventure-store.js'),{settle}=await import('/src/adventure.js');
      return (await adventureStore().change(key,'nova',s=>settle(s,id,{keys:100,correct:95,wpm:19,accuracy:.95,distance:95,rivalDistance:50,assisted:false}))).state;
    },{key,id});
    const won=await Promise.all([finish(a),finish(c)]);assert.equal(won[0].stones,22);assert.equal(won[1].stones,22);assert.deepEqual(won[0].owned,['fernflash']);
    await a.goto(origin+'/#trailResult');await a.locator('[data-trail=capture-keep]').click();
    const meta=await a.evaluate(()=>JSON.parse(localStorage.getItem('typing-race:v1')).customRacersByProfile['trail-artist'][0]);
    await a.evaluate(async key=>{await (await import('/src/custom-racers.js')).deleteCustomRacerAsset(key);},meta.assetKey);
    await a.reload();await a.locator('#adventureScreen.active').waitFor();
    await a.locator('#adventureScreen summary').click();await a.getByRole('button',{name:'Relink drawing'}).click();
    await a.locator('#customRacerError').filter({hasText:'relink'}).waitFor();
    const png=await a.evaluate(()=>{
      const cv=document.createElement('canvas');cv.width=160;cv.height=420;const g=cv.getContext('2d');g.fillStyle='#86225b';g.fillRect(60,50,40,330);g.fillStyle='#fede52';g.fillRect(61,55,20,38);return cv.toDataURL().split(',')[1];
    });
    await a.locator('#customRacerFile').setInputFiles({name:'relinked.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
    await a.locator('#customRacerTrackPreview[src^=data]').waitFor();
    await a.locator('#customRacerScale').focus();await a.keyboard.press('ArrowRight');
    await a.locator('[data-action=save-custom-racer]').click();await a.locator('#adventureScreen.active').waitFor();
    const after=await a.evaluate(()=>JSON.parse(localStorage.getItem('typing-race:v1')).customRacersByProfile['trail-artist'][0]);
    assert.equal(after.id,meta.id);assert.equal(after.controls.Scale,'101');assert.ok(after.sourceKey);
    const source=await a.evaluate(async k=>[...new Uint8Array(await (await (await import('/src/custom-racers.js')).loadCustomRacerAsset(k)).arrayBuffer())],after.sourceKey);
    assert.deepEqual(Buffer.from(source),Buffer.from(png,'base64'));
    // IDB can become unavailable after a successful save. A second visit retains the committed wallet.
    const blocked=await ctx.newPage();
    await blocked.addInitScript(()=>{const open=indexedDB.open.bind(indexedDB);indexedDB.open=(name,...args)=>{if(name==='dino-trail-expeditions')throw new Error('Storage denied');return open(name,...args);};});
    await blocked.goto(origin+'/#adventure');await blocked.locator('#adventureScreen .trail-save').filter({hasText:'only in this tab'}).waitFor();
    await blocked.locator('#trailBrief [data-trail=race]').click();await blocked.locator('#raceScreen.active[data-trail-race]').waitFor();
    await blocked.close();await a.reload();await a.locator('#trailPlayer').filter({hasText:'22 stones'}).waitFor();
    assert.match(await a.locator('#trailSubtitle').innerText(),/Level 6/);
    console.log('PASS level-5 backup import, two-tab purchase and settlement, room-service outage, missing drawing recovery, original bytes and controls, storage denied session and durable wallet.');
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
