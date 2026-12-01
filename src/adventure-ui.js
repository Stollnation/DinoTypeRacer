import { BUILDS, FIELD_ENCOUNTERS, REGIONS, REWARDS, ROUTE, TIERS, beginAttempt, buyHabitat, course, currentStop, fieldUnlocked, portrait, rematch, reward, settle } from "./adventure.js";
import { adventureStore } from "./adventure-store.js";
import { RIDERS, renderMountPreview } from "./mounts.js";

const $=id=>document.getElementById(id);
const escape=value=>String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const button=(action,label,primary=false,value="")=>`<button type="button" class="${primary?"primary":"secondary"}" data-trail="${action}" value="${escape(value)}">${escape(label)}</button>`;
const select=(label,action,items,value)=>`<label>${label}<select data-trail-change="${action}">${items.map(i=>`<option value="${escape(i.id)}" ${i.id===value?"selected":""}>${escape(i.name)}</option>`).join("")}</select></label>`;
export function bindAdventure({profile,characters,show,launch,workshop,notice,canOpen,imported}) {
  const db=adventureStore(key=>imported()?.profiles?.[key.split("/").at(-1)]);
  const storeKey=key=>(imported()?.generation||"original")+"/"+key;
  let state, saved=true, busy=false, activeKey, view, inspected=null;
  const identity=()=>profile().key;
  const ownedRacers=()=>[...characters(),...REWARDS.filter(r=>state.owned.includes(r.id)).map(r=>({id:r.id,displayName:r.name,portrait:portrait(r.id)}))];
  const appearance=()=>ownedRacers().find(r=>r.id===state.racer) || characters()[0];
  const options=()=>({mode:profile().mode,baseline:profile().baseline});
  const tierName=t=>`Ascension ${TIERS[t-1]}`;
  async function update(fn, key=identity()) {
    const result=await db.change(storeKey(key),profile().racer,fn);
    if(key!==identity())return false;
    activeKey=key;state=result.state;saved=result.saved;return true;
  }
  function draw(screen,focus=true,historyMode="push"){
    view=screen;
    if(screen==="trailResult" && !state.last)screen=view="adventure";
    if(screen==="adventure")renderMap();
    if(screen==="sanctuary")renderSanctuary();
    if(screen==="trailResult")renderResult();
    show(screen,{historyMode});
    if(screen==="adventure" || screen==="sanctuary")refreshEquipment(screen);
    const el=$(screen+"Screen");
    el.querySelector(".trail-save").textContent=saved?"":"Storage unavailable. This visit’s progress lasts only in this tab.";
    if(focus)el.querySelector("[data-trail-focus],h2")?.focus({preventScroll:true});
    if(screen==="adventure"){
      const map=$("trailChart"),marker=map.querySelector('[aria-current="step"]')||map.querySelector("button");
      if(marker){map.scrollTop=marker.offsetTop-map.clientHeight/2;if(focus)marker.focus({preventScroll:true});}
    }
  }
  async function open(screen="adventure",historyMode="push"){
    if(!profile().name || !canOpen())return;
    $("fieldGuide").hidden=true;
    if(await update(()=>{})){inspected=null;draw(screen,true,historyMode);}
  }
  function racerControls(){
    const a=appearance();
    const looks=ownedRacers().map(r=>({id:r.id,name:r.displayName}));
    const missing=a.id!==state.racer;
    const skills=[{id:"",name:"No signature ability"},...REWARDS.filter(r=>state.owned.includes(r.id)).map(r=>({id:r.id,name:r.name+" · "+r.skill}))];
    return `<div class="trail-loadout"><img alt="${escape(a.displayName)}" src="${escape(a.portrait)}"><div>${select("Racer","racer",looks,a.id)}${select("Ability","ability",skills,state.ability||"")}</div></div>
    <div class="tack-fitting" hidden><canvas width="560" height="320" role="img"></canvas>
    ${select("Saddle and rider","rider",[{id:"",name:"Bare dinosaur"},{id:"saddle",name:"Saddle only"},...RIDERS],state.tackRider||"")}</div>
    ${missing?"<p>Drawing unavailable on this browser. Relink its artwork in the workshop.</p>":""}${button("workshop",missing?"Relink drawing":"Racer workshop")}`;
  }
  function refreshEquipment(screen){
    const look=appearance(), panel=$(screen==="adventure"?"trailSettings":"habitatSettings");
    const image=panel.querySelector(".trail-loadout img");
    image.src=look.portrait;image.alt=look.displayName;
    panel.querySelector('[data-trail-change="racer"]').value=look.id;
    panel.querySelector('[data-trail-change="ability"]').value=state.ability||"";
    panel.querySelector('[data-trail-change="rider"]').value=state.tackRider||"";
    const fitting=panel.querySelector(".tack-fitting");
    fitting.hidden=!reward(look.id) || !state.owned.includes(look.id);
    if(fitting.hidden)return;
    const canvas=fitting.querySelector("canvas");
    const rider=RIDERS.find(r=>r.id===state.tackRider);
    canvas.setAttribute("aria-label",rider?rider.name+" riding "+look.displayName:look.displayName+(state.tackRider==="saddle"?" with a saddle":" without a saddle"));
    void renderMountPreview(canvas,look.id,state.tackRider||null);
  }
  function renderFieldGuide(){
    $("fieldGuideCount").textContent=`${state.owned.length} of ${REWARDS.length} caught. Field encounters are optional races that keep your place on the trail.`;
    $("fieldGuideEntries").innerHTML=REWARDS.map(d=>{
      const field=FIELD_ENCOUNTERS.find(e=>e.id===d.id);
      const stop=field?null:ROUTE.flat().find(n=>n.rival===d.id);
      const owned=state.owned.includes(d.id);
      const active=field?fieldUnlocked(state,field):stop?.level===state.level;
      const action=field?button("field-race",owned?"Race again":"Race to catch",true,d.id):button("race","Race to catch",true);
      const challenge=active?course(state,{...options(),mode:state.mode||profile().mode,encounter:field?.id}):null;
      const target=challenge?`<small>${challenge.seconds}s · Rival ${challenge.pace} WPM · ${Math.round(challenge.floor*100)}% accuracy</small>`:"";
      const location=field?field.name:stop.name;
      const status=owned?"Caught":active?"Available":"Level "+(field?field.unlockLevel:stop.level);
      return `<article><div class="guide-portrait"><img src="${portrait(d.id)}" alt="" loading="lazy"><span>${status}</span></div>
        <small>${escape(d.species)} · ${escape(location)}</small><h4>${escape(d.name)}</h4><p><strong>${escape(d.skill)}</strong> · ${escape(d.cue)}</p>${target}${active?action:""}</article>`;
    }).join("");
  }
  function mapMarkup(){
    const h=ROUTE.length*83+35, y=level=>(15-level)*83+40;
    const lines=[];
    for(const row of ROUTE.slice(1))for(const to of row)for(const from of ROUTE[to.level-2]){
      const traveled=state.clears.some(c=>c.stop===from.id) && (state.clears.some(c=>c.stop===to.id) || state.level===to.level);
      lines.push(`<line class="${traveled?"traveled":""}" x1="${from.x}" y1="${y(from.level)}" x2="${to.x}" y2="${y(to.level)}"/>`);
    }
    const nodes=ROUTE.flat().map(n=>{
      const isCurrent=n.level===state.level && (!state.forks[n.level] || state.forks[n.level]===n.id);
      const cleared=state.clears.some(c=>c.stop===n.id);
      const img=n.rival?portrait(n.rival):isCurrent?appearance().portrait:"";
      const label=n.rival?reward(n.rival).name:n.name;
      return `<button type="button" data-trail="inspect" value="${n.id}" class="trail-node ${cleared?"cleared":""} ${isCurrent?"current":""} ${n.rival?"encounter":""}" style="left:${n.x}%;top:${y(n.level)}px" ${isCurrent?'aria-current="step"':""} aria-label="Level ${n.level}, ${label}, ${cleared?"cleared":isCurrent?"current":"upcoming"}"><span>${img?`<img src="${escape(img)}" alt="" class="${n.rival&&!state.owned.includes(n.rival)?"silhouette":""}">`:cleared?"✓":n.level}</span><b>${n.level} · ${label}</b></button>`;
    }).join("");
    return `<div class="trail-paper" style="height:${h}px"><svg aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 100 ${h}">${lines.join("")}</svg>${nodes}</div>`;
  }
  function renderMap(){
    const n=currentStop(state),c=n?course(state,{...options(),mode:state.mode||profile().mode}):null;
    const next=n && REWARDS[n.region],preview=inspected||n;
    $("trailPlayer").textContent=profile().name+" · "+state.stones+" stones";
    $("trailHeading").textContent=n?REGIONS[n.region]:"Expedition complete";
    $("trailSubtitle").textContent=n?`Level ${state.level} of 15 · ${tierName(state.tier)}`:`Summit reached · ${tierName(state.completions.at(-1).tier)} clear`;
    $("trailChart").innerHTML=mapMarkup();
    const choices=n && ROUTE[n.level-1].length>1 && !state.frozen ? select("Choose a trail","fork",ROUTE[n.level-1],n.id):"";
    const target=n?.rival?`Finish ahead of ${next.name} at ${c.pace} WPM with at least ${Math.round(c.floor*100)}% accuracy.`:"Finish the round with correct text to advance, in any place.";
    const tiers=Array.from({length:state.qualified},(_,i)=>({id:String(i+1),name:tierName(i+1)}));
    $("trailBrief").innerHTML=n?`<div class="trail-kicker">Next race · ${c.seconds} seconds</div><h3>${n.name}</h3><p>${target} Earn 10 stones, plus 2 for ${Math.round(Math.min(.99,c.floor+.1)*100)}% accuracy.</p>${choices}
      ${button("race",(state.frozen?"Retry":state.level===1?"Race":"Continue ·")+" level "+state.level,true)}
      <div class="trail-preview"><img class="${state.owned.includes(next.id)?"":"silhouette"}" src="${portrait(next.id)}" alt=""><div><small>Encounter · Level ${(n.region+1)*5}</small><strong>${next.name}</strong>${next.skill}</div></div>`
      :`<h3>Summit reached</h3><p>${state.owned.length} of ${REWARDS.length} dinosaurs caught. Open the field guide to find more encounters, or replay the trail.</p>${select("Rematch difficulty","rematch-tier",tiers,String(Math.min(state.qualified,state.tier+1)))}${button("rematch","Start rematch",true)}`;
    if(n){
      const active=reward(state.ability);
      $("trailBrief").insertAdjacentHTML("beforeend",`<p class="trail-ready-racer"><img src="${escape(appearance().portrait)}" alt="">${escape(appearance().displayName)} · ${active?active.skill:"No signature ability"}</p>`);
      if(n.level===1)$("trailBrief").insertAdjacentHTML("beforeend",button("placement",state.qualified>=2?"Try Ascension III placement":"Find my difficulty"));
    }
    if(state.last)$("trailBrief").insertAdjacentHTML("beforeend",button("last",state.last.newCapture&&!state.last.chosen?"Choose capture reward":"Last result"));
    $("trailInspection").textContent=inspected?`Level ${preview.level} · ${preview.name}. ${preview.rival?reward(preview.rival).cue:"An ordinary trail race."}`:"";
    $("trailSettings").innerHTML=racerControls()+(n?`<div class="trail-options">${select("Typing mode","mode",[{id:"strict",name:"Strict"},{id:"flow",name:"Flow"}],state.frozen?.mode||state.mode||profile().mode)}
      ${select("Difficulty","tier",tiers,String(state.tier))}
      ${select("Recovery shortcut","boost-key",[{id:"",name:"Button only"},{id:"F2",name:"F2"},{id:"Tab",name:"Tab (Shift+Tab to leave)"}],state.boostKey||"")}
      ${n.rival?button("ease","Lower rival pace by 5 WPM"):""}
      ${n.level>1?button("placement",state.qualified>=2?"Try Ascension III placement":"Find my difficulty"):""}
      </div>`:"");
    if(!$("fieldGuide").hidden)renderFieldGuide();
  }
  function renderSanctuary(){
    $("habitatPlayer").textContent=profile().name+" · "+state.stones+" stones";
    $("habitatScene").classList.toggle("herd",state.owned.length>3);
    $("habitatScene").innerHTML=state.built.map(id=>`<span class="habitat-${id}" role="img" aria-label="${BUILDS.find(b=>b.id===id).name}"></span>`).join("")+
      state.owned.map(id=>`<img src="${portrait(id)}" alt="${reward(id).name}">`).join("");
    $("collectionHeading").textContent=`Your dinosaurs · ${state.owned.length}/${REWARDS.length}`;
    $("habitatCollection").innerHTML=state.owned.length?state.owned.map(id=>{
      const r=reward(id);return `<article><img src="${portrait(id)}" alt=""><div><small>${r.species}</small><h4>${r.name}</h4><p><strong>${r.skill}</strong> · ${r.cue}</p>${button("wear","Saddle & ride "+r.name,false,id)} ${button("equip","Use "+r.skill,false,id)}</div></article>`;
    }).join(""):"<p>Win a race against a wild dinosaur to bring it home.</p>"+button("guide","Find a dinosaur",true);
    $("habitatBuilds").innerHTML=BUILDS.map(b=>`<button type="button" class="secondary" data-trail="build" value="${b.id}" ${state.built.includes(b.id)||state.stones<b.price?"disabled":""}>${b.name} · ${state.built.includes(b.id)?"Built":b.price+" stones"}</button>`).join("");
    $("habitatSettings").innerHTML=racerControls();
  }
  function renderResult(){
    const r=state.last,d=reward(r.rival);
    $("trailResultByline").textContent=`${profile().name} · ${tierName(r.tier)} · ${r.placement?"Placement":r.encounter?"Field encounter":"Level "+r.level}`;
    $("trailResultTitle").textContent=r.placement?(r.qualified?tierName(r.tier)+" unlocked":"Placement complete"):
      r.newCapture?d.name+" joins your sanctuary!":r.win?(r.encounter?"Field encounter won":r.level===15?"Summit reached!":"Trail cleared"):!r.eligible?"No finish recorded":r.gap===0?"Photo finish":"Rematch available";
    $("trailResultScreen").classList.toggle("summit-clear",r.level===15 && r.win && !r.placement && !r.encounter);
    $("trailResultPortrait").src=r.newCapture?portrait(d.id):appearance().portrait;
    const placing=r.place && !r.placement?` · Place ${r.place} of ${r.fieldSize}`:"";
    $("trailResultMetrics").textContent=`${Number(r.wpm.toFixed(1))} WPM · ${Number((r.accuracy*100).toFixed(1))}% accuracy · ${r.seconds} seconds${placing}`;
    $("trailResultDetail").textContent=r.placement?`Placement target: ${r.tier===3?60:30} WPM and ${r.tier===3?95:90}% accuracy.`:!r.eligible?"Finish with at least one correct character to earn stones.":
      d&&!r.win?(r.gap===0?"You matched your rival exactly. Finish ahead on the rematch.":r.gap<0?`${d.name} led by ${Number((-r.gap).toFixed(1))} strides. Try the same course again.`:`You finished ahead. Reach ${Math.round(r.floor*100)}% accuracy to win ${d.name}.`):
      r.newCapture?(r.level===15?"Expedition complete! ":"")+d.cue:r.previous!==null?(r.wpm>r.previous?`New personal best, up ${(r.wpm-r.previous).toFixed(1)} WPM on this course.`:`Previous comparable best: ${r.previous.toFixed(1)} WPM.`):r.win?"Next stop unlocked.":"";
    $("trailWallet").textContent=r.placement?"":`+${r.earned} stones · ${state.stones} in sanctuary`;
    $("trailResultActions").innerHTML=r.newCapture&&!r.chosen?button("capture-look","Saddle & ride "+d.name,true)+button("capture-keep","Keep my racer")+`<small>Both choices equip ${d.skill}.</small>`:
      (!r.win&&!r.placement?(r.encounter?button("field-race","Rematch "+d.name,true,r.encounter):button("race","Retry level "+r.level,true)):button("map",state.level>15?"View completed map":"Continue · Level "+state.level,true));
    if(r.encounter)$("trailResultActions").insertAdjacentHTML("beforeend",button("guide","Field guide")+(!r.win?button("map","Return to trail"):""));
    if(r.newCapture && !r.chosen && state.ability)$("trailResultActions").insertAdjacentHTML("beforeend",button("capture-same","Keep "+reward(state.ability).skill));
    $("trailResultActions").insertAdjacentHTML("beforeend",button("sanctuary","Visit sanctuary")+(state.stones>=30&&!state.built.includes("pond")?button("build","Build watering hole · 30 stones",false,"pond"):""));
  }
  async function start(placement=0,encounter=null) {
    const owner=identity(), run=state.run, level=state.level;
    if(!await update(s=>beginAttempt(s,{...options(),mode:s.mode||profile().mode,placement,encounter},run,level),owner))return;
    launch({...state.attempt,owner},appearance());
  }
  async function handle(action,value){
    if(action==="map"||action==="sanctuary"){await open(action==="map"?"adventure":"sanctuary");return;}
    if(activeKey!==identity())return;
    if(action==="guide"){
      if(view!=="adventure")await open("adventure");
      $("fieldGuide").hidden=false;renderFieldGuide();$("fieldGuideTitle").focus();$("fieldGuide").scrollIntoView({block:"start"});return;
    }
    if(action==="close-guide"){
      $("fieldGuide").hidden=true;$("adventureScreen").querySelector('[data-trail="guide"]').focus();return;
    }
    if(action==="field-race"){await start(0,value);return;}
    if(action==="inspect"){
      inspected=ROUTE.flat().find(n=>n.id===value);
      if(inspected.level===state.level){
        if(ROUTE[state.level-1].length>1 && !state.frozen)await update(s=>{if(s.level===inspected.level)s.forks[s.level]=value;});
        if(currentStop(state).id===value){await start();return;}
      }
      const map=$("trailChart");const top=map.scrollTop;renderMap();map.scrollTop=top;
      map.querySelector(`[value="${inspected.id}"]`)?.focus({preventScroll:true});return;
    }
    if(action==="workshop"){workshop();return;}
    if(action==="last"){draw("trailResult");return;}
    if(action==="race" || action==="placement"){await start(action==="placement"?(state.qualified>=2?3:2):0);return;}
    const expected=state.last?.id, level=state.level,run=state.run;
    await update(s=>{
      if(s.level!==level || s.run!==run)return;
      if(action==="build")buyHabitat(s,value);
      if(action==="boost-key" && ["","F2","Tab"].includes(value))s.boostKey=value;
      if(action==="wear" && s.owned.includes(value)){s.racer=value;if(!RIDERS.some(r=>r.id===s.tackRider))s.tackRider="scout";}
      if(action==="rider" && s.owned.includes(s.racer) && (!value || value==="saddle" || RIDERS.some(r=>r.id===value)))s.tackRider=value||null;
      if(action==="equip" && s.owned.includes(value))s.ability=value;
      if(action==="racer" && ownedRacers().some(r=>r.id===value))s.racer=value;
      if(action==="ability" && (!value || s.owned.includes(value)))s.ability=value||null;
      if(action==="fork" && !s.frozen && ROUTE[level-1]?.some(n=>n.id===value))s.forks[level]=value;
      if(action==="tier" && +value>=1 && +value<=s.qualified){s.tier=+value;s.frozen=null;s.attempt=null;}
      if(action==="mode" && ["strict","flow"].includes(value)){s.mode=value;s.frozen=null;s.attempt=null;}
      if(action==="ease"){s.frozen=course(s,{...options(),mode:s.mode||profile().mode});s.frozen.pace=Math.max(5,s.frozen.pace-5);s.attempt=null;}
      if(action==="rematch")rematch(s,Number($("trailBrief").querySelector("select").value));
      if(action.startsWith("capture-") && s.last?.id===expected && s.last.newCapture && !s.last.chosen){
        if(action!=="capture-same")s.ability=s.last.rival;
        if(action==="capture-look"){s.racer=s.last.rival;if(!RIDERS.some(r=>r.id===s.tackRider))s.tackRider="scout";}
        s.last.chosen=true;
      }
    });
    // Equipment changes can finish between a keydown and keyup on Race.
    // Keep the action buttons and the active select mounted while updating the preview.
    if(view==="sanctuary" && ["wear","equip","racer","rider","ability"].includes(action)){
      refreshEquipment(view);
      if(action==="wear")$("habitatSettings").querySelector('[data-trail-change="rider"]').focus();
      return;
    }
    if(["racer","rider","ability","boost-key"].includes(action) && view==="adventure"){
      const look=appearance(),skill=reward(state.ability);
      refreshEquipment(view);
      const ready=$("trailBrief").querySelector(".trail-ready-racer");
      if(ready){
        ready.firstElementChild.src=look.portrait;
        ready.lastChild.textContent=look.displayName+" · "+(skill?skill.skill:"No signature ability");
      }
      $("trailChart").querySelectorAll(".current:not(.encounter) img").forEach(i=>{i.src=look.portrait;});
      $("adventureScreen").querySelector(".trail-save").textContent=saved?"":"Storage unavailable. This visit’s progress lasts only in this tab.";
      return;
    }
    draw(action.startsWith("capture-")?"adventure":view,false,"replace");
  }
  let queued=Promise.resolve();
  function invoke(action,value){
    const origin=document.body.dataset.screen,owner=identity();
    queued=queued.then(async()=>{
      if(document.body.dataset.screen!==origin || identity()!==owner)return;
      try{await handle(action,value);}catch(e){notice(e.message);}
    });
  }
  document.addEventListener("click",e=>{const b=e.target.closest("[data-trail]");if(b)void invoke(b.dataset.trail,b.value);});
  document.addEventListener("change",e=>{const a=e.target.dataset.trailChange;if(a && a!=="rematch-tier")void invoke(a,e.target.value);});
  return {open, async restart(placement,encounter){
    if(busy)return;busy=true;
    try{await start(placement,encounter);}catch(e){notice(e.message);}finally{busy=false;}
  }, async finish(attempt,stats){
    if(await update(s=>settle(s,attempt.id,stats),attempt.owner) && document.body.dataset.screen==="race")draw(state.last?"trailResult":"adventure");
  }, async chooseDrawing(id){
    if(await update(s=>{s.racer=id;}))draw("adventure");
  }, async exportProfiles(keys){
    const entries=await Promise.all(keys.map(async key=>[key,await db.snapshot(storeKey(key))]));
    return Object.fromEntries(entries.filter(([,value])=>value));
  }, async loadout(){
    if(!profile().name)return {id:profile().racer,looks:characters()};
    await update(()=>{});
    return {id:appearance().id,looks:ownedRacers()};
  }, get state(){return state;}, get owner(){return activeKey;}};
}

