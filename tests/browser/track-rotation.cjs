// Decode and actually draw both ends of every shipped course in Chrome.
const { chromium, executablePath } = require("./chrome.cjs");
const localGame = require("./local-game.cjs");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({executablePath});
  try {
    const ctx = await browser.newContext();
    await localGame(ctx);
    const page = await ctx.newPage();
    await page.route("**/track-check", route=>route.fulfill({contentType:"text/html",body:"<!doctype html><body></body>"}));
    await page.goto("http://127.0.0.1:4187/track-check");
    const checked = await page.evaluate(async () => {
      const { RaceRenderer } = await import("/src/renderer.js");
      const manifest = await (await fetch("/assets/manifest.json")).json();
      const canvas = document.createElement("canvas");
      canvas.style.width = "640px";
      document.body.appendChild(canvas);
      const player = {id:"player",characterId:"nova",progress:0};
      const checked = [];
      for (const track of manifest.tracks) {
        const renderer = new RaceRenderer(canvas,manifest);
        renderer.setTrack(track.id);
        await renderer.loadRace(track.id,[player]);
        for (const [progress,time] of [[0,0],[1,100],[1,60000]]) {
          player.progress = progress;
          renderer.draw({racers:[],player,time});
          const pixels = renderer.ctx.getImageData(0,0,canvas.width,canvas.height/2).data;
          const colors = new Set();
          for (let i=0;i<pixels.length;i+=256) if (pixels[i+3]) colors.add(pixels[i]*65536+pixels[i+1]*256+pixels[i+2]);
          if (colors.size<20) throw Error("Blank scene: "+track.id+" at "+progress);
        }
        checked.push(track.id);
      }
      return checked;
    });
    assert.equal(checked.length,require("../../assets/manifest.json").tracks.length);
    console.log("Rendered start and finish of",checked.length,"tracks.");
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
