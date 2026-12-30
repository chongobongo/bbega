"use server"

// Lesson Maker video actions - uploading to Mux, checking progress, covers and downloads
// src\app\(protected)\admin\lessons\video-actions.ts
//
// Admin only. Video files go straight from Bill's browser to Mux; these actions only hand out
// the one-time upload address and keep the database in step with what Mux reports.

import { headers } from "next/headers"
import { withRls } from "@/db"
import { requireRole } from "@/lib/auth/dal"
import * as lessons from "@/lib/lessons/service"
import {
  checkUpload,
  coverImageUrl,
  createDirectUpload,
  downloadUrl,
  VIDEO_PROVIDER,
  videoConfigured,
} from "@/lib/video"
import { cleanUpAssets, videoInfoFromRow, type VideoInfo } from "@/lib/video/server-helpers"

type Result<T> = ({ ok: true } & T) | { ok: false; error: string }

async function adminClaims() {
  const { claims } = await requireRole(["admin"])
  return claims
}

function failure(error: unknown): { ok: false; error: string } {
  if (error instanceof lessons.LessonError) return { ok: false, error: error.message }
  console.error("[video]", error)
  // Say what kind of problem it was (never the keys themselves), so it can be fixed without digging through logs
  const status = typeof error === "object" && error && "status" in error ? Number(error.status) : undefined
  if (status === 401) return { ok: false, error: "Mux refused the access token. Check MUX_TOKEN_ID and MUX_TOKEN_SECRET are a matching pair." }
  if (status === 403) return { ok: false, error: "The Mux access token doesn't have permission for this. Give it Mux Video read and write." }
  if (status === 404) return { ok: false, error: "Mux couldn't find this video. It may be in a different Mux environment." }
  // Mux explains other refusals itself (for example a plan limit, or a setting it won't accept): show its words.
  // This page is admin-only, and Mux's messages never contain keys.
  if (status && status >= 400 && status < 500) {
    const body = (error as { error?: { messages?: unknown; error?: { messages?: unknown } } }).error
    const messages = body?.messages ?? body?.error?.messages
    const said = Array.isArray(messages) ? messages.filter((m) => typeof m === "string").join(" ") : ""
    return { ok: false, error: `Mux said no (${status})${said ? `: ${said}` : "."}` }
  }
  // A database error has a five-character code (for example 42703 = a missing column: run npm run db:migrate)
  const code = typeof error === "object" && error && "code" in error ? String((error as { code: unknown }).code) : ""
  if (/^(?=.*\d)[0-9A-Z]{5}$/.test(code)) {
    return { ok: false, error: `The database refused the change (code ${code}). Check that npm run db:migrate has been run.` }
  }
  if (error instanceof Error && /private key|signing key|PEM|asn1|decoder/i.test(error.message)) {
    return { ok: false, error: "The Mux signing key couldn't be read. Check MUX_SIGNING_KEY_ID and MUX_SIGNING_PRIVATE_KEY." }
  }
  if (error instanceof Error && /connect|fetch failed|network|timed? ?out/i.test(error.message)) {
    return { ok: false, error: "The server couldn't reach Mux. Please try again in a moment." }
  }
  return { ok: false, error: "Something went wrong talking to Mux. Please try again." }
}

// Step 1 of an upload: a one-time Mux address for this video slot
// source says whether the video came from the dashboard recorder or a file upload (shown in the Data tab)
export async function startVideoUploadAction(
  lessonId: string,
  videoId: string,
  source: lessons.VideoSource = "upload",
): Promise<Result<{ url: string }>> {
  if (!videoConfigured) return { ok: false, error: "Mux isn't set up yet. Add the MUX_ keys to .env.local." }
  try {
    const claims = await adminClaims()
    await withRls(claims, (tx) => lessons.getDraftVideo(tx, lessonId, videoId))

    const h = await headers()
    const origin = h.get("origin") ?? process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"
    const upload = await createDirectUpload(origin, videoId)

    const { orphanAssetIds } = await withRls(claims, (tx) => lessons.recordUploadStarted(tx, videoId, VIDEO_PROVIDER, upload.uploadId, source === "recording" ? "recording" : "upload"))
    await cleanUpAssets(orphanAssetIds)
    return { ok: true, url: upload.url }
  } catch (error) {
    return failure(error)
  }
}

// Asks Mux how a video is getting on and saves the answer. The editor calls this every few
// seconds while a video processes; on the live site the webhook usually gets there first.
export async function checkVideoAction(videoId: string): Promise<Result<{ video: VideoInfo }>> {
  try {
    const claims = await adminClaims()
    let row = await withRls(claims, (tx) => lessons.getVideo(tx, videoId))
    if (!row) return { ok: false, error: "That video wasn't found." }

    const waiting = row.status === "uploading" || row.status === "processing"
    if (waiting && videoConfigured && row.providerUploadId) {
      const state = await checkUpload(row.providerUploadId, row.providerAssetId)
      const uploadId = row.providerUploadId
      row = await withRls(claims, async (tx) => {
        await lessons.applyVideoUpdate(tx, { uploadId }, state)
        return lessons.getVideo(tx, videoId)
      })
      if (!row) return { ok: false, error: "That video wasn't found." }
    }
    return { ok: true, video: await videoInfoFromRow(row) }
  } catch (error) {
    return failure(error)
  }
}

// A preview of the cover image at a chosen second, before it's saved
export async function coverPreviewAction(videoId: string, seconds: number): Promise<Result<{ url: string }>> {
  try {
    const claims = await adminClaims()
    const row = await withRls(claims, (tx) => lessons.getVideo(tx, videoId))
    if (!row?.playbackId) return { ok: false, error: "The video isn't ready yet." }
    return { ok: true, url: await coverImageUrl(row.playbackId, Math.max(0, Math.round(seconds)), 640) }
  } catch (error) {
    return failure(error)
  }
}

// A link to the full-quality MP4 (Mux prepares it a few minutes after processing)
export async function downloadVideoAction(videoId: string): Promise<Result<{ url: string }>> {
  try {
    const claims = await adminClaims()
    const row = await withRls(claims, (tx) => lessons.getVideo(tx, videoId))
    if (!row?.playbackId) return { ok: false, error: "The video isn't ready yet." }
    return { ok: true, url: await downloadUrl(row.playbackId) }
  } catch (error) {
    return failure(error)
  }
}
