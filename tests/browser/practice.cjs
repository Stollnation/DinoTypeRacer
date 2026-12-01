const assert = require("node:assert/strict");
const { chromium, executablePath } = require("./chrome.cjs");
const localGame = require("./local-game.cjs");
const origin = "http://127.0.0.1:4187";
const endpoint = "/.netlify/functions/challenge-leaderboard";

(async () => {
  const browser = await chromium.launch({ executablePath });
  try {
    const ctx = await browser.newContext();
    await localGame(ctx);
    const p = await ctx.newPage(), requests = [], errors = [];
    p.on("request", r => requests.push(r));
    p.on("pageerror", e => errors.push(e.message));
    const boardCalls = () => requests.filter(r => new URL(r.url()).pathname === endpoint);
    await p.goto(origin + "/practice/");
    const letters = p.getByLabel("Type the highlighted letter");
    await p.locator("#letters:enabled").waitFor();
    assert.equal(await p.getByLabel("Racer nickname").count(), 0);
    await letters.press("~");
    assert.match(await p.locator("#hint").innerText(), /Backspace/);
    await letters.press("Backspace");
    const passage = await p.locator("#passage").textContent();
    await letters.pressSequentially(passage);
    await p.getByRole("button", {name:"Race again"}).click();
    await p.locator("#letters:enabled").waitFor();
    assert.notEqual(await p.locator("#passage").textContent(), passage);
    await p.reload(); await p.locator("#letters:enabled").waitFor();
    assert.deepEqual(await p.evaluate(() => [localStorage.length, sessionStorage.length]), [0,0]);
    assert.ok(requests.every(r => r.method() === "GET" && new URL(r.url()).origin === origin &&
      /^\/(practice\/|assets\/|src\/)/.test(new URL(r.url()).pathname)));
    assert.equal(boardCalls().length, 0);
    console.log("Practice: typo, correction, finish, replay and reload; static files only, no storage or leaderboard.");
    // Even when the classroom service is online, joining stays disabled.
    await ctx.route("**/api/classroom", r => r.fulfill({ json: {version:1} }));
    await ctx.route("**" + endpoint, r => r.fulfill({ json:r.request().method() === "POST" ? {available:false} : {records:[],plays:0} }));
    await p.goto(origin); await p.locator("#dashboardScreen.active").waitFor();
    const join = p.getByRole("button", {name:"Join race",exact:true});
    assert.ok(await join.isVisible() && await join.isDisabled());
    await p.getByRole("textbox", {name:"Racer nickname",exact:true}).fill("Sample Student");
    await p.getByRole("button", {name:"Save player",exact:true}).click();
    await p.locator("#challengeButton:enabled").waitFor();
    assert.ok(await join.isVisible() && await join.isDisabled());
    assert.equal(await p.locator("#dailyRoom[open]").count(), 0);
    assert.equal(boardCalls().length, 0);
    assert.deepEqual(await p.evaluate(() => Object.keys(localStorage).filter(k=>k.startsWith("dino-challenge-owner:"))), []);
    await p.getByRole("link", {name:/Practice Race/}).first().click();
    await p.locator("#letters:enabled").waitFor();
    assert.equal(boardCalls().length, 0);
    await p.goto(origin + "/#challenge");
    await p.locator("#challengeScreen.active").waitFor();
    assert.match(await p.locator("#challengePostingNotice").innerText(), /posts your score publicly as Sample Student/);
    assert.ok(!boardCalls().some(r => r.method() === "POST"));
    assert.deepEqual(errors, []);
    console.log("Ready: Join race stays disabled and Save player stays local. Challenge accepts the nickname without reserving it.");
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
