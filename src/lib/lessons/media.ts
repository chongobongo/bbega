// Lesson media - signs private video links and cover images for lesson pages and lists
// src\lib\lessons\media.ts

import "server-only"
import type { Transaction } from "@/db"
import type { LessonVideo } from "@/db/schema"
import { coverImageUrl, signPlayback, videoConfigured } from "@/lib/video"
import { mainVideosForLessons, type StudentLessonRow } from "./service"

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

export type LessonListItem = StudentLessonRow & { coverUrl: string | null; durationSeconds: number | null }

// Adds each lesson's cover image and length (from its main video) to a lesson list
export async function withCovers(tx: Transaction, rows: StudentLessonRow[]): Promise<LessonListItem[]> {
  const mains = await mainVideosForLessons(tx, rows.map((r) => r.id))
  const byLesson = new Map(mains.map((m) => [m.lessonId, m]))
  return Promise.all(
    rows.map(async (row) => {
      const main = byLesson.get(row.id)
      return {
        ...row,
        durationSeconds: main?.durationSeconds ?? null,
        coverUrl: videoConfigured && main?.playbackId ? await coverImageUrl(main.playbackId, main.coverTimeSeconds, 320) : null,
      }
    }),
  )
}
