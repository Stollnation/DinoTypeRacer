import { TrailSession, portrait, reward, REWARDS } from "./adventure.js";
import { drawMountTack, RIDERS } from "./mounts.js";

const $=id=>document.getElementById(id);
let noticeTimer, shownEffect, recoveryAvailable;
function showTrailNotice(title, message, kind) {
  const el=$("trailEvent");
  clearTimeout(noticeTimer);
  el.querySelector("strong").textContent=title;
  el.querySelector("span").textContent=message;
  el.dataset.kind=kind;
  noticeTimer=setTimeout(()=>{
    delete el.dataset.kind;
    el.querySelector("strong").textContent="";
    el.querySelector("span").textContent="";
  },4000);
}
export function createTrailRace(attempt,appearance,name,manifest,renderer) {
  const c=attempt.course,session=new TrailSession(attempt);
  clearTimeout(noticeTimer);
  delete $("trailEvent").dataset.kind;
  for(const child of $("trailEvent").children)child.textContent="";
  shownEffect=null;recoveryAvailable=false;
  renderer.setTrack(c.track);
  renderer.drawMountTack=drawMountTack;
  renderer.trailCharacters??=REWARDS.map(r=>{
    const file=`assets/characters/expedition/${r.id}-race.webp`;
    const animation={file,frames:1,fps:1};
    return {id:r.id,displayName:r.name,renderSize:122,raceScale:2,footAnchorY:365,animations:{run:animation,idle:animation,win:animation}};
  });
  const player={id:"player",name,characterId:appearance.id,progress:0,rider:reward(appearance.id)?attempt.rider:null};
  const field=c.rival?[c.rival]:manifest.characters.filter(r=>!r.custom && r.id!==appearance.id).slice(0,3).map(r=>r.id);
  const rivals=c.placement?[]:field.map((id,i)=>({id:"trail-"+i,characterId:id,name:renderer.character(id).displayName,
    targetWpm:c.pace*(c.rival?1:[.88,1,1.08][i]),progress:0}));
  $("raceScreen").removeAttribute("data-challenge");
  $("raceScreen").setAttribute("data-trail-race","");
  $("raceModeLabel").textContent=c.placement?"Adventure · Unassisted placement":`${c.encounter?"Field encounter":"Adventure · Level "+c.level} · ${renderer.track().displayName}`;
  $("raceTitle").textContent=c.placement?`Placement · Ascension ${c.tier===2?"II":"III"}`:c.rival?`Race ${reward(c.rival).name} · ${c.pace} WPM · ${Math.round(c.floor*100)}% target`:c.title;
  $("raceAccuracyLabel").textContent="Accuracy"; $("raceWpm").textContent="0"; $("raceAccuracy").textContent="—";
  $("racePlace").textContent="—"; $("challengeClock").textContent=c.seconds===60?"1:00":"0:"+c.seconds;
  $("challengeClockStat").classList.remove("hidden");
  $("racePlaceStat").classList.toggle("hidden",Boolean(c.placement));
  for(const id of ["challengeTextAccuracyStat","raceLastResultsButton","raceProgressStat","challengeResultOverlay"])$(id).classList.add("hidden");
  const rider=RIDERS.find(option=>option.id===player.rider);
  const mount=rider?rider.name+" riding "+appearance.displayName:appearance.displayName;
  $("raceCanvas").setAttribute("aria-label",c.placement?"Solo placement course · "+mount:`${mount} and ${field.length} trail rivals`);
  $("racePauseButton").disabled=false;$("trailHud").hidden=Boolean(c.placement);
  $("raceHint").textContent="Type when the countdown ends.";
  $("trailSkillPortrait").hidden=!attempt.ability;
  if(attempt.ability)$("trailSkillPortrait").src=portrait(attempt.ability);
  refreshTrailHud(session);
  return {session,player,rivals};
}

export function refreshTrailHud(s) {
  const skill=reward(s.ability);
  const cue=skill?s.skillCue():"";
  const status=skill?skill.skill+" · "+(s.spent?"used":cue):"Adrenaline";
  if($("trailSkillStatus").textContent!==status)$("trailSkillStatus").textContent=status;
  const ticks=$("trailSprintTicks");
  ticks.hidden=s.ability!=="fernflash";
  if(!ticks.hidden)Array.from(ticks.children).forEach((tick,i)=>tick.classList.toggle("lit",s.spent || i<s.streak));
  $("trailBoost").disabled=s.boosted || !s.debt;
  $("trailBoostHint").textContent=s.boosted?"Boost used":s.debt?"Stumble! Recover your lost strides.":"Ready after a stumble";
  if(s.effect && shownEffect!==s.effect){
    shownEffect=s.effect;
    showTrailNotice(s.effect.name,s.effect.detail,s.effect.kind);
  }else if(s.debt && !s.boosted && !recoveryAvailable){
    showTrailNotice("Recovery boost ready","Typing slip! Use Adrenaline Boost to regain lost ground.","ready");
  }
  recoveryAvailable=Boolean(s.debt && !s.boosted);
}

export function drawTrailFrame(s,player,rivals,renderer,now) {
  const seconds=Math.min(s.course.seconds,Math.max(0,(now-s.startTime)/1000));
  const distances=rivals.map(r=>s.rivalDistance(seconds,r.targetWpm));
  const leader=Math.max(s.distance,...distances,1);
  const scale=leader+Math.max(s.course.pace/12,leader/Math.max(1,seconds))*(s.course.seconds-seconds);
  player.progress=s.distance/scale;player.trailEffect=s.effect;
  rivals.forEach((r,i)=>{r.progress=distances[i]/scale;});
  s.place=1+distances.filter(d=>d>s.distance).length;s.fieldSize=rivals.length+1;
  $("racePlace").textContent=`${s.place} / ${s.fieldSize}`;
  $("raceWpm").textContent=Math.round(seconds?s.correctCharacters*12/seconds:0);
  $("raceAccuracy").textContent=s.totalKeystrokes?Math.round(s.accuracy*100)+"%":"—";
  const left=Math.ceil(s.course.seconds-seconds);
  $("challengeClock").textContent=`${Math.floor(left/60)}:${String(left%60).padStart(2,"0")}`;
  renderer.draw({racers:rivals,player,time:now});
  return seconds>=s.course.seconds;
}
