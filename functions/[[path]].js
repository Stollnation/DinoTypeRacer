import { challengeBoard } from "../cloudflare/board.js";

export function onRequest({ request, env, next }) {
  // Keep old tabs working at the original URL. This is served by Cloudflare, not Netlify.
  if (new URL(request.url).pathname === "/.netlify/functions/challenge-leaderboard") {
    return challengeBoard(request, env.LEADERBOARD);
  }
  return next();
}
