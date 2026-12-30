// Lesson media - signs private video links and cover images for lesson pages and lists
// src\lib\lessons\media.ts

import "server-only"
import type { LessonVideo } from "@/db/schema"
import { coverImageUrl, signPlayback, videoConfigured } from "@/lib/video"
import type { StudentLessonRow } from "./service"

// Videos for LessonContent, with playback links for the ones that are ready
export async function playableVideos(videos: LessonVideo[]) {
  return Promise.all(
    videos.map(async (v) => ({
      id: v.id,
      kind: v.kind,
      title: v.title,
      tabTex: v.tabTex,
      playback:
        videoConfigured && v.status === "ready" && v.playbackId
          ? { playbackId: v.playbackId, tokens: await signPlayback(v.playbackId, v.coverTimeSeconds) }
          : null,
    })),
  )
}

export type LessonListItem = StudentLessonRow & { coverUrl: string | null }

// Adds each lesson's cover image (from its main video) to a lesson list. Locked lessons get
// covers too: a cover is only a still picture, and it shows Free Members what joining opens.
export async function withCovers(rows: StudentLessonRow[]): Promise<LessonListItem[]> {
  return Promise.all(
    rows.map(async (row) => ({
      ...row,
      coverUrl: videoConfigured && row.playbackId ? await coverImageUrl(row.playbackId, row.coverTimeSeconds, 320) : null,
    })),
  )
}
