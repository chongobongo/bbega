// Student Lesson Page - one published lesson, for any level
// src\components\lessons\StudentLessonPage.tsx
//
// Used by /beginner/lessons/[lesson], /intermediate/lessons/[lesson] and /advanced/lessons/[lesson].
// The level's layout has already checked the student can open this level, and the database
// only returns published lessons they're allowed to see.

import Link from "next/link"
import { Suspense } from "react"
import { GateLoading } from "@/components/auth/AccessGate"
import { Container } from "@/components/layout/Container"
import { withRls } from "@/db"
import { getAuthState } from "@/lib/auth/dal"
import { LEVEL_LABELS, type SkillLevel } from "@/lib/auth/roles"
import { formatLessonNumber, lessonSlug, parseLessonSlug } from "@/lib/lessons/numbering"
import { getPublishedLesson, listStudentLessons } from "@/lib/lessons/service"
import { video } from "@/lib/video"
import { CompleteButton } from "./CompleteButton"
import { LessonContent } from "./LessonContent"

type Props = { level: SkillLevel; params: Promise<{ lesson: string }> }

export function StudentLessonPage({ level, params }: Props) {
  return (
    <main className="flex-1 py-10 sm:py-16">
      <Container>
        <Suspense fallback={<GateLoading />}>
          <LessonLoader level={level} params={params} />
        </Suspense>
      </Container>
    </main>
  )
}

async function LessonLoader({ level, params }: Props) {
  const { lesson: slug } = await params
  const parsed = parseLessonSlug(slug)
  const state = await getAuthState()
  if (state.status !== "signed-in" || !parsed) return <Unavailable level={level} />

  const data = await withRls(state.claims, async (tx) => {
    const lesson = await getPublishedLesson(tx, level, parsed.number, parsed.part)
    const list = lesson ? await listStudentLessons(tx, state.user.id, level) : []
    return lesson ? { ...lesson, list } : null
  })
  if (!data) return <Unavailable level={level} />

  const { lesson, version, videos, list } = data
  const index = list.findIndex((l) => l.id === lesson.id)
  const previous = index > 0 ? list[index - 1] : null
  const next = index >= 0 && index < list.length - 1 ? list[index + 1] : null
  const completed = list[index]?.completed ?? false
  const hrefOf = (l: { number: number; part: number }) => `/${level}/lessons/${lessonSlug(l.number, l.part)}`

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
      <Link href="/account" className="text-blue-700 underline hover:text-blue-800">
        &larr; My lessons
      </Link>
      <div className="mt-6">
        <LessonContent
          heading={`${LEVEL_LABELS[level]} · Lesson ${formatLessonNumber(lesson.number, lesson.part)}`}
          title={version.title}
          description={version.description}
          notes={version.notes}
          tabTex={version.tabTex}
          videos={playable}
          footer={
            <>
              {/* Quizzes are optional and just for fun - placeholder until they're built */}
              <section aria-labelledby="quiz" className="rounded-lg border border-stone-200 bg-white p-6 shadow-sm">
                <h2 id="quiz" className="font-secondary-display text-3xl">Lesson Quiz</h2>
                <p className="mt-2 text-stone-700">Quick, optional and just for fun. Earn points for picks, strings and more.</p>
                <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                  <button type="button" disabled className="h-12 rounded-lg bg-stone-200 px-6 text-lg text-stone-500">
                    Quiz coming soon
                  </button>
                  {next && (
                    <Link
                      href={hrefOf(next)}
                      className="flex h-12 items-center justify-center rounded-lg border border-stone-300 bg-white px-6 text-lg text-stone-800 hover:bg-stone-50"
                    >
                      Skip Quiz
                    </Link>
                  )}
                </div>
              </section>

              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <CompleteButton lessonId={lesson.id} completed={completed} />
                <nav aria-label="Lessons" className="flex gap-3">
                  {previous && (
                    <Link href={hrefOf(previous)} className="rounded-lg px-4 py-2 text-blue-700 hover:bg-blue-50">
                      &larr; {formatLessonNumber(previous.number, previous.part)}
                    </Link>
                  )}
                  {next && (
                    <Link href={hrefOf(next)} className="rounded-lg px-4 py-2 text-blue-700 hover:bg-blue-50">
                      {formatLessonNumber(next.number, next.part)} &rarr;
                    </Link>
                  )}
                </nav>
              </div>
            </>
          }
        />
      </div>
    </>
  )
}

function Unavailable({ level }: { level: SkillLevel }) {
  return (
    <div className="flex min-h-[50dvh] flex-col items-center justify-center gap-4 text-center">
      <h1 className="font-secondary-display text-4xl sm:text-5xl">This lesson isn&apos;t available right now</h1>
      <p className="max-w-md text-lg text-stone-700">It may have been moved or taken down for an update.</p>
      <Link
        href={`/${level}`}
        className="flex h-12 items-center justify-center rounded-lg bg-blue-600 px-6 text-lg text-white hover:bg-blue-700"
      >
        {LEVEL_LABELS[level]} Lessons
      </Link>
    </div>
  )
}
