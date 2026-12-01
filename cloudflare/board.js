import { challengeNickname, challengeScore, isChallengeToken } from "../src/challenge-scores.js";

const reply = (status, data) => Response.json(data, {status, headers:{"Cache-Control":"no-store"}});
const invalid = () => reply(400, {error:"Invalid score or nickname"});
const unavailable = () => reply(503, {error:"Online scores are temporarily unavailable"});
const bestSQL = `INSERT INTO challenge_best(alias,nickname,correct,accuracy_bp)
  SELECT ?,?,?,? WHERE EXISTS(SELECT 1 FROM challenge_owners WHERE alias=? AND owner_hash=?)
  ON CONFLICT(alias) DO UPDATE SET nickname=excluded.nickname,correct=excluded.correct,accuracy_bp=excluded.accuracy_bp
  WHERE (excluded.correct,excluded.accuracy_bp)>(challenge_best.correct,challenge_best.accuracy_bp)`;

async function ownerHash(token) {
  const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2,"0")).join("");
}

export async function challengeBoard(request, db) {
  if (!["GET","POST"].includes(request.method)) return reply(405,{error:"Method not allowed"});
  if (!db) return unavailable(); // No silent local board if the binding is missing.
  try {
    if (request.method === "GET") {
      const [scores,total] = await db.batch([
        db.prepare("SELECT nickname,correct/5.0 AS wpm,accuracy_bp/10000.0 AS accuracy FROM challenge_best ORDER BY correct DESC,accuracy_bp DESC,alias LIMIT 50"),
        db.prepare("SELECT plays FROM challenge_totals WHERE id=1")
      ]);
      return reply(200,{records:scores.results,plays:total.results[0].plays});
    }
    if (Number(request.headers.get("content-length")) > 4096) return invalid();
    const text=await request.text();
    if (text.length > 1024) return invalid();
    let data; try { data=JSON.parse(text); } catch { return invalid(); }
    if (isChallengeToken(data?.attemptId)) {
      await db.prepare("INSERT OR IGNORE INTO challenge_plays(id) VALUES (?)").bind(data.attemptId).run();
      return reply(200,{saved:true});
    }
    const checking=typeof data?.checkNickname==="string";
    const nickname=challengeNickname(checking?data.checkNickname:data?.nickname);
    const score=checking?null:challengeScore(data);
    if (!nickname || !isChallengeToken(data?.ownerId) || (!checking && !score)) return invalid();
    const alias=nickname.toLowerCase(), hash=await ownerHash(data.ownerId);
    const owner=db.prepare("SELECT owner_hash FROM challenge_owners WHERE alias=?").bind(alias);
    if (checking) {
      const row=await owner.first();
      return reply(200,{available:!row || row.owner_hash===hash});
    }
    // D1 batch is transactional. Two first submissions cannot claim the same name.
    const [,claim]=await db.batch([
      db.prepare("INSERT OR IGNORE INTO challenge_owners(alias,owner_hash) VALUES(?,?)").bind(alias,hash),
      owner,
      db.prepare(bestSQL).bind(alias,nickname,data.correct,Math.round(score.accuracy*10000),alias,hash)
    ]);
    return claim.results[0]?.owner_hash===hash ? reply(200,{saved:true}) : reply(409,{error:"Name already taken"});
  } catch { return unavailable(); }
}
