const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium, executablePath } = require("./chrome.cjs");
const localGame = require("./local-game.cjs");

(async () => {
  const { FIELD_ENCOUNTERS } = await import("../../src/expedition-roster.js");
  const { makeBackup, readBackup } = await import("../../src/browser-backup.js");
  const origin = process.env.GAME_URL || "http://127.0.0.1:4187";
  assert.equal(new URL(origin).hostname, "127.0.0.1");
  const browser = await chromium.launch({ executablePath });
  try {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 890 }, reducedMotion: "reduce" });
    if (process.env.GAME_URL) {
      await ctx.route("**/*", route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    } else await localGame(ctx);
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.setDefaultTimeout(10000);
    await page.clock.install();
    const q = selector => page.locator(selector);
    const action = name => q('.screen.active [data-trail="' + name + '"]').first();
    async function capture(name, selector) {
      if (!process.env.QA_OUTPUT_DIR) return;
      await fs.mkdir(process.env.QA_OUTPUT_DIR, { recursive: true });
      const subject = selector ? q(selector) : page;
      await subject.screenshot({ path: path.join(process.env.QA_OUTPUT_DIR, name + ".png") });
    }
    async function typeCorrect(count) {
      await q("#raceTyping").evaluate((card, count) => {
        const start = Number(card.querySelector(".current").dataset.charIndex);
        const chars = [...card.querySelectorAll(".typing-char")].slice(start, start + count);
        for (const char of chars) card.dispatchEvent(new KeyboardEvent("keydown", { key: char.textContent, bubbles: true, cancelable: true }));
      }, count);
    }
    async function guide() {
      await action("guide").click();
      await q("#fieldGuide").waitFor();
    }
    async function race(id) {
      await q('#fieldGuide [data-trail="field-race"][value="' + id + '"]').click();
      await q("#raceScreen.active[data-trail-race]").waitFor();
      await page.clock.fastForward(3500);
      await q('#raceTyping[aria-disabled="false"]').waitFor();
    }
    async function finishCapture() {
      const title = await q("#raceTitle").innerText();
      const pace = Number(title.match(/(\d+) WPM/)[1]);
      await typeCorrect(pace * 5 + 12);
      await page.clock.fastForward(61000);
      await q("#trailResultTitle").filter({ hasText: "joins your sanctuary" }).waitFor();
      await action("capture-look").click();
      await q("#adventureScreen.active").waitFor();
    }
    await page.goto(origin + "/#adventure");
    await q("#dashboardPlayerName").fill("Saddle Scout");
    await q("#saveDashboardPlayer").click();
    await guide();
    assert.equal(await q("#fieldGuideEntries article").count(), 10);
    assert.equal(await q("#fieldGuideEntries [data-trail=field-race]").count(), 1);
    await race("pebbleclub");
    await q("#raceTyping").press("~");
    await q("#trailEvent[data-kind=ready]").filter({ hasText: "Recovery boost ready" }).waitFor();
    await q("#trailBoost").click();
    await q("#trailEvent[data-kind=recovery]").filter({ hasText: "lost strides restored" }).waitFor();
    await q("#raceTyping").press("Backspace");
    await finishCapture();
    assert.match(await q("#trailSubtitle").innerText(), /Level 1 of 15/);
    await action("sanctuary").click();
    const rider = q('#habitatSettings [data-trail-change="rider"]');
    await rider.selectOption("ranger");
    await q('#habitatSettings canvas[aria-label*="ranger" i]').waitFor();
    await page.reload();
    await q("#sanctuaryScreen.active").waitFor();
    assert.equal(await rider.inputValue(), "ranger");
    await capture("saddlery", "#sanctuaryScreen");
    await guide();
    await race("pebbleclub");
    assert.match(await q("#raceCanvas").getAttribute("aria-label"), /riding Pebbleclub/);
    await page.clock.fastForward(8500);
    await typeCorrect(26);
    await q("#raceTyping").press("~");
    await q("#raceTyping").press("Backspace");
    await typeCorrect(1);
    await q("#trailEvent[data-kind=ability]").filter({ hasText: "Club rebound" }).waitFor();
    await page.clock.runFor(200);
    await capture("mounted-recovery", "#raceScreen .race-canvas-wrap");

    // A save made before field encounters existed can still collect every new mount after the summit.
    const seed = await fs.readFile(path.join(__dirname, "Fernflash-Level-5.dinobackup"));
    const { state, assets } = await readBackup(new Blob([seed]));
    const { settledSummit } = require("./adventure-checkpoints.json");
    state.adventureArchive = { profiles: { "trail-artist": settledSummit } };
    const archive = await makeBackup(state, key => assets.get(key));
    await page.goto(origin + "/?restore=expedition#ready");
    await q("#dashboardScreen.active").waitFor();
    await q("#browserBackupFile").setInputFiles({ name: "Summit.dinobackup", mimeType: "application/octet-stream", buffer: Buffer.from(await archive.arrayBuffer()) });
    await q("#confirmRestore").click();
    await page.waitForFunction(() => document.querySelector("#dashboardPlayerName")?.value === "Trail Artist");
    await q("#adventureButton").click();
    for (const encounter of FIELD_ENCOUNTERS) {
      await guide();
      await race(encounter.id);
      await finishCapture();
      assert.match(await q("#trailSubtitle").innerText(), /Summit reached/);
    }
    await guide();
    assert.match(await q("#fieldGuideCount").innerText(), /10 of 10 caught/);
    await capture("dinosaur-field-guide", "#fieldGuide");
    await action("close-guide").click();
    await action("sanctuary").click();
    await q("#sanctuaryScreen.active").waitFor();
    assert.equal(await q("#habitatCollection article").count(), 10);
    for (const value of ["", "saddle", "scout", "courier"]) {
      await rider.selectOption(value);
      await page.waitForFunction(value => {
        const label = document.querySelector("#habitatSettings canvas").getAttribute("aria-label");
        return value === "" ? label.includes("without a saddle") : value === "saddle" ? label.includes("with a saddle") : label.toLowerCase().includes(value);
      }, value);
    }
    assert.deepEqual(errors, []);
    console.log("PASS first catch, typo recovery and rider changes; legacy summit save catches and rides all ten.");
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
