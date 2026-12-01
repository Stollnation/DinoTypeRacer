const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),zlib=require('node:zlib');
const {chromium,executablePath}=require('./chrome.cjs');
const origin=process.env.GAME_URL||'http://127.0.0.1:4174';
(async()=>{
  const browser=await chromium.launch({executablePath});
  let second,hostSession;let updates=0,bytes=0;
  async function api(rest='',session,body){
    const payload=body===undefined?undefined:JSON.stringify(body);
    const res=await fetch(origin+'/api/classroom'+rest,{method:payload?'POST':'GET',body:payload,headers:{'Content-Type':'application/json',...(session?{Authorization:'Bearer '+session.credential}:{})}});
    const reply=await res.text();bytes+=Buffer.byteLength(reply)+Buffer.byteLength(payload||'');
    if(rest.endsWith('/progress'))updates++;
    return {status:res.status,...JSON.parse(reply)};
  }
  const base=s=>'/'+s.code;
  try{
    const teacher=await browser.newPage({reducedMotion:'reduce'}),student=await browser.newPage({reducedMotion:'reduce'}),errors=[];
    for(const p of [teacher,student]){
      p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(12000);
      await p.route('**/.netlify/**',r=>r.fulfill({status:404,body:''}));await p.goto(origin);
      await p.locator('#dashboardScreen.active').waitFor();
    }
    await student.locator('#browserBackupFile').setInputFiles({name:'artist.dinobackup',mimeType:'application/octet-stream',buffer:zlib.gunzipSync(await fs.readFile(path.join(__dirname,'adventure-before.dinobackup.gz')))});
    await student.locator('#confirmRestore').click();await student.waitForFunction(()=>document.querySelector('#dashboardPlayerName')?.value==='Trail Artist');
    await teacher.locator('.creator-studio-disclosure summary').click();await teacher.locator('#hostDailyRace').click();
    const opening=teacher.waitForResponse(r=>r.url()===origin+'/api/classroom' && r.request().method()==='POST');
    await teacher.getByRole('button',{name:'Open room',exact:true}).click();hostSession=await (await opening).json();
    assert.deepEqual(Object.keys(JSON.parse((await opening).request().postData())).sort(),['rosterMode','text','title']);
    const room=base(hostSession);
    await student.locator('#joinDailyRace').click();await student.getByLabel('Enter race code').fill(hostSession.code);
    assert.match(await student.getByLabel('Your racer').inputValue(),/^custom-racer/);
    await student.getByLabel('Racer shown to classmates').selectOption('moss');
    await student.getByRole('button',{name:'Join lobby'}).click();
    await student.locator('#dailyContent img[src^="blob:"]').waitFor();
    second=await api('',null,{title:'Other room',text:'other',rosterMode:'catalog'});
    const bots=await Promise.all(Array.from({length:29},(_,i)=>api(room+'/join',null,{name:'Trail '+(i+1),racer:'nova'})));
    assert.ok(bots.every(b=>b.role==='student'));assert.equal((await api(room,hostSession)).players.length,30);
    assert.equal((await api(base(second),second)).players.length,0);
    assert.equal((await api(base(second),bots[0])).status,403);
    assert.equal((await api(room+'/join',null,{name:'Trail 1',racer:'bolt'})).status,409);
    await teacher.getByRole('button',{name:'Start race',exact:true}).click();
    await student.reload();await student.locator('.daily-keyboard').waitFor();
    await teacher.reload();await teacher.locator('.daily-lanes').waitFor();
    const v=await api(room,hostSession);
    assert.equal((await api(room+'/join',null,{name:'Late',racer:'moss'})).status,409);
    await student.locator('.daily-keyboard[aria-disabled=false]').waitFor();
    assert.equal(await teacher.locator('.daily-lane img[src^="blob:"]').count(),0);
    await student.locator('.daily-lane img[src^="blob:"]').waitFor();
    await Promise.all(bots.map(b=>api(room+'/progress',b,{index:1,errors:0})));
    await student.locator('.daily-keyboard').press(v.text[0]);
    await teacher.waitForFunction(()=>[...document.querySelectorAll('.daily-roster li')].some(l=>l.textContent.includes('Trail Artist') && !l.textContent.includes('— 0%')));
    await student.reload();await student.locator('.daily-keyboard[aria-disabled=false]').waitFor();
    await student.locator('.daily-keyboard').evaluate((e,text)=>{for(const key of text.slice(1))e.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}));},v.text);
    await Promise.all(bots.map(b=>api(room+'/progress',b,{index:v.text.length,errors:0})));
    await teacher.locator('.daily-clock').filter({hasText:'Race complete'}).waitFor();
    const final=await api(room,hostSession);assert.equal(final.phase,'finished');assert.equal(new Set(final.players.map(p=>p.place)).size,30);
    assert.deepEqual(errors,[]);assert.equal((await api(base(second),second)).phase,'lobby');
    console.log('PASS real teacher and drawing, 29 HTTP classmates, second room, stock-only portraits, late and duplicate joins, teacher and student reload, 30 finishes.');
    console.log(updates+' simulated HTTP progress updates, '+bytes+' bytes of API bodies for the scripted peers and host checks.');
  }finally{
    for(const s of [hostSession,second])if(s?.credential)await api(base(s)+'/end',s,{});
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
