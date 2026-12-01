const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),zlib=require('node:zlib'),assert=require('node:assert/strict');
const {chromium,executablePath}=require('./chrome.cjs');
const localGame=require('./local-game.cjs');
const origin=process.env.GAME_URL || 'http://127.0.0.1:4187';
(async()=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'trail-tour-')),errors=[],posts=[];let ctx,p;
  async function boot(){
    ctx=await chromium.launchPersistentContext(dir,{headless:true,executablePath,viewport:{width:1220,height:850},reducedMotion:'reduce'});
    if(process.env.GAME_URL)await ctx.route('**/.netlify/**',r=>r.fulfill({status:404,body:''}));
    else await localGame(ctx);
    p=ctx.pages()[0];p.setDefaultTimeout(10000);
    p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(r.method()==='POST')posts.push(r.url());});
    await p.clock.install();await p.goto(origin);
  }
  const q=s=>p.locator(s);
  const action=(name,v)=>q('.screen.active [data-trail="'+name+'"]'+(v?'[value="'+v+'"]':'')).first();
  const enter=async b=>{await b.waitFor({state:'visible'});await b.press('Enter');};
  async function keys(count,mistakes=0){
    await q('#raceTyping').evaluate((el,{count,mistakes})=>{
      const send=key=>el.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}));
      const chars=[...el.querySelectorAll('.typing-char')].map(c=>c.textContent),start=+el.querySelector('.current').dataset.charIndex;
      for(let i=0;i<count;i++){
        if(i<mistakes){send('~');send('Backspace');}
        send(chars[start+i]);
      }
    },{count,mistakes});
  }
  async function race(count,errors=0,{placement=false,check,boost=false}={}){
    const btn=action(placement?'placement':'race');await enter(btn);
    try{await q('#raceScreen.active[data-trail-race]').waitFor();}
    catch(error){console.error('Race launch state:',await p.evaluate(()=>({screen:document.body.dataset.screen,title:document.querySelector('#trailSubtitle').textContent,focus:document.activeElement.outerHTML.slice(0,300),notice:document.querySelector('#toast').textContent})));throw error;}
    await p.clock.fastForward(3200);
    await q('#raceTyping[aria-disabled=false]').waitFor();
    await keys(count,errors);
    if(boost){assert.ok(await q('#trailBoost').isEnabled());await enter(q('#trailBoost'));assert.match(await q('#trailBoostHint').innerText(),/used/);}
    if(check)await check();
    await p.clock.fastForward(61000);await q('#trailResultScreen.active').waitFor();
    return await q('#trailResultTitle').innerText();
  }
  async function map(){await enter(action('map'));await q('#adventureScreen.active').waitFor();}
  async function detail(){
    const d=q('#adventureScreen details');
    if(!await d.evaluate(el=>el.open))await enter(d.locator('summary'));
  }
  async function snap(){
    return p.evaluate(async()=>{
      const db=await new Promise((res,rej)=>{const r=indexedDB.open('dino-trail-expeditions',1);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});
      const s=await new Promise(res=>{const r=db.transaction('profiles').objectStore('profiles').getAll();r.onsuccess=()=>res(r.result[0]);});db.close();return s;
    });
  }
  async function drawingHash(){return p.evaluate(async()=>{
    const state=JSON.parse(localStorage.getItem('typing-race:v1')),key=state.customRacersByProfile['trail-artist'][0].assetKey;
    const {loadCustomRacerAsset}=await import('/src/custom-racers.js');
    return [...new Uint8Array(await crypto.subtle.digest('SHA-256',await (await loadCustomRacerAsset(key)).arrayBuffer()))].join(',');
  });}
  try{
    await boot();
    await q('#dashboardScreen.active').waitFor();
    const file={name:'before.dinobackup',mimeType:'application/octet-stream',buffer:zlib.gunzipSync(await fs.readFile(path.join(__dirname,'adventure-before.dinobackup.gz')))};
    await q('#browserBackupFile').setInputFiles(file);await enter(q('#confirmRestore'));await q('#dashboardPlayerName').filter({visible:true}).waitFor();await p.waitForFunction(()=>document.querySelector('#dashboardPlayerName')?.value==='Trail Artist');
    const hash=await drawingHash();
    await enter(q('#adventureButton'));await q('#adventureScreen.active').waitFor();
    const custom=(await snap()).racer;assert.match(custom,/custom-racer/);
    for(let i=1;i<=4;i++){
      if(i===3){await q('[data-trail-change=fork]').selectOption('fern-trail');await p.waitForFunction(()=>document.querySelector('#trailBrief h3').textContent==='Fern Trail');}
      assert.equal(await race(35,5,{boost:i===2}),'Trail cleared');await map();
    }
    const atFive=await snap();assert.equal(atFive.stones,40);assert.equal(atFive.forks[3],'fern-trail');
    if(process.env.UPDATE_TRAIL_FIXTURES)await fs.writeFile(path.join(__dirname,'fernflash-checkpoint.json'),JSON.stringify(atFive,null,2));
    await enter(q('#adventureScreen [data-action=home]'));
    const disclosure=q('.creator-studio-disclosure');
    if(!await disclosure.evaluate(el=>el.open))await enter(disclosure.locator('summary'));
    const downloading=p.waitForEvent('download');await enter(q('#exportBrowserSave'));
    await (await downloading).saveAs(path.join(process.env.UPDATE_TRAIL_FIXTURES?__dirname:dir,'Fernflash-Level-5.dinobackup'));
    await enter(q('#adventureButton'));await q('#adventureScreen.active').waitFor();
    await race(2,1);assert.match(await q('#trailResultDetail').innerText(),/led by/);
    assert.equal((await snap()).stones,50);const frozen=(await snap()).frozen;
    await enter(action('build','pond'));await p.waitForFunction(()=>document.querySelector('#trailWallet').textContent.includes('20 in sanctuary'));
    await race(110,13);assert.match(await q('#trailResultTitle').innerText(),/Fernflash joins/);
    const result=(await snap()).last;assert.equal(result.pace,frozen.pace);assert.equal(result.passageId,frozen.passageId);
    await p.reload();await q('#trailResultScreen.active').waitFor();assert.equal((await snap()).stones,30);
    await enter(action('capture-keep'));await q('#adventureScreen.active').waitFor();
    await ctx.close();await boot();await enter(q('#adventureButton'));await q('#adventureScreen.active').waitFor();
    let s=await snap();assert.equal(s.racer,custom);assert.equal(s.ability,'fernflash');assert.equal(s.level,6);assert.deepEqual(s.owned,['fernflash']);assert.deepEqual(s.built,['pond']);assert.equal(s.stones,30);assert.equal(await drawingHash(),hash);
    await enter(action('sanctuary'));await q('#sanctuaryScreen.active').waitFor();await enter(action('wear','fernflash'));
    await p.waitForFunction(()=>document.querySelector('#habitatSettings select').value==='fernflash');
    await q('#habitatSettings [data-trail-change=racer]').selectOption(custom);await map();
    await race(120,0,{check:async()=>assert.match(await q('#trailSkillStatus').innerText(),/Fern sprint · used/)});await map();
    console.log('PASS levels 1–6: old drawing, fork, recovery, encounter loss, 50 → 20 → 30 stones, capture, restart, sanctuary and sprint.');
    const checkpoints={};
    for(let i=7;i<=15;i++){
      if(i===8){
        await q('[data-trail-change=fork]').selectOption('reed-bank');
        await q('#trailBrief h3').filter({hasText:'Reed Bank'}).waitFor();
      }
      if([8,10,15].includes(i))checkpoints['level'+i]=await snap();
      if(i===7 || i===8 || i===12){
        await detail();await q('#trailSettings [data-trail-change=racer]').selectOption(i===7?'fernflash':custom);
      }
      await race(i%5===0?230:135,0,{check:async()=>{
        if(i===7)assert.match(await q('#raceCanvas').getAttribute('aria-label'),/Fernflash/);
        if(i===11)assert.match(await q('#raceCanvas').getAttribute('aria-label'),/Mossback/);
      }});
      if(i%5===0){await enter(action('capture-look'));await q('#adventureScreen.active').waitFor();}
      else await map();
    }
    s=await snap();assert.equal(s.level,16);assert.equal(s.completions.length,1);assert.deepEqual(s.owned,['fernflash','mossback','cinderjaw']);
    checkpoints.settledSummit=s;if(process.env.UPDATE_TRAIL_FIXTURES)await fs.writeFile(path.join(__dirname,'adventure-checkpoints.json'),JSON.stringify(checkpoints,null,2));
    await enter(action('rematch'));await q('#trailSubtitle').filter({hasText:/Level 1 of 15/}).waitFor();
    await race(90,0,{check:async()=>{
      assert.match(await q('#trailSkillStatus').innerText(),/Summit surge · used/);
      assert.match(await q('#raceCanvas').getAttribute('aria-label'),/Cinderjaw/);
    }});await map();
    await detail();await q('#trailSettings [data-trail-change=racer]').selectOption(custom);
    await q('#trailSettings [data-trail-change=ability]').selectOption('mossback');
    await race(60,1,{check:async()=>assert.match(await q('#trailSkillStatus').innerText(),/Frill shield · used/)});await map();
    await detail();await race(243,0,{placement:true});assert.match(await q('#trailResultTitle').innerText(),/Ascension III unlocked/);await map();s=await snap();assert.equal(s.tier,3);assert.equal(s.level,3);
    await p.setViewportSize({width:375,height:740});await q('#trailChart').screenshot({path:path.join(process.env.QA_OUTPUT_DIR||require('node:os').tmpdir(),'adventure-mobile-map.png')});
    assert.ok(await p.evaluate(()=>document.querySelector('#adventureScreen').getBoundingClientRect().right<=window.innerWidth+1),'mobile fits');
    assert.deepEqual(errors,[]);assert.ok(!posts.some(url=>url.includes('leaderboard')));
    console.log('PASS full climb, three captures, summit rematch, all skills, 97.2-WPM placement, narrow viewport, no score posts or browser errors.');
  }finally{if(ctx)await ctx.close();await fs.rm(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1});
