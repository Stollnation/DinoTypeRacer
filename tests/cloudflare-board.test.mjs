import {test} from "node:test";
import assert from "node:assert/strict";
import {createHash, randomUUID} from "node:crypto";
import {readFileSync} from "node:fs";
import {DatabaseSync} from "node:sqlite";
import {onRequest} from "../functions/[[path]].js";

const path = "/.netlify/functions/challenge-leaderboard";
const sql = readFileSync(new URL("../cloudflare/001-challenge.sql", import.meta.url), "utf8");
function fixture(t) {
  const sqlite = new DatabaseSync(":memory:");
  t.after(() => sqlite.close());
  sqlite.exec(sql);
  function prepare(query, args = []) {
    const stmt = sqlite.prepare(query);
    return {
      bind: (...values) => prepare(query, values),
      first: () => stmt.get(...args),
      run: () => stmt.columns().length ? {results:stmt.all(...args)} : (stmt.run(...args), {results:[]}),
    };
  }
  const db = {prepare, batch(stmts) {
    sqlite.exec("BEGIN");
    try {
      const results = stmts.map(stmt => stmt.run());
      sqlite.exec("COMMIT");
      return results;
    } catch (err) { sqlite.exec("ROLLBACK"); throw err; }
  }};
  const call = data => onRequest({
    request:new Request("https://test.invalid" + path, data === undefined ? {} : {method:"POST",body:JSON.stringify(data)}),
    env:{LEADERBOARD:db},
  });
  return {sqlite,call};
}

test("shared board allows duplicate nicknames and keeps personal bests separate", async t => {
  const {sqlite,call} = fixture(t);
  const ownerId = randomUUID(), other = randomUUID();
  const score = {nickname:"Fern Fox",ownerId,correct:100,correctHits:100,attempts:101};
  assert.deepEqual(await (await call()).json(), {records:[],plays:0});
  assert.deepEqual(await (await call({checkNickname:score.nickname,ownerId})).json(), {available:true});
  assert.equal(sqlite.prepare("SELECT count(*) AS n FROM challenge_owners").get().n,0);
  assert.equal((await call(score)).status,200);
  assert.equal(sqlite.prepare("SELECT owner_hash FROM challenge_best_by_owner").get().owner_hash,
    createHash("sha256").update(ownerId).digest("hex"));
  assert.deepEqual(await (await call({checkNickname:"Fern Fox",ownerId:other})).json(), {available:true});
  assert.equal((await call({...score,ownerId:other,correct:200,correctHits:200,attempts:200})).status,200);
  assert.deepEqual((await (await call()).json()).records,[{nickname:"Fern Fox",wpm:40,accuracy:1},{nickname:"Fern Fox",wpm:20,accuracy:0.9901}]);
  await call({...score,attempts:100});
  await call({...score,correct:90});
  assert.deepEqual((await (await call()).json()).records,[{nickname:"Fern Fox",wpm:40,accuracy:1},{nickname:"Fern Fox",wpm:20,accuracy:1}]);
});

test("worldwide counter counts distinct attempts (including unranked races), not retries or submissions", async t => {
  const {call} = fixture(t);
  const attemptId = randomUUID();
  for (const attempt of [attemptId,attemptId,randomUUID()]) assert.equal((await call({attemptId:attempt})).status,200);
  assert.equal((await call({nickname:"Fern",ownerId:randomUUID(),correct:5,attempts:2})).status,400);
  assert.deepEqual(await (await call()).json(),{records:[],plays:2});
});

test("only the API invokes a Function, and a missing binding is not presented as an empty board", async () => {
  const routes=JSON.parse(readFileSync(new URL("../cloudflare/_routes.json",import.meta.url),"utf8"));
  assert.deepEqual(routes.include,[path]);
  const route = pathname => onRequest({request:new Request("https://test.invalid"+pathname), env:{}, next:()=>"static"});
  assert.equal(await route("/index.html"),"static");
  assert.equal((await route(path)).status,503);
});
