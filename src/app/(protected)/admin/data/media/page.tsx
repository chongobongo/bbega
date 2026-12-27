// Admin - Data tab: Media, every video stored in Mux and which lesson uses it
// src\app\(protected)\admin\data\media\page.tsx

import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { GateLoading } from "@/components/auth/AccessGate"
import { MediaItemActions } from "@/components/data/MediaItemActions"
import { StatCard } from "@/components/data/StatCard"
import { withRls } from "@/db"
import { getSessionClaims } from "@/lib/auth/dal"
import { formatCount, formatDateTime, formatHours, statusLabel } from "@/lib/data/format"
import { getMediaLibrary, type LibraryItem } from "@/lib/data/media"
import { formatDuration } from "@/lib/video/types"

export const metadata: Metadata = {
  title: "Media | Data | Bill Blair's Electric Guitar Academy",
}

const SHOW = [
  { value: "all", label: "All" },
  { value: "used", label: "In use" },
  { value: "unused", label: "Not used by any lesson" },
  { value: "problems", label: "Problems" },
] as const
type Show = (typeof SHOW)[number]["value"]

export default function MediaPage({ searchParams }: PageProps<"/admin/data/media">) {
  return (
    <Suspense fallback={<GateLoading />}>
      <Media searchParams={searchParams} />
    </Suspense>
  )
}

const field = "h-11 rounded-lg border border-stone-300 bg-white px-3 text-stone-800"

const hasProblem = (item: LibraryItem) => item.status === "errored" || item.upright || item.mp4 === "errored"

async function Media({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams
  const one = (key: string) => {
    const value = params[key]
    return ((Array.isArray(value) ? value[0] : value) ?? "").trim()
  }
  const show: Show = SHOW.some((s) => s.value === one("show")) ? (one("show") as Show) : "all"
  const search = one("q").slice(0, 100).toLowerCase()

  const claims = await getSessionClaims()
  if (!claims) return null
  const library = await withRls(claims, (tx) => getMediaLibrary(tx, { thumbnails: true }))

  if (!library.configured) return <p className="text-stone-700">Mux isn&apos;t set up yet, so there&apos;s nothing to show.</p>
  if (library.muxError) return <p className="text-amber-800">{library.muxError}</p>

  const items = library.items.filter((item) => {
    if (show === "used" && item.usedBy.length === 0) return false
    if (show === "unused" && item.usedBy.length > 0) return false
    if (show === "problems" && !hasProblem(item)) return false
    if (search && !item.usedBy.some((u) => u.lessonLabel.toLowerCase().includes(search)) && !item.id.toLowerCase().includes(search)) {
      return false
    }
    return true
  })

  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Videos in Mux" value={formatCount(library.totals.videos)} />
        <StatCard label="Total length" value={formatHours(library.totals.seconds)} />
        <StatCard label="Used by lessons" value={formatCount(library.totals.inUse)} />
        <StatCard
          label="Not used by any lesson"
          value={formatCount(library.totals.unused)}
          tone={library.totals.unused ? "warning" : "plain"}
          href="/admin/data/media?show=unused"
        />
      </div>

      <form method="get" action="/admin/data/media" className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium">Show</span>
          <select name="show" defaultValue={show} className={field}>
            {SHOW.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium">Search by lesson title or number</span>
          <input type="search" name="q" defaultValue={one("q")} className={`${field} sm:w-72`} />
        </label>
        <div className="flex gap-2">
          <button type="submit" className="h-11 cursor-pointer rounded-lg bg-blue-600 px-4 text-white hover:bg-blue-700">
            Apply
          </button>
          <Link
            href="/admin/data/media"
            className="flex h-11 items-center rounded-lg border border-stone-300 bg-white px-4 text-stone-800 hover:bg-stone-50"
          >
            Clear
          </Link>
        </div>
      </form>

      <p className="mt-4 text-stone-600" aria-live="polite">
        {items.length === 0 ? "No videos match." : `${formatCount(items.length)} ${items.length === 1 ? "video" : "videos"}`}
      </p>

      <ul className="mt-2 flex flex-col gap-3">
        {items.map((item) => (
          <MediaRow key={item.id} item={item} />
        ))}
      </ul>
    </>
  )
}

function MediaRow({ item }: { item: LibraryItem }) {
  const facts = [
    item.durationSeconds !== null ? formatDuration(item.durationSeconds) : null,
    item.width && item.height ? `${item.width}×${item.height}` : null,
    item.aspectRatio,
    item.source ? statusLabel(item.source) : null,
    `Made ${formatDateTime(item.createdAt)}`,
  ].filter(Boolean)

  return (
    <li className="flex flex-col gap-4 rounded-lg border border-stone-200 bg-white p-4 shadow-sm sm:flex-row">
      <div className="aspect-video w-full shrink-0 overflow-hidden rounded-md bg-stone-900 sm:w-48">
        {item.thumbnailUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- signed Mux image; next/image would re-host it
          <img src={item.thumbnailUrl} alt="" className="size-full object-contain" loading="lazy" />
        ) : (
          <div className="flex size-full items-center justify-center text-sm text-stone-300">
            {item.status === "errored" ? "Failed" : "Processing"}
          </div>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {item.usedBy.length === 0 ? (
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-sm font-medium text-amber-900">Not used by any lesson</span>
          ) : (
            <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-sm font-medium text-green-900">In use</span>
          )}
          {item.status !== "ready" && (
            <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-sm">{item.status === "errored" ? "Failed" : "Processing"}</span>
          )}
          {item.upright && <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-sm text-amber-900">Upright</span>}
          <span className="text-sm text-stone-600">
            MP4 download: {{ ready: "ready", preparing: "being made", none: "none", errored: "failed" }[item.mp4]}
          </span>
        </div>
        <p className="text-sm text-stone-700">{facts.join(" · ")}</p>
        {item.error && <p className="text-sm text-red-700">{item.error}</p>}
        {item.usedBy.length > 0 && (
          <ul className="flex flex-col gap-1">
            {item.usedBy.map((use) => (
              <li key={use.rowId} className="text-stone-800">
                <Link
                  href={use.lessonStatus === "repository" ? "/admin/lessons/repository" : `/admin/lessons/${use.lessonId}`}
                  className="text-blue-700 underline hover:text-blue-800"
                >
                  {use.lessonLabel}
                </Link>{" "}
                <span className="text-sm text-stone-600">
                  {use.kind === "main" ? "main video" : `extra video "${use.slotTitle}"`}, {statusLabel(use.version).toLowerCase()} version
                  {use.lessonStatus !== "published" && use.lessonStatus !== "draft" ? `, lesson ${statusLabel(use.lessonStatus).toLowerCase()}` : ""}
                </span>
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs break-all text-stone-500">Mux video ID: {item.id}</p>
        <MediaItemActions
          assetId={item.id}
          playbackId={item.status === "ready" ? item.playbackId : null}
          canDelete={item.usedBy.length === 0 && item.status !== "preparing"}
          label={item.usedBy.length ? item.usedBy[0].lessonLabel : `the video made ${formatDateTime(item.createdAt)}`}
        />
      </div>
    </li>
  )
}
