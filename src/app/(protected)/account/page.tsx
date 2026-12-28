// My Dashboard - the student's personal home page (members and trial members)
// src\app\(protected)\account\page.tsx
//
// Welcome, where to carry on, progress at their level, and their Lesson List. Staff have their
// own dashboards, so they're sent there; everyone's settings are at /account/settings.

import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import { Suspense } from "react"
import { GateLoading } from "@/components/auth/AccessGate"
import { Container } from "@/components/layout/Container"
import { StudentLessonList } from "@/components/lessons/StudentLessonList"
import { withRls } from "@/db"
import { getAuthState, requireUser } from "@/lib/auth/dal"
import { canAccessLevel, isStaff, LEVEL_LABELS, LEVELS, MEMBERSHIP_LABELS, roleHomeHref, ROLE_LABELS } from "@/lib/auth/roles"
import { withCovers } from "@/lib/lessons/media"
import { formatLessonNumber, lessonSlug } from "@/lib/lessons/numbering"
import { listStudentLessons } from "@/lib/lessons/service"

export const metadata: Metadata = {
  title: "My Dashboard | Bill Blair's Electric Guitar Academy",
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<GateLoading />}>
      <Dashboard />
    </Suspense>
  )
}

const card = "rounded-lg border border-stone-200 bg-white p-6 shadow-sm"
const primaryButton =
  "flex h-12 items-center justify-center rounded-lg bg-blue-600 px-6 text-lg text-white transition-colors hover:bg-blue-700"
const secondaryButton =
  "flex h-12 items-center justify-center rounded-lg border border-stone-300 bg-white px-6 text-lg text-stone-800 transition-colors hover:bg-stone-50"

async function Dashboard() {
  const user = await requireUser("/account")
  if (isStaff(user.role)) redirect(roleHomeHref(user))

  const state = await getAuthState()
  const openLevels = LEVELS.filter((level) => canAccessLevel(user, level))
  const lessons =
    state.status === "signed-in" && openLevels.length
      ? await withRls(state.claims, async (tx) => withCovers(tx, await listStudentLessons(tx, user.id)))
      : []

  // Progress at their own level, and the next lesson they haven't completed
  const ownLevel = user.level && openLevels.includes(user.level) ? user.level : null
  const atLevel = ownLevel ? lessons.filter((l) => l.level === ownLevel) : []
  const done = atLevel.filter((l) => l.completed).length
  const next = atLevel.find((l) => !l.completed) ?? null
  const finished = atLevel.length > 0 && done === atLevel.length
  const percent = atLevel.length ? Math.round((done / atLevel.length) * 100) : 0

  return (
    <main className="flex-1 py-10 sm:py-16">
      <Container>
        <h1 className="font-secondary-display text-4xl sm:text-5xl lg:text-6xl">
          {user.displayName ? `Welcome, ${user.displayName}` : "Welcome"}
        </h1>
        <p className="mt-3 text-lg text-stone-700">
          {ROLE_LABELS[user.role]}
          {user.level ? ` · ${LEVEL_LABELS[user.level]} level` : " · Not placed in a level yet"}
          {` · Membership: ${MEMBERSHIP_LABELS[user.membershipStatus]}`}
        </p>

        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Where to carry on */}
          <section aria-labelledby="continue" className={card}>
            <h2 id="continue" className="text-xl font-semibold">
              {next ? "Continue where you left off" : finished ? "Level complete" : "Getting started"}
            </h2>
            {next && ownLevel ? (
              <>
                <p className="mt-3 text-stone-700">
                  Next up: <span className="font-medium text-stone-900">Lesson {formatLessonNumber(next.number, next.part)}</span>
                  {next.title ? ` - ${next.title}` : ""}
                </p>
                <Link href={`/${ownLevel}/lessons/${lessonSlug(next.number, next.part)}`} className={`${primaryButton} mt-4 sm:w-fit`}>
                  {done === 0 ? "Start Lesson" : "Continue"}
                </Link>
              </>
            ) : finished && ownLevel ? (
              <p className="mt-3 text-stone-700">
                You&apos;ve completed every {LEVEL_LABELS[ownLevel]} lesson. You&apos;re ready for the level exam: your instructor
                will set it up with you.
              </p>
            ) : user.role === "trial" ? (
              <>
                <p className="mt-3 text-stone-700">
                  Take the tour to see how lessons work, and the free placement test to find your level.
                </p>
                <Link href="/tour" className={`${primaryButton} mt-4 sm:w-fit`}>
                  Take the Tour
                </Link>
              </>
            ) : !user.level ? (
              <p className="mt-3 text-stone-700">Bill will place you in a level soon. Your lessons will appear here.</p>
            ) : user.membershipStatus !== "active" ? (
              <p className="mt-3 text-stone-700">
                Your membership is {MEMBERSHIP_LABELS[user.membershipStatus].toLowerCase()}, so your lessons are locked for now.
              </p>
            ) : (
              <p className="mt-3 text-stone-700">There are no lessons at your level yet. New lessons will appear here.</p>
            )}
          </section>

          {/* Progress */}
          <section aria-labelledby="progress" className={card}>
            <h2 id="progress" className="text-xl font-semibold">
              Your progress
            </h2>
            {ownLevel && atLevel.length > 0 ? (
              <>
                <p className="mt-3 text-stone-700">
                  {done} of {atLevel.length} {LEVEL_LABELS[ownLevel]} lessons completed
                </p>
                <div
                  className="mt-2 h-3 w-full overflow-hidden rounded-full bg-stone-200"
                  role="progressbar"
                  aria-label={`${LEVEL_LABELS[ownLevel]} progress`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={percent}
                >
                  <div className="h-full rounded-full bg-green-600" style={{ width: `${percent}%` }} />
                </div>
                {finished && <p className="mt-3 font-medium text-green-800">Ready for the level exam</p>}
              </>
            ) : (
              <p className="mt-3 text-stone-700">Your progress will show here once you have lessons.</p>
            )}
            <ul className="mt-5 flex flex-col gap-2">
              {LEVELS.map((level) => {
                const open = openLevels.includes(level)
                const inLevel = lessons.filter((l) => l.level === level)
                return (
                  <li key={level}>
                    {open ? (
                      <Link
                        href={`/${level}`}
                        className="flex h-11 items-center justify-between rounded-lg border border-blue-200 bg-blue-50 px-4 text-stone-900 transition-colors hover:bg-blue-100"
                      >
                        <span>{LEVEL_LABELS[level]}</span>
                        <span className="text-sm text-blue-800">
                          {inLevel.filter((l) => l.completed).length} of {inLevel.length} done
                        </span>
                      </Link>
                    ) : (
                      <div className="flex h-11 items-center justify-between rounded-lg border border-stone-200 bg-stone-50 px-4 text-stone-500">
                        <span>{LEVEL_LABELS[level]}</span>
                        <span className="text-sm">Locked</span>
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          </section>
        </div>

        {openLevels.length > 0 && (
          <section aria-labelledby="my-lessons" className="mt-10">
            <h2 id="my-lessons" className="font-secondary-display text-3xl sm:text-4xl">
              My Lessons
            </h2>
            <p className="mt-2 text-stone-700">Open any lesson, in any order.</p>
            <div className="mt-6 flex flex-col gap-8">
              {openLevels.map((level) => (
                <div key={level}>
                  <h3 className="mb-3 text-xl font-semibold">{LEVEL_LABELS[level]}</h3>
                  <StudentLessonList lessons={lessons.filter((l) => l.level === level)} />
                </div>
              ))}
            </div>
          </section>
        )}

        <section aria-labelledby="coming" className={`${card} mt-10`}>
          <h2 id="coming" className="text-xl font-semibold">
            Coming soon to your dashboard
          </h2>
          <ul className="mt-3 list-disc space-y-1 pl-6 text-stone-700">
            <li>Upcoming live streams with your instructors</li>
            <li>Messages from your instructor</li>
            <li>Quiz points and prizes</li>
          </ul>
        </section>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link href="/account/settings" className={secondaryButton}>
            Account Settings
          </Link>
        </div>
      </Container>
    </main>
  )
}
