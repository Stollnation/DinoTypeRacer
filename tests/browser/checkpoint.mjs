import { readFile,writeFile } from "node:fs/promises";
import { makeBackup,readBackup } from "../../src/browser-backup.js";

const [stage,output]=process.argv.slice(2);
const stages=JSON.parse(await readFile(new URL("./adventure-checkpoints.json",import.meta.url),"utf8"));
if(!Object.hasOwn(stages,stage)||!output)throw Error("Choose level8, level10, level15 or settledSummit and an unused output .dinobackup path.");
const seed=new Blob([await readFile(new URL("./Fernflash-Level-5.dinobackup",import.meta.url))]);
const {state,assets}=await readBackup(seed);
state.adventureArchive={profiles:{"trail-artist":stages[stage]}};
const file=await makeBackup(state,key=>assets.get(key));
await readBackup(file);
await writeFile(output,Buffer.from(await file.arrayBuffer()),{flag:"wx"});
console.log("Wrote",stage,"to",output);
