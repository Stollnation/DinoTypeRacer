// Cold, isolated browser. All requests are served from disk; no leaderboard posts or hosting credits.
const {chromium,executablePath} = require("./chrome.cjs");
const localGame = require("./local-game.cjs");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "../..");
const manifest = require("../../assets/manifest.json");
const portraits = manifest.characters.map(c => "/" + c.portrait.split("?")[0]).sort();
const origin = "http://127.0.0.1:4187";

(async () => {
  const browser = await chromium.launch({executablePath});
  try {
    for (const mobile of [false, true]) {
      const p = await browser.newPage({isMobile:mobile,hasTouch:mobile,viewport:mobile?{width:390,height:840}:{width:1440,height:900}});
      const urls=new Set(), errors=[];
      p.on("request",r=>urls.add(new URL(r.url()).pathname));
      p.on("pageerror",e=>errors.push(e.message));
      const matching = pattern => [...urls].filter(u=>pattern.test(u)).sort();
      await localGame(p.context());
      await p.goto(origin);
      await p.locator(mobile?"#phonePlay":"#dashboardScreen.active").waitFor();
      await p.waitForLoadState("networkidle");
      const images=matching(/\.(webp|png|svg|gif)$/);
      assert.deepEqual(matching(/\/assets\/tracks\//), []);
      assert.deepEqual(matching(/\/characters\//), mobile ? [] : ["/assets/characters/nova/nova-portrait.webp"]);
      assert.equal(await p.locator(".adventure-foreground").count(), 0);
      assert.deepEqual(matching(/adventure-foreground/), []);
      console.log(mobile?"Phone landing":"Desktop Ready", images.length, "images;", images.reduce((n,u)=>n+fs.statSync(path.join(root,u)).size,0), "image bytes");
      if (!mobile) {
        await p.locator("#dashboardPlayerName").fill("Test Racer");
        await p.locator("#saveDashboardPlayer").click();
        await p.locator("#startingPaceButton:enabled").click();
        await p.locator("#manualPaceWpm").fill("40");
        await p.locator("#manualPaceForm button[type=submit]").click();
        await p.locator("#confirmGameSettingsButton").click();
        await p.locator("[data-action=open-runners]").click();
        await p.locator("#runnerDialog[open]").waitFor();
        await p.waitForLoadState("networkidle");
        assert.deepEqual(matching(/\/characters\//), portraits);
        assert.deepEqual(matching(/\/assets\/tracks\/|dragon-studio|achievement-unlocked/), []);
        await p.getByRole("button",{name:"Close runner menu"}).click();
        let release, pendingTrack;
        const gate=new Promise(ok=>release=ok), requested=new Promise(ok=>pendingTrack=ok);
        let trackAttempts=0;
        await p.route("**/assets/tracks/**",async route=>{
          pendingTrack(); await gate;
          if (++trackAttempts <= 2) return route.abort("failed");
          return route.fallback();
        });
        await p.locator("#startChampionshipButton").press("Enter");
        await requested;
        await p.locator("[data-action=confirm-first-race-help]").click();
        await p.clock.install();await p.clock.fastForward(5000);
        assert.equal(await p.locator("#raceTyping").getAttribute("aria-disabled"),"true");
        assert.match(await p.locator("#countdown").innerText(),/Loading/);
        release();
        const retry=p.getByRole("button",{name:"Track didn’t load — retry"});
        await retry.waitFor();
        assert.equal(await p.locator("#raceTyping").getAttribute("aria-disabled"),"true");
        await retry.click();
        await p.waitForFunction(()=>document.querySelector("#countdown").textContent==="3");
        await p.clock.fastForward(3300);
        await p.locator("#raceTyping[aria-disabled=false]").waitFor();
        assert.equal(matching(/\/assets\/tracks\//).length,1);
        console.log("Championship:",matching(/\/assets\/tracks\//)[0],"; typing unlocked after art and countdown");
        // Reload the saved profile directly into Challenge, with a fresh document/network log.
        urls.clear();
        await p.goto(origin+"/?test=challenge#challenge");
        await p.locator("#challengeScreen.active").waitFor();
        await p.waitForLoadState("networkidle");
        assert.equal(matching(/\/characters\//).length,1);
        assert.deepEqual(matching(/\/assets\/tracks\//),[]);
        await p.getByRole("button",{name:"Start Challenge",exact:true}).click();
        await p.waitForFunction(()=>document.querySelector("#countdown").textContent==="3");
        assert.equal(matching(/\/assets\/tracks\//).length,1);
        assert.deepEqual(matching(/\/characters\//),portraits);
        console.log("Challenge:",matching(/\/assets\/tracks\//)[0],"; five racers; no other courses");
      } else {
        assert.ok(!urls.has("/src/app.js"));
        assert.deepEqual(images, ["/assets/ui/valley-mobile.webp"]);
      }
      assert.deepEqual(errors,[]);
      await p.context().close();
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
