// Admin - Preview a lesson exactly as students will see it (draft changes included)
// src\app\(protected)\admin\lessons\[id]\preview\page.tsx

import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { GateLoading } from "@/components/auth/AccessGate"
import { Container } from "@/components/layout/Container"
import { LessonContent } from "@/components/lessons/LessonContent"
import { withRls } from "@/db"
import { getSessionClaims } from "@/lib/auth/dal"
import { LEVEL_LABELS } from "@/lib/auth/roles"
import { formatLessonNumber } from "@/lib/lessons/numbering"
import { getEditableLesson } from "@/lib/lessons/service"
import { video } from "@/lib/video"

export const metadata: Metadata = {
  title: "Preview Lesson | Bill Blair's Electric Guitar Academy",
}

export default function PreviewLessonPage({ params }: PageProps<"/admin/lessons/[id]/preview">) {
  return (
    <main className="flex-1 py-10 sm:py-16">
      <Container>
        <Suspense fallback={<GateLoading />}>
          <Preview params={params} />
        </Suspense>
      </Container>
    </main>
  )
}

async function Preview({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound()
  const claims = await getSessionClaims()
  if (!claims) return null
  const editable = await withRls(claims, (tx) => getEditableLesson(tx, id))
  if (!editable) notFound()
  const { version, videos } = editable

  const playable = await Promise.all(
    videos.map(async (v) => ({
      id: v.id,
      kind: v.kind,
      title: v.title,
      tabTex: v.tabTex,
      playbackUrl: v.providerAssetId ? await video.getPlaybackUrl(v.providerAssetId) : null,
    })),
  )

  return (
    <>
      <div className="mb-8 flex flex-col gap-3 rounded-lg border border-amber-300 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-amber-900">Preview: this is how students will see the lesson, including unpublished changes.</p>
        <Link href={`/admin/lessons/${id}`} className="font-medium text-blue-700 underline">
          Back to editing
        </Link>
      </div>
      <LessonContent
        heading={`${LEVEL_LABELS[version.level]} · Lesson ${formatLessonNumber(version.number, version.part)}`}
        title={version.title}
        description={version.description}
        notes={version.notes}
        tabTex={version.tabTex}
        videos={playable}
      />
    </>
  )
}
