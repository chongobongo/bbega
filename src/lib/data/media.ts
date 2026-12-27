// Data tab - the Media library and the health checks
// src\lib\data\media.ts
//
// Server-only. Lists every video in Mux, matches each one to the lessons that use it (by its Mux
// video ID), and compares the two sides to find problems. Run inside withRls() as the admin.

import "server-only"
import { sql } from "drizzle-orm"
import type { Transaction } from "@/db"
import type { LessonStatus, SkillLevel } from "@/db/schema"
import { lessonLabel } from "@/lib/lessons/numbering"
import { coverImageUrl, listAllAssets, videoConfigured, type LibraryAsset } from "@/lib/video"

export type VideoUse = {
  rowId: string
  lessonId: string
  lessonLabel: string
  lessonStatus: LessonStatus
  version: "published" | "draft" | "older"
  kind: "main" | "extra"
  slotTitle: string
  source: string | null
  coverTimeSeconds: number | null
}

export type LibraryItem = LibraryAsset & {
  usedBy: VideoUse[]
  source: string | null // "recording" or "upload", from the lesson that uses it
  thumbnailUrl: string | null
  upright: boolean
}

export type HealthItem = {
  severity: "problem" | "warning"
  title: string
  detail: string
  href: string
  hrefLabel: string
}

export type MediaLibrary = {
  configured: boolean
  muxError: string | null // set when Mux couldn't be reached; the database checks still run
  items: LibraryItem[]
  totals: { videos: number; seconds: number; inUse: number; unused: number; problems: number }
  health: HealthItem[]
}

type VideoRow = {
  id: string
  lesson_id: string
  lesson_status: LessonStatus
  level: SkillLevel | null
  number: number | null
  part: number | null
  title: string
  which: "published" | "draft" | "older"
  kind: "main" | "extra"
  slot_title: string
  status: string
  asset_id: string | null
  aspect_ratio: string | null
  source: string | null
  cover_time_seconds: number | null
  error_message: string | null
  stale: boolean
}

const isUpright = (width: number | null, height: number | null, ratio: string | null) => {
  if (width && height) return height > width
  const [w, h] = (ratio ?? "").split(":").map(Number)
  return Boolean(w && h && h > w)
}

const notWide = (ratio: string | null) => Boolean(ratio && ratio !== "16:9")

export async function getMediaLibrary(tx: Transaction, options: { thumbnails?: boolean } = {}): Promise<MediaLibrary> {
  // Every video slot in every version, with the lesson it belongs to
  const rows = [
    ...(await tx.execute<VideoRow>(sql`
      select vd.id, v.lesson_id, l.status as lesson_status, coalesce(l.level, v.level) as level,
        coalesce(l.number, v.number) as number, coalesce(l.part, v.part) as part, v.title,
        case when l.published_version_id = v.id then 'published' when l.draft_version_id = v.id then 'draft' else 'older' end as which,
        vd.kind, vd.title as slot_title, vd.status, vd.provider_asset_id as asset_id, vd.aspect_ratio, vd.source,
        vd.cover_time_seconds, vd.error_message,
        (vd.status in ('uploading', 'processing') and vd.updated_at < now() - interval '2 hours') as stale
      from public.lesson_videos vd
      join public.lesson_versions v on v.id = vd.version_id
      join public.lessons l on l.id = v.lesson_id`)),
  ]
  const label = (r: VideoRow) => lessonLabel(r.number === null ? null : r.level, r.number, r.part, r.title)

  const usesByAsset = new Map<string, VideoUse[]>()
  for (const r of rows) {
    if (!r.asset_id) continue
    const use: VideoUse = {
      rowId: r.id,
      lessonId: r.lesson_id,
      lessonLabel: label(r),
      lessonStatus: r.lesson_status,
      version: r.which,
      kind: r.kind,
      slotTitle: r.slot_title,
      source: r.source,
      coverTimeSeconds: r.cover_time_seconds,
    }
    usesByAsset.set(r.asset_id, [...(usesByAsset.get(r.asset_id) ?? []), use])
  }

  let assets: LibraryAsset[] = []
  let muxError: string | null = null
  if (videoConfigured) {
    try {
      assets = await listAllAssets()
    } catch (error) {
      console.error("[data] couldn't list Mux videos", error)
      muxError = "Mux couldn't be reached, so the Media list and the Mux checks are missing. Try again in a moment."
    }
  }
  const muxIds = new Set(assets.map((a) => a.id))

  const items: LibraryItem[] = await Promise.all(
    assets.map(async (asset) => {
      const usedBy = usesByAsset.get(asset.id) ?? []
      const cover = usedBy.find((u) => u.coverTimeSeconds !== null)?.coverTimeSeconds ?? null
      return {
        ...asset,
        usedBy,
        source: usedBy.find((u) => u.source)?.source ?? null,
        upright: isUpright(asset.width, asset.height, asset.aspectRatio),
        thumbnailUrl:
          options.thumbnails && asset.playbackId && asset.status === "ready"
            ? await coverImageUrl(asset.playbackId, cover, 320)
            : null,
      }
    }),
  )

  // ---------- Health checks ----------
  const health: HealthItem[] = []
  const lessonHref = (r: VideoRow) => (r.lesson_status === "repository" ? "/admin/lessons/repository" : `/admin/lessons/${r.lesson_id}`)
  const where = (r: VideoRow) => `${label(r)} (${r.which} version, ${r.kind === "main" ? "main video" : `extra video "${r.slot_title}"`})`

  if (!muxError && videoConfigured) {
    for (const r of rows) {
      if (r.status === "ready" && r.asset_id && !muxIds.has(r.asset_id)) {
        health.push({
          severity: "problem",
          title: "Lesson points at a video Mux doesn't have",
          detail: `${where(r)}. Students will see an error. Replace the video.`,
          href: lessonHref(r),
          hrefLabel: "Open the lesson",
        })
      }
    }
    for (const item of items) {
      if (item.status === "errored") {
        health.push({
          severity: "problem",
          title: "Mux couldn't process a video",
          detail: item.error ?? "",
          href: `/admin/data/media?show=problems`,
          hrefLabel: "See it in Media",
        })
      }
    }
    const unused = items.filter((i) => i.usedBy.length === 0 && i.status !== "preparing")
    if (unused.length) {
      health.push({
        severity: "warning",
        title: `${unused.length} video${unused.length === 1 ? "" : "s"} in Mux that no lesson uses`,
        detail: "Leftovers, such as a take whose upload finished after the page closed. They can be deleted in Media.",
        href: "/admin/data/media?show=unused",
        hrefLabel: "See unused videos",
      })
    }
  }

  // Published lessons whose students-facing main video isn't playable
  const publishedLessons = new Map<string, VideoRow[]>()
  for (const r of rows) {
    if (r.lesson_status === "published" && r.which === "published") {
      publishedLessons.set(r.lesson_id, [...(publishedLessons.get(r.lesson_id) ?? []), r])
    }
  }
  const publishedWithoutVideo = await tx.execute<{ id: string; level: SkillLevel; number: number; part: number; title: string }>(sql`
    select l.id, l.level, l.number, l.part, v.title
    from public.lessons l join public.lesson_versions v on v.id = l.published_version_id
    where l.status = 'published'
      and not exists (select 1 from public.lesson_videos vd where vd.version_id = v.id and vd.kind = 'main')`)
  for (const l of publishedWithoutVideo) {
    health.push({
      severity: "problem",
      title: "Published lesson with no main video",
      detail: lessonLabel(l.level, l.number, l.part, l.title),
      href: `/admin/lessons/${l.id}`,
      hrefLabel: "Open the lesson",
    })
  }
  for (const videos of publishedLessons.values()) {
    const main = videos.find((v) => v.kind === "main")
    if (main && main.status !== "ready") {
      const state = { empty: "No video has been added", uploading: "The video is still uploading", processing: "The video is still processing", error: "The video failed" }[
        main.status
      ]
      health.push({
        severity: "problem",
        title: "Published lesson without a playable main video",
        detail: `${label(main)}. ${state ?? "The video isn't ready"}${main.error_message ? `: ${main.error_message}` : "."}`,
        href: lessonHref(main),
        hrefLabel: "Open the lesson",
      })
    }
  }

  for (const r of rows) {
    if (r.stale) {
      health.push({
        severity: "warning",
        title: "Upload that started but never finished",
        detail: `${where(r)}. Upload or record the video again.`,
        href: lessonHref(r),
        hrefLabel: "Open the lesson",
      })
    }
  }

  // The published and draft versions often share one video: report it once
  const shapeSeen = new Set<string>()
  for (const r of rows) {
    const key = `${r.lesson_id}:${r.asset_id}`
    if (r.status === "ready" && r.which !== "older" && notWide(r.aspect_ratio) && !shapeSeen.has(key)) {
      shapeSeen.add(key)
      health.push({
        severity: "warning",
        title: isUpright(null, null, r.aspect_ratio) ? "Upright video" : "Video that isn't 16:9",
        detail: `${where(r)} is ${r.aspect_ratio}. Students will see black bars at the sides.`,
        href: lessonHref(r),
        hrefLabel: "Open the lesson",
      })
    }
  }

  health.sort((a, b) => (a.severity === b.severity ? 0 : a.severity === "problem" ? -1 : 1))

  const inUse = items.filter((i) => i.usedBy.length > 0).length
  return {
    configured: videoConfigured,
    muxError,
    items,
    totals: {
      videos: items.length,
      seconds: items.reduce((sum, i) => sum + (i.durationSeconds ?? 0), 0),
      inUse,
      unused: items.length - inUse,
      problems: health.filter((h) => h.severity === "problem").length,
    },
    health,
  }
}
