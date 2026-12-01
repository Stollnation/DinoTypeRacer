import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync,existsSync } from "node:fs";
import { newAdventure,beginAttempt,settle,TrailSession,course,rematch,buyHabitat,ROUTE,validateRoute,REWARDS,FIELD_ENCOUNTERS,fieldUnlocked,portrait } from "../src/adventure.js";

const manifest=JSON.parse(readFileSync(new URL("../assets/manifest.json",import.meta.url)));
test("all eight route variants reach the three named encounters and use shipped artwork",()=>{
  validateRoute(manifest.tracks.map(t=>t.id));
  assert.equal(ROUTE.reduce((routes,row)=>routes*row.length,1),8);
  assert.equal(ROUTE.flat().length,18);
  for(const r of REWARDS)for(const path of [portrait(r.id),portrait(r.id).replace(".webp","-race.webp")])assert.ok(existsSync(new URL("../"+path,import.meta.url)));
  const s=newAdventure("nova");s.level=3;s.forks[3]="fern-trail";
  assert.equal(course(s).track,"prehistoric-wilds");assert.deepEqual(course(s),course(structuredClone(s)));
  for(const tier of [1,2,3]){s.tier=tier;assert.ok(course(s).text.length>=2000);}
});
function attempt(s,options={}) {return beginAttempt(s,options,s.run,s.level);}
const result={keys:100,correct:90,accuracy:.9,wpm:18,distance:90,rivalDistance:75,assisted:false};
test("loss, photo finish, accuracy miss, retry, duplicate and abandoned attempts",()=>{
  const s=newAdventure("drawing");s.level=5;
  for(const overrides of [{distance:5},{distance:75},{accuracy:.84}]){
    const a=attempt(s);const r=settle(s,a.id,{...result,...overrides});
    assert.equal(r.win,false);assert.equal(s.level,5);
  }
  assert.equal(s.stones,30);
  assert.equal(buyHabitat(s,"pond"),true);assert.equal(buyHabitat(s,"pond"),false);
  const stale=attempt(s),a=attempt(s);assert.deepEqual(stale.course,a.course);
  assert.equal(settle(s,stale.id,result),null);assert.equal(s.stones,0);
  const r=settle(s,a.id,result);
  assert.equal(r.newCapture,true);assert.equal(s.racer,"drawing");
  assert.deepEqual(settle(s,a.id,result),r);assert.equal(s.stones,10);assert.equal(s.level,6);
  assert.deepEqual(s.owned,["fernflash"]);
  const empty=settle(s,attempt(s).id,{...result,correct:0,keys:0});
  assert.equal(empty.earned,0);assert.equal(s.level,6);
});
function session(ability,mode="strict",racer="drawing"){
  const s=newAdventure(racer);s.ability=ability;const a=attempt(s,{mode});
  a.course.text="one two three four five six seven eight nine ten";const r=new TrailSession(a);r.startTime=0;return r;
}
function type(r,str,start=10){for(const c of str)r.type(c,start++);}
test("setback recovery and signature skills use raw text and cannot farm retyping",()=>{
  for(const mode of ["strict","flow"]){
    const a=session("fernflash",mode),b=session("fernflash",mode,"fernflash");
    for(const r of [a,b]){
      type(r,"one two three four five");assert.equal(r.burst,3);assert.equal(r.distance,26);
      r.type("!",100);r.backspace(101);
      assert.equal(r.boost(102),true);assert.equal(r.boost(103),false);
      if(mode==="flow"){for(let i=0;i<5;i++)r.backspace(120);type(r," five",150);}
      assert.equal(r.burst,3);assert.equal(r.correctCharacters,23);
      assert.ok(r.accuracy<1);assert.ok(Math.abs(r.wpm(45000)-23*12/45)<1e-9);
      r.type(" ",45000);r.backspace(45001);assert.equal(r.index,23);
    }
    assert.deepEqual(a.summary(),b.summary());
  }
  const shield=session("mossback");shield.type("!",10);assert.equal(shield.debt,0);assert.equal(shield.spent,true);assert.equal(shield.errors,1);
  const surge=session("cinderjaw");type(surge,"one two three");assert.equal(surge.burst,3);
});
test("placement changes tier independently, mastery uses every stop, rematches preserve assets",()=>{
  const s=newAdventure("drawing");let a=attempt(s,{placement:2});
  settle(s,a.id,{...result,wpm:97,accuracy:.98});assert.equal(s.tier,2);assert.equal(s.level,1);assert.equal(s.stones,0);
  a=attempt(s,{placement:3});settle(s,a.id,{...result,wpm:97,accuracy:.98});assert.equal(s.tier,3);
  for(let n=1;n<=15;n++){if(n===3)s.tier=1;settle(s,attempt(s).id,{...result,accuracy:1});}
  assert.equal(s.completions[0].tier,1);assert.equal(s.completions.length,1);assert.equal(s.owned.length,3);
  const balance=s.stones;rematch(s,3);assert.equal(s.level,1);assert.equal(s.tier,3);assert.equal(s.stones,balance);assert.equal(s.owned.length,3);
});

test("optional encounters can collect all ten without consuming a main level or fork",()=>{
  const s=newAdventure("nova");
  assert.equal(REWARDS.length,10);
  assert.equal(new Set(REWARDS.map(dino=>dino.skill)).size,10);
  assert.throws(()=>attempt(s,{encounter:"not-a-site"}),/unavailable/);
  assert.throws(()=>attempt(s,{encounter:"starneck"}),/unavailable/);
  assert.throws(()=>attempt(s,{encounter:"pebbleclub",placement:2}),/unavailable/);
  for(let level=1;level<=15;level++){
    for(const site of FIELD_ENCOUNTERS.filter(encounter=>encounter.unlockLevel===level)){
      const next=course(s);
      const forks=structuredClone(s.forks);
      s.tackRider="courier";
      const a=attempt(s,{encounter:site.id});
      assert.equal(a.rider,"courier");
      assert.equal(a.course.track,site.track);
      const resultId=settle(s,a.id,{...result,accuracy:1}).encounter;
      assert.equal(resultId,site.id);
      assert.equal(s.last.newCapture,true);
      assert.equal(s.level,level);
      assert.equal(s.clears.length,level-1);
      assert.deepEqual(s.forks,forks);
      assert.equal(course(s).stop,next.stop);
    }
    const main=attempt(s);
    assert.equal(settle(s,main.id,{...result,accuracy:1}).win,true);
  }
  assert.deepEqual([...s.owned].sort(),REWARDS.map(r=>r.id).sort());
  assert.equal(s.completions.length,1);
  const replay=attempt(s,{encounter:"pebbleclub"});
  const replayResult=settle(s,replay.id,result);
  assert.equal(replayResult.newCapture,false);
  assert.equal(replayResult.win,true);
  assert.equal(s.level,16);
  assert.equal(s.clears.length,15);
  assert.equal(s.completions.length,1);
  rematch(s,1);
  assert.ok(FIELD_ENCOUNTERS.every(site=>fieldUnlocked(s,site)));
});

test("a legacy expedition can retry field races without changing its frozen story encounter",()=>{
  let s=newAdventure("nova");
  delete s.tackRider;delete s.fieldFrozen;
  s.level=5;
  const main=attempt(s),mainCourse=structuredClone(main.course);
  const field=attempt(s,{encounter:"dawncrest",baseline:25});
  assert.equal(field.rider,null);
  assert.equal(settle(s,main.id,result),null);
  settle(s,field.id,{...result,distance:3});
  assert.equal(s.last.win,false);
  s=structuredClone(s);
  const other=attempt(s,{encounter:"pebbleclub"});
  settle(s,other.id,result);
  const again=attempt(s,{encounter:"dawncrest",mode:"flow",baseline:100});
  assert.deepEqual(again.course,field.course);
  const win=settle(s,again.id,result),balance=s.stones;
  assert.deepEqual(settle(s,again.id,result),win);
  assert.equal(s.stones,balance);
  assert.deepEqual(s.frozen,mainCourse);
  assert.deepEqual(attempt(s).course,mainCourse);
});

test("field signatures change race distance on their advertised triggers, independent of raw typing scores",()=>{
  for(const mode of ["strict","flow"]){
    const rebound=session("pebbleclub",mode);
    rebound.type("!",10);
    assert.equal(rebound.debt,2.5);
    rebound.backspace(11);rebound.type("o",12);
    assert.equal(rebound.debt,0);
    assert.equal(rebound.burst,2);
    assert.equal(rebound.correctCharacters,1);
    assert.equal(rebound.accuracy,.5);
    assert.equal(rebound.effect.name,"Club rebound");
    rebound.backspace(13);rebound.type("o",14);
    assert.equal(rebound.burst,2);
  }
  const dawn=session("dawncrest"),late=session("dawncrest");
  type(dawn,"one",500);type(late,"one",8001);
  assert.equal(dawn.burst,3);assert.equal(late.burst,0);
  const steps=session("reedrunner","flow");
  type(steps,"one");
  assert.equal(steps.summary().skillUsed,"reedrunner");
  assert.equal(steps.assisted,true);assert.equal(steps.spent,false);
  steps.backspace(30);type(steps,"e two three four five",40);
  assert.equal(steps.burst,3);assert.equal(steps.effect.serial,3);
  const wake=session("sailfin");
  type(wake,"one ",1000);assert.equal(wake.burst,0);
  type(wake,"two",23000);assert.equal(wake.burst,4);
  const solar=session("sunplate");
  assert.equal(solar.boost(10),false);solar.type("!",11);
  assert.equal(solar.boost(12),true);assert.equal(solar.burst,3);
  assert.equal(solar.debt,0);assert.equal(solar.boost(13),false);
  assert.equal(solar.effect.kind,"recovery");assert.match(solar.effect.detail,/Misspelling/);
  const frost=session("frostdome");type(frost,frost.text.slice(0,19),100);
  assert.equal(frost.spent,false);frost.type(frost.text[19],4000);
  assert.equal(frost.rivalDistance(4,12),4);
  assert.equal(frost.rivalDistance(8,12),7);
  assert.equal(frost.rivalDistance(20,12),18);
  assert.equal(frost.summary().rivalDistance,frost.rivalDistance(45));
  const reach=session("starneck");type(reach,"one two three");
  assert.equal(reach.burst,5);assert.equal(reach.distance,reach.correctCharacters+5);
});

test("signature abilities stay disabled in placement and missed-word recovery reports once",()=>{
  for(const dino of REWARDS){
    const s=newAdventure("nova");s.ability=dino.id;
    const a=attempt(s,{placement:2}),r=new TrailSession(a);r.startTime=0;
    assert.equal(a.ability,null);type(r,r.text.slice(0,100));
    r.type("!",500);assert.equal(r.boost(501),false);assert.equal(r.summary().assisted,false);
  }
  const r=session(null);
  r.type("!",10);assert.equal(r.boost(11),true);
  const effect=r.effect;
  assert.equal(effect.kind,"recovery");assert.match(effect.detail,/2.5 lost strides/);
  assert.equal(r.boost(12),false);assert.equal(r.effect,effect);
});

