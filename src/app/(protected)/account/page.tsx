// My Account - who you are, your role, level and membership, and where you can go
// src\app\(protected)\account\page.tsx

import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { GateLoading } from "@/components/auth/AccessGate"
import { SignOutButton } from "@/components/auth/SignOutButton"
import { Container } from "@/components/layout/Container"
import { StudentLessonList } from "@/components/lessons/StudentLessonList"
import { withRls } from "@/db"
import { getAuthState, requireUser } from "@/lib/auth/dal"
import { withCovers } from "@/lib/lessons/media"
import { listStudentLessons } from "@/lib/lessons/service"
import {
  canAccessLevel,
  LEVEL_LABELS,
  LEVELS,
  MEMBERSHIP_LABELS,
  ROLE_LABELS,
} from "@/lib/auth/roles"

export const metadata: Metadata = {
  title: "My Account | Bill Blair's Electric Guitar Academy",
}

export default function AccountPage() {
  return (
    <Suspense fallback={<GateLoading />}>
      <AccountDetails />
    </Suspense>
  )
}

async function AccountDetails() {
  const user = await requireUser("/account")
  const state = await getAuthState()
  const lessons =
    state.status === "signed-in" && LEVELS.some((level) => canAccessLevel(user, level))
      ? await withRls(state.claims, async (tx) => withCovers(tx, await listStudentLessons(tx, user.id)))
      : []
  const details: [string, string][] = [
    ["Email", user.email],
    ["Role", ROLE_LABELS[user.role]],
    ["Level", user.level ? LEVEL_LABELS[user.level] : "Not placed yet"],
    ["Membership", MEMBERSHIP_LABELS[user.membershipStatus]],
  ]

  return (
    <main className="flex-1 py-10 sm:py-16">
      <Container>
        <h1 className="font-secondary-display text-4xl sm:text-5xl lg:text-6xl">
          {user.displayName ? `Welcome, ${user.displayName}` : "My Account"}
        </h1>

        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="rounded-lg border border-stone-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-semibold">Your details</h2>
            <dl className="mt-4 divide-y divide-stone-100">
              {details.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4 py-3">
                  <dt className="text-stone-600">{label}</dt>
                  <dd className="text-right font-medium break-all text-stone-900">{value}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="rounded-lg border border-stone-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-semibold">Your lessons</h2>
            <ul className="mt-4 flex flex-col gap-3">
              {LEVELS.map((level) => {
                const open = canAccessLevel(user, level)
                return (
                  <li key={level}>
                    {open ? (
                      <Link
                        href={`/${level}`}
                        className="flex h-12 items-center justify-between rounded-lg border border-blue-200 bg-blue-50 px-4 text-stone-900 transition-colors hover:bg-blue-100"
                      >
                        <span>{LEVEL_LABELS[level]}</span>
                        <span className="text-sm text-blue-800">Open</span>
                      </Link>
                    ) : (
                      <div className="flex h-12 items-center justify-between rounded-lg border border-stone-200 bg-stone-50 px-4 text-stone-500">
                        <span>{LEVEL_LABELS[level]}</span>
                        <span className="text-sm">Locked</span>
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
            {user.role === "trial" && (
              <p className="mt-4 text-stone-700">
                Take the free placement test in the{" "}
                <Link href="/tour" className="font-medium text-blue-700 underline">tour</Link> to find your level.
              </p>
            )}
          </section>
        </div>

        {LEVELS.some((level) => canAccessLevel(user, level)) && (
          <section aria-labelledby="my-lessons" className="mt-10">
            <h2 id="my-lessons" className="font-secondary-display text-3xl sm:text-4xl">My Lessons</h2>
            <p className="mt-2 text-stone-700">Open any lesson, in any order.</p>
            <div className="mt-6 flex flex-col gap-8">
              {LEVELS.filter((level) => canAccessLevel(user, level)).map((level) => (
                <div key={level}>
                  <h3 className="mb-3 text-xl font-semibold">{LEVEL_LABELS[level]}</h3>
                  <StudentLessonList lessons={lessons.filter((l) => l.level === level)} />
                </div>
              ))}
            </div>
          </section>
        )}

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          {user.role === "admin" && (
            <Link
              href="/admin"
              className="flex h-12 items-center justify-center rounded-lg bg-stone-800 px-6 text-lg text-white transition-colors hover:bg-stone-900"
            >
              Admin Dashboard
            </Link>
          )}
          <SignOutButton className="flex h-12 w-full cursor-pointer items-center justify-center rounded-lg border border-stone-300 bg-white px-6 text-lg text-stone-800 transition-colors hover:bg-stone-50 sm:w-auto" />
        </div>
      </Container>
    </main>
  )
}
