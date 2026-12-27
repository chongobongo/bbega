"use server"

// Data tab actions - watching and deleting videos in the Media list
// src\app\(protected)\admin\data\actions.ts
//
// Admin only. The Data tab is otherwise read-only: the one change it can make is deleting a Mux
// video that no lesson uses.

import { sql } from "drizzle-orm"
import { refresh } from "next/cache"
import { withRls } from "@/db"
import { requireRole } from "@/lib/auth/dal"
import { deleteAsset, getAssetState, signPlayback, videoConfigured } from "@/lib/video"
import type { PlaybackTokens } from "@/lib/video/types"

type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string }

const MUX_ID = /^[A-Za-z0-9]{10,80}$/

// A short-lived private link to watch any video in Mux
export async function mediaPlaybackAction(assetId: string): Promise<Result<{ tokens: PlaybackTokens }>> {
  await requireRole(["admin"])
  if (!videoConfigured || !MUX_ID.test(assetId)) return { ok: false, error: "That video can't be played." }
  try {
    const state = await getAssetState(assetId)
    if (state.state !== "ready") return { ok: false, error: "This video isn't ready to play." }
    return { ok: true, tokens: await signPlayback(state.playbackId, null) }
  } catch (error) {
    console.error("[data] playback", error)
    return { ok: false, error: "Mux couldn't be reached. Please try again." }
  }
}

// Deletes a Mux video, but only after checking again that no lesson version uses it
export async function deleteUnusedVideoAction(assetId: string): Promise<Result> {
  const { claims } = await requireRole(["admin"])
  if (!videoConfigured || !MUX_ID.test(assetId)) return { ok: false, error: "That video can't be deleted." }
  try {
    const [use] = await withRls(claims, (tx) =>
      tx.execute<{ used: boolean }>(
        sql`select exists (select 1 from public.lesson_videos where provider_asset_id = ${assetId}) as used`,
      ),
    )
    if (use?.used) return { ok: false, error: "A lesson uses this video now, so it wasn't deleted. Remove it from the lesson first." }
    await deleteAsset(assetId)
  } catch (error) {
    console.error("[data] delete", error)
    return { ok: false, error: "Mux couldn't be reached, so nothing was deleted. Please try again." }
  }
  refresh()
  return { ok: true }
}
