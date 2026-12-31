// My Dashboard - the personal home page for students and Free Members
// src\app\(protected)\account\page.tsx
//
// Free Members: their free lessons (Lesson 1 of each level) and the invitation to become a student.
// Students: where to carry on, progress across every level (their recommended level first),
// and, for in-person students, places for their filmed lessons and lesson schedule.
// Staff have their own dashboards, so they're sent there; everyone's settings are at /account/settings.

import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import { Suspense } from "react"
import { GateLoading } from "@/components/auth/AccessGate"
import { AgendaList } from "@/components/calendar/CalendarViews"
import { Container } from "@/components/layout/Container"
import { RequestStatus } from "@/components/join/RequestStatus"
import { BecomeStudent } from "@/components/lessons/BecomeStudent"
import { StudentLessonList } from "@/components/lessons/StudentLessonList"
import { withRls } from "@/db"
import { getMyLatestRequest } from "@/lib/applications"
import { getAuthState, requireUser } from "@/lib/auth/dal"
import { accountLabel, hasFullAccess, isStaff, LEVEL_LABELS, LEVELS, MEMBERSHIP_LABELS, roleHomeHref, type SkillLevel } from "@/lib/auth/roles"
import { isLesson } from "@/lib/calendar/kinds"
import { listUpcomingFor } from "@/lib/calendar/service"
import { dateKey, formatDayLong, formatTimeRange, STUDIO_TZ_LABEL } from "@/lib/calendar/time"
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
  const lessons =
    state.status === "signed-in" ? await withCovers(await withRls(state.claims, (tx) => listStudentLessons(tx, user))) : []

  const fullAccess = hasFullAccess(user)
  // A student form waiting for Bill (or just declined) shows in place of the invitation
  const request =
    !fullAccess && state.status === "signed-in" && !user.preview
      ? await withRls(state.claims, (tx) => getMyLatestRequest(tx, user.id))
      : null
  const showRequest = request && (request.status === "pending" || request.status === "declined")
  // Their lessons, and the events, live streams and closures meant for them, in the next 60 days
  const upcoming = state.status === "signed-in" ? await withRls(state.claims, (tx) => listUpcomingFor(tx, user.id, 5, 60)) : []
  const nextLesson = upcoming.find((e) => isLesson(e.kind) && e.status === "scheduled") ?? null
  const isStudent = user.role === "student"
  const recommended = user.level
  const inLevel = (level: SkillLevel) => lessons.filter((l) => l.level === level)
  // Their recommended level first, then the rest in order
  const levelOrder = recommended ? [recommended, ...LEVELS.filter((l) => l !== recommended)] : LEVELS
  const focus = levelOrder.find((level) => inLevel(level).some((l) => !l.completed)) ?? recommended ?? "beginner"
  const focusLessons = inLevel(focus)
  const next = focusLessons.find((l) => !l.completed) ?? null
  const upNext = next ? focusLessons.filter((l) => !l.completed).slice(0, 5) : []
  const freeLessons = lessons.filter((l) => l.canOpen)

  return (
    <main className="flex-1 py-10 sm:py-16">
      <Container>
        <h1 className="font-secondary-display text-4xl sm:text-5xl lg:text-6xl">
          {user.displayName ? `Welcome, ${user.displayName}` : "Welcome"}
        </h1>
        <p className="mt-3 text-lg text-stone-700">
          {accountLabel(user)}
          {recommended ? ` · Recommended level: ${LEVEL_LABELS[recommended]}` : " · No recommended level yet"}
          {isStudent && ` · Membership: ${MEMBERSHIP_LABELS[user.membershipStatus]}`}
        </p>

        {!fullAccess && (
          <>
            {isStudent && !showRequest && (
              <p role="status" className="mt-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-amber-950">
                Your membership is {MEMBERSHIP_LABELS[user.membershipStatus].toLowerCase()}, so only the free lessons are open.{" "}
                <Link href="/account/join" className="font-medium underline">
                  Renew with a student form
                </Link>
              </p>
            )}
            {showRequest ? (
              <RequestStatus request={request} email={user.email} className="mt-8" />
            ) : (
              !isStudent && <BecomeStudent className="mt-8" />
            )}
            <section aria-labelledby="free-lessons" className="mt-10">
              <h2 id="free-lessons" className="font-secondary-display text-3xl sm:text-4xl">
                Your free lessons
              </h2>
              <p className="mt-2 text-stone-700">Lesson 1 of every level is yours to try.</p>
              <div className="mt-6">
                <StudentLessonList lessons={freeLessons} />
              </div>
            </section>
            <section aria-labelledby="free-tools" className={`${card} mt-10`}>
              <h2 id="free-tools" className="text-xl font-semibold">
                Also free
              </h2>
              <ul className="mt-3 list-disc space-y-1 pl-6 text-stone-700">
                <li>
                  The guitar tuner (the Tune Up button on the{" "}
                  <Link href="/tour/lesson-example" className="text-blue-700 underline hover:text-blue-800">
                    lesson example
                  </Link>
                  )
                </li>
                <li>Public events and live streams</li>
                <li>The placement test, to find your recommended level</li>
              </ul>
            </section>
          </>
        )}

        {fullAccess && (
          <>
            <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
              <section aria-labelledby="continue" className={card}>
                <h2 id="continue" className="text-xl font-semibold">
                  {next ? (focusLessons.some((l) => l.completed) ? "Continue where you left off" : "Start here") : "All caught up"}
                </h2>
                {next ? (
                  <>
                    <p className="mt-3 text-stone-700">
                      Next up in {LEVEL_LABELS[focus]}:{" "}
                      <span className="font-medium text-stone-900">Lesson {formatLessonNumber(next.number, next.part)}</span>
                      {next.title ? ` - ${next.title}` : ""}
                    </p>
                    <Link href={`/${focus}/lessons/${lessonSlug(next.number, next.part)}`} className={`${primaryButton} mt-4 sm:w-fit`}>
                      {focusLessons.some((l) => l.completed) ? "Continue" : "Start Lesson"}
                    </Link>
                  </>
                ) : (
                  <p className="mt-3 text-stone-700">
                    {lessons.length ? "You've completed every lesson so far. New lessons will appear here." : "Lessons are on their way."}
                  </p>
                )}
              </section>

              <section aria-labelledby="progress" className={card}>
                <h2 id="progress" className="text-xl font-semibold">
                  Your progress
                </h2>
                <ul className="mt-4 flex flex-col gap-4">
                  {levelOrder.map((level) => {
                    const all = inLevel(level)
                    const done = all.filter((l) => l.completed).length
                    const percent = all.length ? Math.round((done / all.length) * 100) : 0
                    return (
                      <li key={level}>
                        <Link href={`/${level}`} className="group block">
                          <span className="flex items-baseline justify-between gap-3">
                            <span className="font-medium text-stone-900 group-hover:text-blue-700">
                              {LEVEL_LABELS[level]}
                              {level === recommended && (
                                <span className="ml-2 rounded-full bg-blue-100 px-2 py-0.5 text-xs font-semibold text-blue-800">
                                  Recommended
                                </span>
                              )}
                            </span>
                            <span className="text-sm text-stone-600">
                              {done} of {all.length} done
                            </span>
                          </span>
                          <span
                            className="mt-1 block h-2.5 w-full overflow-hidden rounded-full bg-stone-200"
                            role="progressbar"
                            aria-label={`${LEVEL_LABELS[level]} progress`}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={percent}
                          >
                            <span className="block h-full rounded-full bg-green-600" style={{ width: `${percent}%` }} />
                          </span>
                          {all.length > 0 && done === all.length && (
                            <span className="mt-1 block text-sm font-medium text-green-800">Finished every {LEVEL_LABELS[level]} lesson</span>
                          )}
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              </section>
            </div>

            {user.studentType === "in_person" && (
              <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
                <section aria-labelledby="filmed" className={card}>
                  <h2 id="filmed" className="text-xl font-semibold">
                    My filmed lessons
                  </h2>
                  <p className="mt-3 text-stone-700">
                    Every lesson with Bill is filmed. After he looks it over, the video appears here for you to practise with.
                  </p>
                </section>
                <section aria-labelledby="schedule" className={card}>
                  <h2 id="schedule" className="text-xl font-semibold">
                    My lessons with Bill
                  </h2>
                  {nextLesson ? (
                    <p className="mt-3 text-stone-700">
                      Next lesson:{" "}
                      <span className="font-medium text-stone-900">
                        {formatDayLong(dateKey(nextLesson.startsAt))}, {formatTimeRange(nextLesson)}
                      </span>{" "}
                      ({STUDIO_TZ_LABEL}){nextLesson.locationName ? ` at ${nextLesson.locationName}` : ""}.
                    </p>
                  ) : (
                    <p className="mt-3 text-stone-700">Bill will set your lesson time. It will show here and on your schedule.</p>
                  )}
                  <Link href="/account/schedule" className="mt-3 inline-block text-blue-700 underline hover:text-blue-800">
                    My Schedule
                  </Link>
                </section>
              </div>
            )}

            {upNext.length > 0 && (
              <section aria-labelledby="up-next" className="mt-10">
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <h2 id="up-next" className="font-secondary-display text-3xl sm:text-4xl">
                    Up next in {LEVEL_LABELS[focus]}
                  </h2>
                  <Link href={`/${focus}`} className="text-blue-700 underline hover:text-blue-800">
                    All {LEVEL_LABELS[focus]} lessons
                  </Link>
                </div>
                <p className="mt-2 text-stone-700">Open any lesson, at any level, in any order.</p>
                <div className="mt-6">
                  <StudentLessonList lessons={upNext} />
                </div>
              </section>
            )}

            <section aria-labelledby="coming" className={`${card} mt-10`}>
              <h2 id="coming" className="text-xl font-semibold">
                Coming soon to your dashboard
              </h2>
              <ul className="mt-3 list-disc space-y-1 pl-6 text-stone-700">
                <li>Watching live streams here</li>
                <li>Messages with Bill</li>
                <li>Quiz points and prizes</li>
              </ul>
            </section>
          </>
        )}

        <section aria-labelledby="coming-up" className="mt-10">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 id="coming-up" className="font-secondary-display text-3xl sm:text-4xl">
              Coming up
            </h2>
            <Link href="/account/schedule" className="text-blue-700 underline hover:text-blue-800">
              My Schedule
            </Link>
          </div>
          <p className="mt-1 text-sm text-stone-600">Times are {STUDIO_TZ_LABEL}.</p>
          <div className="mt-4">
            <AgendaList entries={upcoming} forStaff={false} empty="Nothing on your calendar in the next 60 days." />
          </div>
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
