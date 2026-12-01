import { TypingSession } from "./typing.js";
import { FIELD_ENCOUNTERS, REWARDS, fieldEncounter, fieldUnlocked, reward } from "./expedition-roster.js";
export { FIELD_ENCOUNTERS, REWARDS, fieldEncounter, fieldUnlocked, portrait, reward } from "./expedition-roster.js";

export const REGIONS = ["Fern Trail", "River Crossing", "Summit Ridge"];
export const TIERS = ["I", "II", "III"];
export const BUILDS = [
  { id: "pond", name: "Watering hole", price: 30 },
  { id: "grove", name: "Fern grove", price: 60 },
  { id: "enclosure", name: "River enclosure", price: 100 },
];
export const LAYOUT = "three-valleys-01";
const rows = [
  [["Trailhead",50,"prehistoric-wilds"]], [["Fern Bend",43,"prehistoric-wilds"]],
  [["Creek Trail",28,"prehistoric-wetlands"],["Fern Trail",72,"prehistoric-wilds"]],
  [["Raptor Tracks",51,"prehistoric-wilds"]], [["Fern Lookout",55,"prehistoric-wilds"]],
  [["Riverbank",48,"prehistoric-wetlands"]], [["Reed Bend",42,"moonfen-mire"]],
  [["Shallow Ford",28,"prehistoric-wetlands"],["Reed Bank",72,"tempest-coast"]],
  [["Horn Tracks",50,"moonfen-mire"]], [["River Crossing",54,"prehistoric-wetlands"]],
  [["Ridge Foot",49,"prehistoric-canyon"]], [["Stone Steps",43,"glowcap-caverns"]],
  [["Ash Trail",28,"emberfall-caldera"],["Sunlit Spur",72,"eclipse-dunes"]],
  [["Summit Tracks",52,"prehistoric-canyon"]], [["Summit",50,"emberfall-caldera"]],
];
export const ROUTE = rows.map((row,i) => row.map(([name,x,track]) => ({
  id: name.toLowerCase().replaceAll(" ","-"), name, x, track, level:i+1, region:Math.floor(i/5),
  rival:(i+1)%5 === 0 ? REWARDS[Math.floor(i/5)].id : null,
})));
export function validateRoute(tracks) {
  const ids = new Set();
  if (ROUTE.length !== 15 || ROUTE[0].length !== 1 || ROUTE.at(-1).length !== 1) throw Error("Invalid expedition endpoints");
  ROUTE.forEach((row,i) => {
    if (!row.length) throw Error("Disconnected expedition");
    for (const s of row) {
      if (ids.has(s.id) || s.level !== i+1 || !tracks.includes(s.track) || s.rival !== ((i+1)%5 === 0 ? REWARDS[Math.floor(i/5)].id : null)) throw Error("Invalid stop " + s.id);
      ids.add(s.id);
    }
  });
  const catches = [...ROUTE.flat().map(stop => stop.rival).filter(Boolean), ...FIELD_ENCOUNTERS.map(site => site.id)];
  if (new Set(catches).size !== REWARDS.length || !REWARDS.every(dino => catches.includes(dino.id))) throw Error("Collectible missing from expedition");
  for (const site of FIELD_ENCOUNTERS) {
    if (!tracks.includes(site.track) || site.unlockLevel < 1 || site.unlockLevel > ROUTE.length) throw Error("Invalid field encounter " + site.id);
  }
}
const samples = [
  [
    "we run in the fern bed a red bug sits on a log the sun is warm and the trail is dry",
    "a frog sits by the ford we hop on flat stones and cross the cool blue creek",
    "we take the high path a hawk glides past the tall rocks the peak is up ahead",
  ],
  [
    "Beyond the fern bank, a small raptor watches. One leaf shakes, then another. Follow the prints back to camp!",
    "The reeds bend beside the river. Which stones are safe to cross? A silver fish slips into the shade.",
    "At dawn, the ridge turns gold. We climb past bright crystals, pause for water, and listen for a heavy step.",
  ],
  [
    "Expedition 17 reached the canopy at 6:45. Beneath a weather-beaten sign, the naturalist sketched an unfamiliar footprint.",
    "At the tributary, 3 explorers compared measurements. Could the current have displaced those remarkably symmetrical stones?",
    "Beyond switchback 12, the summit's silhouette emerged. Obsidian fragments glittered; a thunderous footfall interrupted the expedition.",
  ],
];
const journal = [
  "the mud is soft we can see each toe in the sand count the marks then draw them on the page",
  "At camp, we sketch a footprint. Count the toes, measure the heel, and turn the page for a second sketch.",
  "Field entry 24: compare the measurements, distinguish claw marks from pebbles, and describe the animal's probable direction.",
];
const stageLines = [
  ["follow the trail to a fern", "A curled leaf marks the trailhead.", "A spiral of bracken shelters the expedition's first marker."],
  ["a twig snaps as we run", "A twig snaps underfoot. Find your stride again.", "A misplaced footstep rattles the undergrowth; the trail widens ahead."],
  null,
  ["small tracks bend to the east", "Fresh claw marks appear beside the ferns.", "Parallel scratches converge at the fern-covered lookout."],
  ["a green crest lifts above the fern", "Fernflash darts out of the ferns and glances back.", "Fernflash accelerates through the canopy, its pale flank briefly visible."],
  ["we run past five flat stones", "Five flat stones lead down to the riverbank.", "Across 5 stepping-stones, a corridor of reeds opens toward the river."],
  ["cool reeds grow by the pool", "Bring a smooth stone home for the watering hole.", "Beyond the oxbow, polished river stones would line a sanctuary pool."],
  null,
  ["three horn marks cut the mud", "Three deep grooves lead toward the crossing.", "An asymmetric frill has brushed the reeds beside 3 parallel grooves."],
  ["a wide frill parts the reeds", "Mossback steps into the shallow ford.", "Mossback emerges from the tributary, scattering bright pebbles downstream."],
  ["the path lifts us to the ridge", "Above the river, a narrow trail climbs through pines.", "The ridge overlooks yesterday's crossing and a procession of distant peaks."],
  ["we climb the long stone stair", "The limestone staircase curves around a boulder.", "Weathered switchbacks reveal crystalline outcrops and extraordinary fossils."],
  null,
  ["warm ash lies by the peak", "A heavy track dents the ash below the summit.", "Beyond the last switchback, enormous footprints interrupt the volcanic scree."],
  ["a red jaw rises at the top", "Cinderjaw raises its bright muzzle over the summit.", "At the summit, Cinderjaw's copper-striped muzzle breaks through a swirl of ash."],
];
const median = values => {
  const sorted = [...values].sort((a,b)=>a-b);
  const mid = Math.floor(sorted.length/2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid-1]+sorted[mid])/2;
};
export const uid = () => globalThis.crypto?.randomUUID?.() || Array.from(crypto.getRandomValues(new Uint32Array(4)), n=>n.toString(16)).join("-");
export function newAdventure(racer) {
  return {version:1, expedition:"fern-river-summit", layout:LAYOUT, layoutVersion:1, run:uid(), level:1, tier:1, qualified:1,
    racer, tackRider:null, ability:null, owned:[], stones:0, built:[], forks:{}, clears:[], history:[], completions:[], frozen:null, fieldFrozen:{}, attempt:null, last:null};
}
export function currentStop(s) {
  const row=ROUTE[s.level-1];
  return row?.find(stop=>stop.id===s.forks[s.level]) || row?.[0];
}
export function course(s, {mode="strict", placement=0, baseline=0, encounter=null}={}) {
  const field=fieldEncounter(encounter);
  if (encounter && (!fieldUnlocked(s,field) || placement)) throw Error("This field encounter is unavailable.");
  if (field && s.fieldFrozen?.[field.id]) return s.fieldFrozen[field.id];
  if (!field && !placement && s.frozen) return s.frozen;
  const stop=field ? {...field, level:field.unlockLevel, rival:field.id} : currentStop(s);
  if (!stop) throw Error("This expedition is complete.");
  const tier=placement || s.tier;
  const prior=s.history.filter(r=>!r.assisted && r.tier===tier && r.mode===mode && r.wpm>0).slice(-5);
  const comfort=prior.length ? median(prior.map(r=>r.wpm)) : s.placementPace?.[tier] || baseline || [15,32,62][tier-1];
  const pace=Math.max(5,Math.min(300,Math.round(comfort * (stop.rival ? [0.9,0.95,1][stop.region] : 1))));
  const sample=samples[tier-1][stop.region];
  const second=samples[tier-1][(stop.region+1)%3];
  const journalStop=!field && !placement && !stageLines[stop.level-1];
  const opening=field?.opening[tier-1] || stageLines[stop.level-1]?.[tier-1] || journal[tier-1];
  const phrase=placement ? samples[tier-1].join(" ") : journalStop ? journal[tier-1]+" "+samples[tier-1][0] : opening+" "+sample+" "+second;
  const text=(phrase+" ").repeat(Math.ceil(2400/phrase.length)).trim();
  return {stop:stop.id, title:stop.name, level:stop.level, tier, track:stop.track, rival:placement?null:stop.rival, encounter:field?.id || null, mode:placement?"strict":mode,
    seconds:placement?30:stop.rival?60:45, pace, floor:[0.85,0.9,0.93][tier-1], text, placement,
    passageId:`${placement?"placement":journalStop?"trail-journal":stop.id}-t${tier}-v1`};
}
export function beginAttempt(s, options, expectedRun, expectedLevel) {
  if (s.run!==expectedRun || s.level!==expectedLevel) throw Error("Progress changed. Reopen your map.");
  const c=course(s,options);
  if (c.encounter) {
    (s.fieldFrozen ||= {})[c.encounter]=c;
  } else if (!c.placement) {
    s.frozen=c;
    if(ROUTE[s.level-1].length>1)s.forks[s.level]=c.stop;
  }
  s.attempt={id:uid(), run:s.run, course:c, racer:s.racer, rider:s.tackRider || null, ability:c.placement?null:s.ability};
  s.last=null;
  return s.attempt;
}

export class TrailSession extends TypingSession {
  constructor(attempt) {
    super(attempt.course.text,{ignoreMistakes:attempt.course.mode==="flow"});
    this.course=attempt.course; this.ability=attempt.ability;
    this.debt=0; this.burst=0; this.spent=false; this.boosted=false;
    this.streak=0; this.completedWords=0; this.dirty=new Set(); this.effect=null;
    this.shortSteps=0; this.brakeStart=null; this.misspelled=new Set();
    this.wordAt=[]; this.ends=[]; this.letters=[];
    for (const [word,match] of [...this.text.matchAll(/\S+\s*/g)].entries()) {
      const end=match.index+match[0].trimEnd().length;
      for(let i=match.index;i<match.index+match[0].length;i++)this.wordAt[i]=word;
      this.ends.push(end);
      this.letters.push((match[0].match(/[a-z]/gi)||[]).length);
    }
    this.markedWord=this.ends.slice(0,5).reduce((best,_,i)=>this.wordLength(i)>this.wordLength(best)?i:best,0);
  }
  wordLength(i) {return this.ends[i]-(i?this.ends[i-1]+1:0);}
  remaining(now) {return Math.max(0,this.course.seconds-(now-this.startTime)/1000);}
  get distance() {return Math.max(0,this.correctCharacters+this.burst-this.debt);}
  get skillUsed() { return this.spent || this.shortSteps > 0; }
  get assisted() {return this.boosted || this.skillUsed;}
  skillCue() {
    if (this.ability==="fernflash") return Math.min(5,this.streak)+"/5 clean words";
    if (this.ability==="reedrunner") return this.shortSteps+"/3 short words";
    if (this.ability==="frostdome") return Math.min(20,this.correctCharacters)+"/20 correct characters";
    return reward(this.ability)?.cue || "";
  }
  notify(kind,name,detail,now) {
    this.effect={kind,name,detail,now,serial:(this.effect?.serial || 0)+1};
  }
  strideBonus(strides,now) {
    this.burst+=strides;
    this.spent=true;
    this.notify("ability",reward(this.ability).skill,`+${strides} strides`,now);
  }
  cleanWord(word,now) {
    if (this.spent) return;
    const letters=this.letters[word];
    const elapsed=(now-this.startTime)/1000;
    switch (this.ability) {
      case "fernflash":
        if (this.streak>=5) this.strideBonus(3,now);
        break;
      case "cinderjaw":
        if (word===this.markedWord) this.strideBonus(3,now);
        break;
      case "dawncrest":
        if (elapsed<=8) this.strideBonus(3,now);
        break;
      case "reedrunner":
        if (letters>0 && letters<=4) {
          this.burst++; this.shortSteps++;
          this.spent=this.shortSteps===3;
          this.notify("ability","Reed steps",`Short word ${this.shortSteps} of 3 · +1 stride`,now);
        }
        break;
      case "sailfin":
        if (elapsed>=this.course.seconds/2) this.strideBonus(4,now);
        break;
      case "starneck":
        if (word>0 && letters>=this.letters[word-1]+2) this.strideBonus(Math.min(6,letters),now);
        break;
    }
  }
  type(key,now=performance.now()) {
    if (now<this.startTime || !this.remaining(now)) return false;
    const index=this.index, errors=this.errors, word=this.wordAt[index];
    const ok=super.type(key,now);
    if(this.course.placement) return ok;
    if(this.ability==="pebbleclub" && !this.spent) {
      if(this.errors>errors) this.misspelled.add(index);
      if(ok && this.misspelled.has(index)) {
        this.debt=0;this.burst+=2;this.spent=true;
        this.notify("ability","Club rebound","Misspelling corrected · stumble cleared · +2 strides",now);
      }
    }
    if(this.errors>errors && !this.dirty.has(word)) {
      this.dirty.add(word); this.streak=0;
      if(this.ability==="mossback" && !this.spent){this.spent=true;this.notify("ability","Frill shield","First stumble absorbed",now);}
      else this.debt=2.5;
    }
    if(ok && this.ability==="frostdome" && !this.spent && this.correctCharacters>=20) {
      this.spent=true;this.brakeStart=(now-this.startTime)/1000;
      this.notify("ability","Glacier brake","Rivals slowed by 25% for eight seconds",now);
    }
    if(this.index===this.ends[word] && word>=this.completedWords) {
      this.completedWords=word+1;
      this.streak=this.dirty.has(word)?0:this.streak+1;
      if(this.streak>0) this.cleanWord(word,now);
    }
    return ok;
  }
  backspace(now=performance.now()) {if(now>=this.startTime && this.remaining(now))super.backspace(now);}
  boost(now) {
    if (this.course.placement || this.boosted || this.debt<=0 || now<this.startTime || !this.remaining(now)) return false;
    this.boosted=true;this.debt=0;
    if(this.ability==="sunplate") {
      this.spent=true;this.burst+=3;
      this.notify("recovery","Solar reserve","Misspelling recovery · lost strides restored, +3 bonus strides",now);
    } else {
      this.notify("recovery","Adrenaline Boost","Misspelling recovery · 2.5 lost strides restored",now);
    }
    return true;
  }
  rivalDistance(seconds,pace=this.course.pace) {
    const slowed=this.brakeStart===null ? 0 : Math.max(0,Math.min(8,seconds-this.brakeStart));
    return pace*(seconds-slowed*0.25)/12;
  }
  summary() {
    return {correct:this.correctCharacters, keys:this.totalKeystrokes, wpm:this.correctCharacters*12/this.course.seconds,
      accuracy:this.accuracy, distance:this.distance, rivalDistance:this.rivalDistance(this.course.seconds), assisted:this.assisted,
      skillUsed:this.skillUsed?this.ability:null, recoveryUsed:this.boosted, place:this.place, fieldSize:this.fieldSize};
  }
}
export function settle(s,id,stats) {
  if(s.last?.id===id) return s.last;
  if(!s.attempt || s.attempt.id!==id || s.attempt.run!==s.run) return null;
  const c=s.attempt.course;
  const eligible=stats.keys>0 && stats.correct>0;
  const gap=stats.distance-stats.rivalDistance;
  const win=eligible && (!c.rival || (gap>0 && stats.accuracy>=c.floor));
  const accuracyBonus=eligible && stats.accuracy>=Math.min(.99,c.floor+.1);
  const earned=!c.placement && eligible ? 10+(accuracyBonus?2:0) : 0;
  const comparable=s.history.filter(r=>r.tier===c.tier && r.passageId===c.passageId && r.mode===c.mode && r.seconds===c.seconds &&
    r.assisted===stats.assisted && (r.skillUsed||null)===(stats.skillUsed||null) && Boolean(r.recoveryUsed)===Boolean(stats.recoveryUsed));
  const previous=comparable.length ? Math.max(...comparable.map(r=>r.wpm)) : null;
  const result={...stats,id,level:c.level,tier:c.tier,seconds:c.seconds,mode:c.mode,passageId:c.passageId,placement:c.placement,
    rival:c.rival, encounter:c.encounter || null, floor:c.floor, pace:c.pace, eligible,win,gap,earned,previous,newCapture:false};
  if(c.placement){
    result.qualified=eligible && stats.wpm>=(c.tier===3?60:30) && stats.accuracy>=(c.tier===3?.95:.9);
    if(result.qualified){s.qualified=Math.max(s.qualified,c.tier);s.tier=c.tier;(s.placementPace||={})[c.tier]=stats.wpm;s.frozen=null;}
  }else{
    s.stones+=earned;
    if(eligible){s.history.push(result);if(s.history.length>600)s.history.shift();}
    if(win){
      if(c.rival && !s.owned.includes(c.rival)){s.owned.push(c.rival);result.newCapture=true;}
      if (c.encounter) {
        delete s.fieldFrozen[c.encounter];
      } else {
        s.clears.push({level:c.level,stop:c.stop,tier:c.tier});s.level++;s.frozen=null;
        if(s.level===16){s.completions.push({run:s.run,tier:Math.min(...s.clears.map(r=>r.tier)),layout:s.layout});s.qualified=Math.min(3,Math.max(s.qualified,s.tier+1));}
      }
    }
  }
  s.attempt=null;s.last=result;return result;
}
export function buyHabitat(s,id) {
  const build=BUILDS.find(b=>b.id===id);
  if(!build || s.built.includes(id) || s.stones<build.price)return false;
  s.stones-=build.price;s.built.push(id);return true;
}
export function rematch(s,tier) {
  if(s.level!==16 || !Number.isInteger(tier) || tier<1 || tier>s.qualified)return;
  Object.assign(s,{run:uid(),level:1,tier,clears:[],forks:{},attempt:null,frozen:null,fieldFrozen:{},last:null});
}

