// Video helpers used by Server Actions - kept out of the "use server" files on purpose:
// every export of a "use server" file can be called from the browser, and these must not be.
// src\lib\video\server-helpers.ts

import "server-only"
import type { LessonVideo } from "@/db/schema"
import { deleteAsset, signPlayback, videoConfigured } from "./index"
import type { VideoInfo } from "./types"

export type { VideoInfo }

// Removes videos from Mux that no lesson uses any more. Runs after the database change is saved,
// and never blocks the action: a video left behind costs a little storage, nothing more.
export async function cleanUpAssets(assetIds: string[]) {
  for (const id of assetIds) {
    try {
      await deleteAsset(id)
    } catch (error) {
      console.error(`[video] Couldn't delete Mux asset ${id}`, error)
    }
  }
}

// Turns a database row into what the editor shows, signing playback links when it's ready
export async function videoInfoFromRow(row: LessonVideo): Promise<VideoInfo> {
  return {
    status: row.status,
    error: row.errorMessage,
    durationSeconds: row.durationSeconds,
    aspectRatio: row.aspectRatio,
    playback:
      row.status === "ready" && row.playbackId && videoConfigured
        ? { playbackId: row.playbackId, tokens: await signPlayback(row.playbackId, row.coverTimeSeconds) }
        : null,
  }
}
