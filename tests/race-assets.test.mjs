import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { RaceRenderer } from "../src/renderer.js";

test("the page scenery uses the valley without the decorative raptor, regardless of finishing place", () => {
  const read = file => readFileSync(new URL("../" + file, import.meta.url), "utf8");
  const html = read("index.html"), css = read("adventure.css");
  assert.match(html, /class="adventure-scenery"/);
  assert.match(css, /body\[data-screen\] \.adventure-scenery\s*\{[^}]+adventure-valley\.webp/);
  assert.doesNotMatch([html, css, read("styles.css"), read("src/mobile-handoff.css")].join("\n"), /adventure-foreground/);
});

test("the race loader shares pending and cached images, skips absent racers and retries missing art", async t => {
  const requests = [];
  const previous = globalThis.Image;
  globalThis.Image = class {
    set src(url) { requests.push(url); queueMicrotask(() => url === "missing" ? this.onerror() : this.onload()); }
  };
  t.after(() => { if (previous) globalThis.Image = previous; else delete globalThis.Image; });
  const racer = id => ({ id, animations: Object.fromEntries(["idle","run","win","boost","lose"].map(state =>
    [state, { file: ["boost","lose"].includes(state) ? id + state : id }])) });
  const renderer = new RaceRenderer({ getContext: () => ({}) }, {
    tracks: [{ id:"snow", layers:{ background:"snow.webp", foreground:null } }, { id:"sea", layers:{background:"sea.webp"} }],
    characters:["nova","pixel","bolt"].map(racer)
  });
  assert.deepEqual(requests, []);
  const field=[{characterId:"nova"},{characterId:"pixel"}];
  await Promise.all([renderer.loadRace("sea", field), renderer.loadRace("sea", field)]);
  await renderer.loadRace("sea", field);
  assert.deepEqual(requests, ["sea.webp","nova","pixel"]);
  await renderer.loadRace("snow", [{characterId:"bolt"}]);
  assert.deepEqual(requests.slice(3), ["snow.webp","bolt"]);
  await renderer.loadImage("missing");
  await renderer.loadImage("missing");
  assert.deepEqual(requests.slice(5), ["missing","missing"]);
});
