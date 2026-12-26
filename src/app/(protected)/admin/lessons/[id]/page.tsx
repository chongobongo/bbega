// Admin - edit one lesson in the Lesson Maker
// src\app\(protected)\admin\lessons\[id]\page.tsx

import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { GateLoading } from "@/components/auth/AccessGate"
import { Container } from "@/components/layout/Container"
import { LessonEditor, type EditorState } from "@/components/lessons/LessonEditor"
import { withRls } from "@/db"
import { getSessionClaims } from "@/lib/auth/dal"
import { formatLessonNumber } from "@/lib/lessons/numbering"
import { getEditableLesson } from "@/lib/lessons/service"
import { videoConfigured } from "@/lib/video"
import { videoInfoFromRow } from "@/lib/video/server-helpers"

export const metadata: Metadata = {
  title: "Edit Lesson | Bill Blair's Electric Guitar Academy",
}

export default function EditLessonPage({ params }: PageProps<"/admin/lessons/[id]">) {
  return (
    <main className="flex-1 py-10 sm:py-16">
      <Container>
        <Link href="/admin/lessons" className="text-blue-700 underline hover:text-blue-800">
          &larr; Lesson Maker
        </Link>
        <Suspense fallback={<GateLoading />}>
          <Editor params={params} />
        </Suspense>
      </Container>
    </main>
  )
}

async function Editor({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound()
  const claims = await getSessionClaims()
  if (!claims) return null
  const editable = await withRls(claims, (tx) => getEditableLesson(tx, id))
  if (!editable) notFound()

  const { lesson, version, videos, hasDraft } = editable
  const initial: EditorState = {
    level: version.level,
    numberText: version.number === null ? "" : formatLessonNumber(version.number, version.part),
    title: version.title,
    description: version.description,
    notes: version.notes,
    tabTex: version.tabTex ?? "",
    videos: videos.map((v) => ({
      key: v.id,
      id: v.id,
      kind: v.kind,
      title: v.title,
      tabTex: v.tabTex ?? "",
      coverTimeSeconds: v.coverTimeSeconds,
    })),
  }
  const initialMedia = Object.fromEntries(await Promise.all(videos.map(async (v) => [v.id, await videoInfoFromRow(v)] as const)))

  return (
    <>
      <h1 className="mt-4 font-secondary-display text-4xl sm:text-5xl">{version.title || "New Lesson"}</h1>
      <LessonEditor
        lessonId={lesson.id}
        status={lesson.status}
        hasDraft={hasDraft}
        initial={initial}
        videoConfigured={videoConfigured}
        initialMedia={initialMedia}
      />
    </>
  )
}
