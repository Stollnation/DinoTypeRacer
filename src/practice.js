// Standalone student entry point: do not bootstrap profiles, classrooms or Challenge services.
import { CONFIG } from "./config.js";
import { TypingSession, ordinal } from "./typing.js";
import { createAiRacers, updateAi } from "./ai.js";
import { rankRace } from "./championship.js";
import { RaceRenderer } from "./renderer.js";

const $ = id => document.getElementById(id);
const letters = $("letters"), again = $("again");
const instructions = "You’re in the bottom lane. The first letter starts the race.";
let renderer, manifest, session, player, rivals, frame, hiddenAt;
let round = Math.floor(Math.random() * CONFIG.quickRaceParagraphs.length);

function draw(now) {
  player.progress = session.progress;
  for (const rival of rivals) updateAi(rival, session.elapsed(now), session.text.length);
  renderer.draw({ racers:rivals, player, time:now, countdown:session.startTime === null });
}

function animate(now) {
  if (document.hidden || session.finished) return;
  draw(now);
  frame = requestAnimationFrame(animate);
}

function showText(now) {
  $("done").textContent = session.text.slice(0, session.index);
  $("next").textContent = session.text.charAt(session.index);
  $("next").classList.toggle("missed", Boolean(session.errorChar));
  $("rest").textContent = session.text.slice(session.index + 1);
  $("stats").textContent = Math.round(session.wpm(now)) + " WPM · " + Math.round(session.accuracy * 100) + "% accuracy";
}

async function start() {
  again.hidden = true;
  letters.disabled = true;
  letters.value = "";
  hiddenAt = null;
  const passage = CONFIG.quickRaceParagraphs[round++ % CONFIG.quickRaceParagraphs.length];
  session = new TypingSession(passage);
  player = { id:"player", name:"You", characterId:"nova", progress:0 };
  rivals = createAiRacers({ mode:"fixed", baselineWpm:30, fixedRatio:1, passageId:passage, characters:manifest.characters, playerCharacterId:player.characterId });
  try {
    await renderer.loadRace(renderer.currentTrackId, [player, ...rivals]);
  } catch {
    $("hint").textContent = "The track didn’t load. Check your connection and try again.";
    again.textContent = "Retry track"; again.hidden = false;
    return;
  }
  again.textContent = "Race again";
  const now = performance.now();
  draw(now); showText(now);
  $("hint").textContent = instructions;
  letters.disabled = false;
  letters.focus({preventScroll:true});
}

letters.addEventListener("input", event => {
  if (!session || session.finished || event.isComposing) return;
  const now = performance.now(), first = session.startTime === null;
  if (session.errorChar) {
    if (!letters.value) session.backspace(now);
  } else {
    for (const char of letters.value) {
      session.type(char, now);
      if (session.errorChar || session.finished) break;
    }
  }
  letters.value = session.errorChar;
  showText(now);
  if (session.finished) {
    cancelAnimationFrame(frame); draw(now);
    const place = rankRace(player, rivals, session.elapsed(now)).find(r => r.id === player.id).place;
    $("hint").textContent = "Finish! You placed " + ordinal(place) + ". Your score was not posted or saved.";
    letters.disabled = true; again.hidden = false; again.focus({preventScroll:true});
  } else {
    $("hint").textContent = session.errorChar ? "Wrong letter. Press Backspace and try the highlighted letter again." : "Keep going!";
    if (first && session.startTime !== null) frame = requestAnimationFrame(animate);
  }
});
again.addEventListener("click", start);
document.addEventListener("visibilitychange", () => {
  if (session?.startTime == null || session.finished) return;
  if (document.hidden) { hiddenAt = performance.now(); cancelAnimationFrame(frame); }
  else if (hiddenAt !== null) {
    session.startTime += performance.now() - hiddenAt; hiddenAt = null;
    frame = requestAnimationFrame(animate);
  }
});

async function init() {
  const response = await fetch("assets/manifest.json", {credentials:"omit"});
  if (!response.ok) throw Error("Missing game artwork");
  manifest = await response.json();
  renderer = new RaceRenderer(document.querySelector("canvas"), manifest);
  renderer.reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  renderer.setTrack("prehistoric-wilds");
  await start();
}
init().catch(() => { $("hint").textContent = "The practice track couldn’t load. Check your connection and reload to try again."; });
