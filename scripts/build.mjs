import { cp, mkdir, rm, readFile, access } from "node:fs/promises";
import { validateRoute,REWARDS,portrait } from "../src/adventure.js";
import { MOUNT_FITS, RIDERS } from "../src/mounts.js";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const dist = join(root, "dist");
const manifest=JSON.parse(await readFile(join(root,"assets/manifest.json"),"utf8"));
validateRoute(manifest.tracks.map(t=>t.id));
await Promise.all(REWARDS.flatMap(r=>[portrait(r.id),portrait(r.id).replace(".webp","-race.webp")]).map(file=>access(join(root,file))));
for (const dino of REWARDS) {
  if (!Object.hasOwn(MOUNT_FITS, dino.id)) throw Error("Missing saddle fitting for " + dino.name);
}
await Promise.all(["saddle", ...RIDERS.map(r => "rider-" + r.id)].map(id => access(join(root, portrait(id)))));
await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
for (const entry of ["index.html", "styles.css", "adventure.css", "src", "assets", "practice", "README.md", "ASSET_GUIDE.md", "CNAME", ".nojekyll"]) await cp(join(root, entry), join(dist, entry), { recursive: true });
console.log(`Built Dino Type Racer to ${dist}`);
