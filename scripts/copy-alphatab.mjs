// Copies alphaTab's runtime files into public/alphatab so the browser can load them.
// scripts\copy-alphatab.mjs
//
// Runs automatically before `npm run dev` and `npm run build` (see "predev" / "prebuild" in package.json),
// so the copies always match the installed alphaTab version. Vercel runs it on every deploy too.
//
// Why: Turbopack (Next.js 16's bundler) can't bundle alphaTab's audio worklet, so alphaTab loads it,
// plus its music font and instrument sounds, from these public copies instead.

import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const dist = dirname(fileURLToPath(import.meta.resolve("@coderline/alphatab")))
const target = join(process.cwd(), "public", "alphatab")

if (existsSync(target)) rmSync(target, { recursive: true, force: true })
mkdirSync(target, { recursive: true })

for (const entry of ["font", "soundfont", "alphaTab.mjs", "alphaTab.core.mjs"]) {
  cpSync(join(dist, entry), join(target, entry), { recursive: true })
}

console.log("alphaTab files copied to public/alphatab")
