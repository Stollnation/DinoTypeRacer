import { test } from "node:test";
import assert from "node:assert/strict";
import { RaceRooms } from "../scripts/race-rooms.mjs";

test("teacher plus 30 students, independent second room, common clock and reconnect",t=>{
  let now=1_000_000;
  const service=new RaceRooms(()=>now),spec={title:"River passage",text:"the river is calm",rosterMode:"catalog"};
  const host=service.open(spec),r=service.get(host.code),other=service.open(spec);
  const players=Array.from({length:30},(_,i)=>service.join(r,"Student "+(i+1),i%2?"fernflash":"nova"));
  assert.equal(service.view(service.get(other.code),other.credential).players.length,0);
  assert.throws(()=>service.join(r,"Student 1","nova"),/taken/);
  assert.throws(()=>service.view(service.get(other.code),players[0].credential),/active/);
  const countdown=service.act(r,host.credential,"start",{});
  assert.equal(countdown.players.length,30);
  assert.equal(service.view(r,players[0].credential).startAt,countdown.startAt);
  assert.equal(service.view(r,host.credential).phase,"countdown");
  assert.throws(()=>service.join(r,"Late arrival","nova"),/already started/);
  now+=3000;
  let updates=0,bytes=0,polls=0;
  for(let index=1;index<=r.text.length;index++){
    now+=550;
    for(const p of players){
      const body={index,errors:0};
      const ack=service.act(r,p.credential,"progress",body);
      updates++;
      bytes+=Buffer.byteLength(JSON.stringify(body))+Buffer.byteLength(JSON.stringify(ack));
      const snapshot=service.view(r,p.credential);polls++;bytes+=Buffer.byteLength(JSON.stringify(snapshot));
      assert.equal(snapshot.players.find(x=>x.id===p.id).index,index);
    }
  }
  const final=service.view(r,host.credential);assert.equal(final.phase,"finished");
  assert.deepEqual(final.players.map(p=>p.place),Array.from({length:30},(_,i)=>i+1));
  assert.ok(final.racers.every(r=>!('png'in r)&&!('bytes'in r)));
  assert.equal(service.view(service.get(other.code),other.credential).phase,"lobby");
  t.diagnostic(`${updates} progress updates, ${polls} polling responses, ${bytes} JSON bytes including acknowledgments, 0 pushed broadcasts, ${((now-r.created)/60000).toFixed(3)} active room minutes (simulated).`);
  now+=2*60*60*1000;assert.throws(()=>service.get(host.code),/ended/);
});
