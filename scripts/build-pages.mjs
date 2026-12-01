// The same static release, plus a Pages-only invocation rule. Do not alter Netlify deployments.
import "./build.mjs";
import { copyFile } from "node:fs/promises";
await copyFile(new URL("../cloudflare/_routes.json",import.meta.url),new URL("../dist/_routes.json",import.meta.url));
