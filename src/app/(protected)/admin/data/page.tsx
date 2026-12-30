// Admin - Data tab: Overview
// src\app\(protected)\admin\data\page.tsx
//
// Counts only, no money: costs go on the Financials page.

import type { Metadata } from "next"
import Link from "next/link"
import { Suspense, type ReactNode } from "react"
import { GateLoading } from "@/components/auth/AccessGate"
import { StatCard } from "@/components/data/StatCard"
import { withRls } from "@/db"
import { getSessionClaims } from "@/lib/auth/dal"
import { LEVEL_LABELS, LEVELS, ROLE_LABELS, ROLES } from "@/lib/auth/roles"
import { formatCount, formatDateTime, formatHours } from "@/lib/data/format"
import { getMediaLibrary } from "@/lib/data/media"
import { getOverview } from "@/lib/data/overview"
import { formatDuration } from "@/lib/video/types"

export const metadata: Metadata = {
  title: "Data | Bill Blair's Electric Guitar Academy",
}

export default function DataOverviewPage() {
  return (
    <Suspense fallback={<GateLoading />}>
      <OverviewNumbers />
    </Suspense>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="mb-10">
      <h2 className="font-secondary-display text-3xl">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  )
}

const grid = "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4"

async function OverviewNumbers() {
  const claims = await getSessionClaims()
  if (!claims) return null
  const [overview, media] = await withRls(claims, async (tx) => [await getOverview(tx), await getMediaLibrary(tx)] as const)
  const { content, members, learning } = overview
  const problems = media.health.filter((h) => h.severity === "problem").length
  const warnings = media.health.length - problems

  return (
    <>
      <Section title="Health">
        <div className={grid}>
          <StatCard
            label="Problems"
            value={problems}
            hint={problems ? "Students may see errors" : "Nothing broken"}
            tone={problems ? "problem" : "good"}
            href="/admin/data/health"
          />
          <StatCard label="Things to check" value={warnings} tone={warnings ? "warning" : "good"} href="/admin/data/health" />
          {media.configured && !media.muxError && (
            <>
              <StatCard label="Videos in Mux" value={formatCount(media.totals.videos)} href="/admin/data/media" />
              <StatCard
                label="Unused videos in Mux"
                value={formatCount(media.totals.unused)}
                tone={media.totals.unused ? "warning" : "plain"}
                href="/admin/data/media?show=unused"
              />
            </>
          )}
        </div>
        {media.muxError && <p className="mt-3 text-amber-800">{media.muxError}</p>}
      </Section>

      <Section title="Content">
        <div className={grid}>
          <StatCard label="Lesson videos" value={formatCount(content.videos)} hint="Each video counted once" href="/admin/data/database/videos?status=ready" />
          <StatCard label="Total length" value={formatHours(content.seconds)} />
          <StatCard
            label="Average lesson"
            value={content.averageLessonSeconds === null ? "—" : formatDuration(content.averageLessonSeconds)}
            hint="Main video of published lessons"
          />
          <StatCard
            label="Recorded / uploaded"
            value={`${content.recorded} / ${content.uploaded}`}
            hint={content.unknownSource ? `${content.unknownSource} from before this was recorded` : undefined}
          />
          <StatCard label="Lessons added this month" value={content.addedThisMonth} href="/admin/data/database/lessons" />
          <StatCard
            label="Last lesson published"
            value={<span className="text-xl">{content.lastPublishedAt ? formatDateTime(content.lastPublishedAt) : "Not yet"}</span>}
            href="/admin/data/database/history?action=published"
          />
        </div>

        <div className="mt-4 overflow-x-auto rounded-lg border border-stone-200 bg-white shadow-sm">
          <table className="w-full text-left">
            <caption className="sr-only">Lessons by level and status</caption>
            <thead className="bg-stone-50 text-sm text-stone-600">
              <tr>
                <th scope="col" className="px-4 py-2 font-medium">Level</th>
                <th scope="col" className="px-4 py-2 font-medium">Published</th>
                <th scope="col" className="px-4 py-2 font-medium">Draft</th>
                <th scope="col" className="px-4 py-2 font-medium">Unpublished</th>
                <th scope="col" className="px-4 py-2 font-medium">Repository</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {content.lessonsByLevel
                .filter((row) => row.level !== "none" || row.draft + row.published + row.unpublished + row.repository > 0)
                .map((row) => (
                  <tr key={row.level}>
                    <th scope="row" className="px-4 py-2 font-medium">
                      <Link href={`/admin/data/database/lessons?level=${row.level}`} className="text-blue-700 underline hover:text-blue-800">
                        {row.level === "none" ? "Not numbered yet" : LEVEL_LABELS[row.level]}
                      </Link>
                    </th>
                    <td className="px-4 py-2">{row.published}</td>
                    <td className="px-4 py-2">{row.draft}</td>
                    <td className="px-4 py-2">{row.unpublished}</td>
                    <td className="px-4 py-2">{row.repository}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="Members">
        <div className={grid}>
          <StatCard label="All accounts" value={formatCount(members.total)} href="/admin/data/database/members" />
          <StatCard label="Active memberships" value={formatCount(members.activeMemberships)} href="/admin/data/database/members?membership=active" />
          <StatCard label="Free Members" value={formatCount(members.byRole.free_member)} href="/admin/data/database/members?role=free_member" />
          <StatCard
            label="Students"
            value={formatCount(members.byRole.student)}
            hint={`${members.byStudentType.online} online · ${members.byStudentType.in_person} in-person`}
            href="/admin/data/database/members?role=student"
          />
          <StatCard label="New this week" value={members.newThisWeek} hint={`${members.newThisMonth} this month`} />
          <StatCard label="Signed in this week" value={members.signedInThisWeek} />
          <StatCard
            label="Inactive 30+ days"
            value={members.inactive30}
            hint="Students and Free Members to reach out to"
            tone={members.inactive30 ? "warning" : "plain"}
          />
          <StatCard
            label="Email not confirmed"
            value={members.unconfirmed}
            hint="Signed up but never confirmed"
            tone={members.unconfirmed ? "warning" : "plain"}
          />
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <BreakdownList
            title="By account type"
            rows={ROLES.map((role) => ({ label: ROLE_LABELS[role], value: members.byRole[role], href: `/admin/data/database/members?role=${role}` }))}
          />
          <BreakdownList
            title="By recommended level"
            rows={[
              ...LEVELS.map((level) => ({ label: LEVEL_LABELS[level], value: members.byLevel[level], href: `/admin/data/database/members?level=${level}` })),
              { label: "No level yet", value: members.byLevel.none, href: "/admin/data/database/members?level=none" },
            ]}
          />
        </div>
      </Section>

      <Section title="Learning">
        <div className={grid}>
          <StatCard label="Lessons completed this week" value={learning.completedThisWeek} href="/admin/data/database/progress" />
          <StatCard label="Completed this month" value={learning.completedThisMonth} />
          {learning.byLevel.map((level) => (
            <StatCard
              key={level.level}
              label={`Finished all ${LEVEL_LABELS[level.level]} lessons`}
              value={`${level.finishedLevel} of ${level.students}`}
              hint={level.publishedLessons ? "At their recommended level" : "No published lessons yet"}
            />
          ))}
        </div>
        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          {learning.byLevel.map((level) => (
            <div key={level.level} className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
              <h3 className="text-lg font-semibold">{LEVEL_LABELS[level.level]}</h3>
              {level.most.length === 0 ? (
                <p className="mt-2 text-stone-600">No published lessons yet.</p>
              ) : (
                <>
                  <LessonCounts title="Most completed" rows={level.most} />
                  {level.least.length > 0 && <LessonCounts title="Least completed" rows={level.least} />}
                </>
              )}
            </div>
          ))}
        </div>
      </Section>

      <Section title="Coming later">
        <ul className="list-disc space-y-1 pl-6 text-stone-700">
          <li>Quiz points, once quizzes are built</li>
          <li>Messages waiting for an instructor reply</li>
          <li>Live streams this month and how many attended</li>
          <li>Views and watch time per lesson, and where students stop watching (Mux Data)</li>
          <li>Free Members who became students over time</li>
        </ul>
      </Section>
    </>
  )
}

function BreakdownList({ title, rows }: { title: string; rows: { label: string; value: number; href: string }[] }) {
  return (
    <div className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
      <h3 className="text-lg font-semibold">{title}</h3>
      <ul className="mt-2 divide-y divide-stone-100">
        {rows.map((row) => (
          <li key={row.label}>
            <Link href={row.href} className="flex justify-between py-2 hover:text-blue-700">
              <span>{row.label}</span>
              <span className="font-semibold">{row.value}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

function LessonCounts({ title, rows }: { title: string; rows: { id: string; label: string; count: number }[] }) {
  return (
    <div className="mt-3">
      <h4 className="text-sm font-medium text-stone-600">{title}</h4>
      <ol className="mt-1 space-y-1">
        {rows.map((row) => (
          <li key={row.id} className="flex justify-between gap-3">
            <Link href={`/admin/data/database/lessons/${row.id}`} className="truncate text-blue-700 underline hover:text-blue-800">
              {row.label}
            </Link>
            <span className="shrink-0 text-stone-700">{row.count}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}
