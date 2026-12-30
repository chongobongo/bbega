// Mux check - finds out why a video won't play. Prints no keys or secrets.
// scripts/check-mux.mjs
// Run from the project folder:  node scripts/check-mux.mjs

import nextEnv from "@next/env"
import Mux from "@mux/ts"

nextEnv.loadEnvConfig(process.cwd())

const names = ["MUX_TOKEN_ID", "MUX_TOKEN_SECRET", "MUX_SIGNING_KEY_ID", "MUX_SIGNING_PRIVATE_KEY"]
let missing = false
for (const name of names) {
  const value = process.env[name] ?? ""
  console.log(`${name}: ${value ? `set (${value.length} characters)` : "MISSING"}`)
  if (!value) missing = true
  if (value !== value.trim()) console.log(`  ⚠ ${name} has spaces or a line break at the start or end`)
  if (/^["']|["']$/.test(value)) console.log(`  ⚠ ${name} still has quote marks around it`)
}
if (missing) process.exit(1)

// The signing key ID isn't secret (it's inside every playback link), so it's safe to show
console.log(`Signing key ID in use: ${process.env.MUX_SIGNING_KEY_ID.trim()}`)

const privateKey = process.env.MUX_SIGNING_PRIVATE_KEY
const decoded = Buffer.from(privateKey, "base64").toString("utf8")
if (privateKey.includes("BEGIN")) console.log("Private key: plain PEM format")
else if (decoded.includes("-----BEGIN")) console.log("Private key: base64 format (as Mux gives it) ✓")
else console.log("⚠ The private key doesn't look like a Mux signing key. Copy it again from Mux.")

const mux = new Mux({
  tokenId: process.env.MUX_TOKEN_ID,
  tokenSecret: process.env.MUX_TOKEN_SECRET,
  jwtSigningKey: process.env.MUX_SIGNING_KEY_ID,
  jwtPrivateKey: privateKey,
})

// 1. Is the signing key in the same Mux environment as the access token?
try {
  await mux.system.signingKeys.retrieve(process.env.MUX_SIGNING_KEY_ID)
  console.log("Signing key: found in the same Mux environment as the access token ✓")
} catch (error) {
  if (!error?.status) {
    console.log("✗ Couldn't reach Mux from this computer. Check the internet connection and try again.")
    process.exit(1)
  }
  if (error?.status === 401) {
    console.log("✗ Mux refused the access token (MUX_TOKEN_ID / MUX_TOKEN_SECRET). Check they're a matching pair.")
    process.exit(1)
  }
  if (error?.status === 403) {
    console.log("Signing key: can't look it up (the access token has no System permission). The playback test below decides.")
  } else console.log(
    `✗ Signing key not found (${error?.status ?? "error"}). It belongs to a different Mux environment, or was deleted.\n` +
      "  Fix: in Mux, switch to the same environment as your access token, go to Settings → Signing Keys,\n" +
      "  create a new key, and put its Key ID and Private Key in MUX_SIGNING_KEY_ID and MUX_SIGNING_PRIVATE_KEY.",
  )
}

// 2. The newest videos, and whether the newest playable one actually plays
const page = await mux.video.assets.list({ limit: 5 })
const assets = page.data ?? []
if (assets.length === 0) console.log("No videos in this Mux environment yet.")
for (const asset of assets) {
  const policies = (asset.playback_ids ?? []).map((p) => p.policy).join(", ") || "none"
  console.log(`Video ${asset.id}: ${asset.status}, playback: ${policies}, made ${new Date(Number(asset.created_at) * 1000).toLocaleString()}`)
}

const ready = assets.find((a) => a.status === "ready" && a.playback_ids?.some((p) => p.policy === "signed"))
if (ready) {
  const playbackId = ready.playback_ids.find((p) => p.policy === "signed").id
  const token = await mux.jwt.signPlaybackId(playbackId, { expiration: "10m", type: "video" })
  const response = await fetch(`https://stream.mux.com/${playbackId}.m3u8?token=${token}`)
  if (response.ok) console.log(`Playback test for ${ready.id}: works ✓ (the stream loads with our signed link)`)
  else {
    const text = (await response.text()).slice(0, 300)
    console.log(`✗ Playback test for ${ready.id}: Mux answered ${response.status}\n  ${text}`)
  }
}

// 2b. Can a new upload start? This asks Mux for an upload address exactly the way the Lesson Maker
// does, then cancels it straight away, so nothing is uploaded or stored.
try {
  const upload = await mux.video.uploads.create({
    cors_origin: "https://bbega.vercel.app",
    timeout: 6 * 60 * 60,
    new_asset_settings: {
      playback_policies: ["signed"],
      passthrough: "mux-check",
      static_renditions: [{ resolution: "highest" }],
    },
  })
  console.log(`Upload test: works ✓ (Mux gave an upload address)`)
  await mux.video.uploads.cancel(upload.id).catch(() => {})
} catch (error) {
  const body = error?.error
  const messages = body?.messages ?? body?.error?.messages
  const said = Array.isArray(messages) ? messages.join(" ") : error?.message
  console.log(`✗ Upload test: Mux answered ${error?.status ?? "with an error"}\n  ${said}`)
}

// 3. Every video the site's database says is ready: does each one play with these keys?
// A video uploaded while the site used other Mux keys (another environment) shows ✗ here.
if (process.env.DATABASE_URL) {
  const { default: postgres } = await import("postgres")
  const sql = postgres(process.env.DATABASE_URL, { prepare: false, max: 1 })
  try {
    const rows = await sql`
      select v.id, v.kind, v.playback_id, l.level, l.number, l.part, lv.title, l.status as lesson_status,
        (l.published_version_id = lv.id) as is_published, (l.draft_version_id = lv.id) as is_draft
      from lesson_videos v
      join lesson_versions lv on lv.id = v.version_id
      join lessons l on l.id = lv.lesson_id
      where v.status = 'ready' and v.playback_id is not null
      order by l.level, l.number, l.part`
    console.log(`\nVideos the database lists as ready: ${rows.length}`)
    for (const row of rows) {
      const token = await mux.jwt.signPlaybackId(row.playback_id, { expiration: "10m", type: "video" })
      const response = await fetch(`https://stream.mux.com/${row.playback_id}.m3u8?token=${token}`)
      const label = `${row.level ?? "no level"} ${row.number ?? "?"}${row.part ? "." + row.part : ""} "${row.title || "untitled"}" (${row.kind} video, ${row.is_draft ? "draft" : row.is_published ? "published" : "older version"}, lesson ${row.lesson_status})`
      if (!response.ok) {
        console.log(`  ✗ ${label} → Mux ${response.status}. Not in this Mux environment: upload or record it again.`)
        continue
      }
      // Which formats Mux streams it in: avc1 = H.264 (plays everywhere), hvc1/hev1 = HEVC (many browsers can't)
      const playlist = await response.text()
      const codecs = [...new Set([...playlist.matchAll(/CODECS="([^"]+)"/g)].map((m) => m[1]))]
      const sizes = [...new Set([...playlist.matchAll(/RESOLUTION=(\d+x\d+)/g)].map((m) => m[1]))]
      const hevc = codecs.some((c) => /hvc1|hev1/.test(c))
      console.log(`  ✓ ${label}\n      formats: ${codecs.join(" | ") || "?"}; sizes: ${sizes.join(", ") || "?"}${hevc ? "\n      ⚠ HEVC: browsers without HEVC support show a media error for this one" : ""}`)
    }
  } catch (error) {
    console.log(`(Couldn't check the database videos: ${error.message})`)
  } finally {
    await sql.end()
  }
}
