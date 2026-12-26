// Lesson Content - the body of a lesson page
// src\components\lessons\LessonContent.tsx
//
// Used by the student lesson page and by the admin Preview, so Bill sees exactly what students see.
// Videos play through Mux with private, expiring links signed by the server (src/lib/video).
// A video that isn't ready yet shows a placeholder.

import type { ReactNode } from "react"
import { Markdown } from "@/components/content/Markdown"
import { TabViewer } from "@/components/media/TabViewer"
import { MuxVideo } from "@/components/media/MuxVideo"
import type { PlaybackTokens } from "@/lib/video/types"

export type LessonContentVideo = {
  id: string
  kind: "main" | "extra"
  title: string
  tabTex: string | null
  playback: { playbackId: string; tokens: PlaybackTokens } | null
}

type LessonContentProps = {
  heading: string // e.g. "Lesson 5.10"
  title: string
  description: string
  notes: string
  tabTex: string | null
  videos: LessonContentVideo[]
  footer?: ReactNode // progress button, quiz, previous/next links
}

function VideoSlot({ video }: { video: LessonContentVideo }) {
  if (video.playback) {
    return <MuxVideo playbackId={video.playback.playbackId} tokens={video.playback.tokens} title={video.title || "Lesson video"} />
  }
  return (
    <div className="flex aspect-video w-full items-center justify-center rounded-lg bg-stone-800 p-4 text-center text-stone-300">
      Video coming soon
    </div>
  )
}

export function LessonContent({ heading, title, description, notes, tabTex, videos, footer }: LessonContentProps) {
  const main = videos.find((v) => v.kind === "main")
  const extras = videos.filter((v) => v.kind === "extra")

  return (
    <article className="flex flex-col gap-10">
      <header>
        <p className="text-lg font-medium text-blue-700">{heading}</p>
        <h1 className="mt-1 font-secondary-display text-4xl text-balance sm:text-5xl lg:text-6xl">{title || "Untitled lesson"}</h1>
        {description && <p className="mt-3 max-w-3xl text-lg text-stone-700">{description}</p>}
      </header>

      {/* Phones and tablets: video, then tab. Large screens: side by side when there's a tab. */}
      <div className={`grid grid-cols-1 gap-6 ${tabTex ? "xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]" : ""}`}>
        {main && <VideoSlot video={main} />}
        {tabTex && <TabViewer tex={tabTex} title={`Tablature for ${title}`} showNotation={false} />}
      </div>

      {notes.trim() && (
        <section aria-labelledby="lesson-notes" className="max-w-3xl">
          <h2 id="lesson-notes" className="mb-4 font-secondary-display text-3xl">Lesson Notes</h2>
          <Markdown>{notes}</Markdown>
        </section>
      )}

      {extras.length > 0 && (
        <section aria-labelledby="extra-videos">
          <h2 id="extra-videos" className="mb-4 font-secondary-display text-3xl">Extra Videos</h2>
          <ul className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            {extras.map((video) => (
              <li key={video.id} className="flex flex-col gap-3">
                <h3 className="text-xl font-semibold">{video.title || "Extra video"}</h3>
                <VideoSlot video={video} />
                {video.tabTex && <TabViewer tex={video.tabTex} title={`Tablature for ${video.title}`} showNotation={false} />}
              </li>
            ))}
          </ul>
        </section>
      )}

      {footer}
    </article>
  )
}
