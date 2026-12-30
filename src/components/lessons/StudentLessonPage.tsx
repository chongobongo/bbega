// Student Lesson Page - one published lesson, for any level
// src\components\lessons\StudentLessonPage.tsx
//
// Used by /beginner/lessons/[lesson], /intermediate/lessons/[lesson] and /advanced/lessons/[lesson].
// Anyone signed in can reach it. A locked lesson (for Free Members, all but Lesson 1) shows its
// title, cover and the invitation to become a student; the database won't hand over its content.

import Link from "next/link"
import { Suspense } from "react"
import { GateLoading } from "@/components/auth/AccessGate"
import { Container } from "@/components/layout/Container"
import { withRls } from "@/db"
import { getAuthState } from "@/lib/auth/dal"
import { LEVEL_LABELS, type SkillLevel } from "@/lib/auth/roles"
import { formatLessonNumber, lessonSlug, parseLessonSlug } from "@/lib/lessons/numbering"
import { getPublishedLesson, listStudentLessons, type StudentLessonRow } from "@/lib/lessons/service"
import { playableVideos, withCovers } from "@/lib/lessons/media"
import { BecomeStudent } from "./BecomeStudent"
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
    const list = await listStudentLessons(tx, state.user.id, level)
    const entry = list.find((l) => l.number === parsed.number && l.part === parsed.part)
    if (!entry) return null
    if (!entry.canOpen) return { locked: entry, list }
    const lesson = await getPublishedLesson(tx, level, parsed.number, parsed.part)
    return lesson ? { ...lesson, list, locked: null } : null
  })
  if (!data) return <Unavailable level={level} />
  if (data.locked) return <Locked level={level} lesson={data.locked} />

  const { lesson, version, videos, list } = data
  const index = list.findIndex((l) => l.id === lesson.id)
  const previous = index > 0 ? list[index - 1] : null
  const next = index >= 0 && index < list.length - 1 ? list[index + 1] : null
  const completed = list[index]?.completed ?? false
  const hrefOf = (l: { number: number; part: number }) => `/${level}/lessons/${lessonSlug(l.number, l.part)}`

  const playable = await playableVideos(videos)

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

// A lesson this person can't open yet: what it is, and how to open it
async function Locked({ level, lesson }: { level: SkillLevel; lesson: StudentLessonRow }) {
  const [withCover] = await withCovers([lesson])
  return (
    <>
      <Link href={`/${level}`} className="text-blue-700 underline hover:text-blue-800">
        &larr; {LEVEL_LABELS[level]} Lessons
      </Link>
      <div className="mt-6 grid gap-8 lg:grid-cols-2 lg:items-start">
        <div>
          <p className="text-lg font-semibold text-blue-700">
            {LEVEL_LABELS[level]} · Lesson {formatLessonNumber(lesson.number, lesson.part)}
          </p>
          <h1 className="mt-1 font-secondary-display text-4xl sm:text-5xl">{lesson.title}</h1>
          {lesson.description && <p className="mt-3 text-lg text-stone-700">{lesson.description}</p>}
          <p className="mt-4 inline-block rounded-full bg-stone-100 px-3 py-1 text-sm font-semibold text-stone-700">
            <span aria-hidden="true">🔒 </span>For students
          </p>
        </div>
        <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-stone-900">
          {withCover.coverUrl && (
            // eslint-disable-next-line @next/next/no-img-element -- Mux serves a sized, private image
            <img src={withCover.coverUrl} alt="" className="size-full object-cover opacity-60" />
          )}
          <span className="absolute inset-0 flex items-center justify-center text-5xl" aria-hidden="true">
            🔒
          </span>
        </div>
      </div>
      <BecomeStudent className="mt-8" />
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
