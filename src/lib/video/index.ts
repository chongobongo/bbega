// Video adapter - the one place the site talks to the video service (Mux)
// src\lib\video\index.ts
//
// Server-only. Everything else in the site calls these functions and never talks to Mux
// directly, so switching video service later means rewriting only this file.
//
// Needs in .env.local (Mux Development keys) and in Vercel (the keys for that site):
//   MUX_TOKEN_ID, MUX_TOKEN_SECRET          API access token
//   MUX_SIGNING_KEY_ID, MUX_SIGNING_PRIVATE_KEY   signing key, for private playback links
//   MUX_WEBHOOK_SECRET                      the webhook's signing secret (deployed site only)

import "server-only"
import Mux from "@mux/ts"
import type { PlaybackTokens } from "./types"

export type { PlaybackTokens }

export const VIDEO_PROVIDER = "mux"

export const videoConfigured = Boolean(
  process.env.MUX_TOKEN_ID &&
    process.env.MUX_TOKEN_SECRET &&
    process.env.MUX_SIGNING_KEY_ID &&
    process.env.MUX_SIGNING_PRIVATE_KEY,
)

let client: Mux | null = null
function mux(): Mux {
  if (!videoConfigured) throw new Error("Mux isn't set up: add the MUX_ keys to .env.local (see src/lib/video/index.ts).")
  client ??= new Mux({
    tokenId: process.env.MUX_TOKEN_ID,
    tokenSecret: process.env.MUX_TOKEN_SECRET,
    webhookSecret: process.env.MUX_WEBHOOK_SECRET ?? null,
    jwtSigningKey: process.env.MUX_SIGNING_KEY_ID,
    jwtPrivateKey: process.env.MUX_SIGNING_PRIVATE_KEY,
  })
  return client
}

// ---------- Uploading --------------------------------------------------------

// A one-time address the browser uploads the file to, straight to Mux.
// passthrough is our lesson_videos id, so Mux's messages can be matched back to it.
export async function createDirectUpload(corsOrigin: string, passthrough: string) {
  const upload = await mux().video.uploads.create({
    cors_origin: corsOrigin,
    timeout: 6 * 60 * 60, // seconds; long lessons on slow connections need time
    new_asset_settings: {
      playback_policies: ["signed"], // only viewers with a link from our server can watch
      passthrough,
      static_renditions: [{ resolution: "highest" }], // the MP4 for "Download original"
    },
  })
  if (!upload.url) throw new Error("Mux didn't return an upload address.")
  return { uploadId: upload.id, url: upload.url }
}

export type VideoState =
  | { state: "uploading" }
  | { state: "processing"; assetId: string }
  | { state: "ready"; assetId: string; playbackId: string; durationSeconds: number | null; aspectRatio: string | null }
  | { state: "error"; message: string }

function assetState(asset: Mux.Video.Asset): VideoState {
  if (asset.status === "errored") {
    return { state: "error", message: asset.errors?.messages?.join(" ") || "Mux couldn't process this video." }
  }
  const playbackId = asset.playback_ids?.find((p) => p.policy === "signed")?.id
  if (asset.status === "ready" && playbackId) {
    return {
      state: "ready",
      assetId: asset.id,
      playbackId,
      durationSeconds: asset.duration ? Math.round(asset.duration) : null,
      aspectRatio: asset.aspect_ratio ?? null,
    }
  }
  return { state: "processing", assetId: asset.id }
}

// Asks Mux how an upload is getting on (used while developing, where webhooks can't reach)
export async function checkUpload(uploadId: string, assetId: string | null): Promise<VideoState> {
  let id = assetId
  if (!id) {
    const upload = await mux().video.uploads.retrieve(uploadId)
    if (upload.status === "errored" || upload.status === "cancelled" || upload.status === "timed_out") {
      return { state: "error", message: upload.error?.message || `The upload ${upload.status.replace("_", " ")}.` }
    }
    if (!upload.asset_id) return { state: "uploading" }
    id = upload.asset_id
  }
  return assetState(await mux().video.assets.retrieve(id))
}

export async function getAssetState(assetId: string): Promise<VideoState> {
  return assetState(await mux().video.assets.retrieve(assetId))
}

// ---------- Library (the Data tab's Media list) -------------------------------------

export type LibraryAsset = {
  id: string
  status: "ready" | "preparing" | "errored"
  error: string | null
  createdAt: Date
  durationSeconds: number | null
  aspectRatio: string | null
  width: number | null
  height: number | null
  playbackId: string | null
  mp4: "ready" | "preparing" | "none" | "errored"
}

function libraryAsset(asset: Mux.Video.Asset): LibraryAsset {
  const video = asset.tracks?.find((t) => t.type === "video")
  const files = asset.static_renditions?.files ?? []
  const mp4 = files.some((f) => f.status === "ready")
    ? "ready"
    : files.some((f) => f.status === "preparing")
      ? "preparing"
      : files.some((f) => f.status === "errored")
        ? "errored"
        : "none"
  return {
    id: asset.id,
    status: asset.status,
    error: asset.status === "errored" ? asset.errors?.messages?.join(" ") || "Mux couldn't process this video." : null,
    createdAt: new Date(Number(asset.created_at) * 1000),
    durationSeconds: asset.duration ? Math.round(asset.duration) : null,
    aspectRatio: asset.aspect_ratio ?? null,
    width: video?.max_width ?? null,
    height: video?.max_height ?? null,
    playbackId: asset.playback_ids?.find((p) => p.policy === "signed")?.id ?? null,
    mp4,
  }
}

// Every video stored in Mux, newest first (Mux hands them over 100 at a time)
export async function listAllAssets(max = 5000): Promise<LibraryAsset[]> {
  const out: LibraryAsset[] = []
  for await (const asset of mux().video.assets.list({ limit: 100 })) {
    out.push(libraryAsset(asset))
    if (out.length >= max) break
  }
  return out
}

// Permanently removes a video from Mux. Ignores videos that are already gone.
export async function deleteAsset(assetId: string) {
  try {
    await mux().video.assets.delete(assetId)
  } catch (error) {
    if ((error as { status?: number }).status === 404) return
    throw error
  }
}

// ---------- Private playback --------------------------------------------------

// Signed links that expire, so only people our server allows can watch or see covers
export async function signPlayback(playbackId: string, coverTimeSeconds: number | null): Promise<PlaybackTokens> {
  const tokens = await mux().jwt.signPlaybackId(playbackId, {
    expiration: "12h",
    type: ["video", ["thumbnail", { time: String(coverTimeSeconds ?? 5) }], "storyboard"],
  })
  return {
    playback: tokens["playback-token"] ?? "",
    thumbnail: tokens["thumbnail-token"] ?? "",
    storyboard: tokens["storyboard-token"] ?? "",
  }
}

// A small cover image for lesson lists
export async function coverImageUrl(playbackId: string, coverTimeSeconds: number | null, width = 480) {
  const token = await mux().jwt.signPlaybackId(playbackId, {
    expiration: "12h",
    type: "thumbnail",
    params: { time: String(coverTimeSeconds ?? 5), width: String(width) },
  })
  return `https://image.mux.com/${playbackId}/thumbnail.webp?token=${token}`
}

// The full-quality MP4 Mux keeps for downloading (ready a few minutes after processing)
export async function downloadUrl(playbackId: string) {
  const token = await mux().jwt.signPlaybackId(playbackId, { expiration: "1h", type: "video" })
  return `https://stream.mux.com/${playbackId}/highest.mp4?token=${token}`
}

// ---------- Webhooks ------------------------------------------------------------

// Checks a message really came from Mux (throws if not) and returns the event
export async function readWebhook(body: string, headers: Headers) {
  return mux().webhooks.unwrap(body, headers)
}
