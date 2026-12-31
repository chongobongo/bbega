// Admin - Requests tab: student forms waiting for Bill
// src\app\(protected)\admin\requests\page.tsx
//
// Waiting requests, oldest first, with everything the person wrote and Approve / Decline.
// Below them, the last 50 decisions.

import type { Metadata } from "next"
import { Suspense } from "react"
import { ReviewRequestForm } from "@/components/admin/ReviewRequestForm"
import { GateLoading } from "@/components/auth/AccessGate"
import { Container } from "@/components/layout/Container"
import { withRls } from "@/db"
import { describePlan, listRequests, type RequestWithPerson } from "@/lib/applications"
import { getSessionClaims } from "@/lib/auth/dal"
import { LEVEL_LABELS, STUDENT_TYPE_LABELS } from "@/lib/auth/roles"
import { formatDateTime } from "@/lib/data/format"

export const metadata: Metadata = {
  title: "Requests | Admin | Bill Blair's Electric Guitar Academy",
}

export default function RequestsPage() {
  return (
    <main className="flex-1 py-10 sm:py-16">
      <Container>
        <h1 className="font-secondary-display text-4xl sm:text-5xl lg:text-6xl">Requests</h1>
        <p className="mt-3 max-w-2xl text-lg text-stone-700">
          Student forms waiting for you. Arrange payment with the person, then approve: their lessons open right away.
        </p>
        <Suspense fallback={<GateLoading />}>
          <Requests />
        </Suspense>
      </Container>
    </main>
  )
}

async function Requests() {
  const claims = await getSessionClaims()
  if (!claims) return null
  let pending, decided
  try {
    ;[pending, decided] = await withRls(claims, async (tx) => [await listRequests(tx, "pending"), await listRequests(tx, "decided")])
  } catch (error) {
    console.error("[requests] Couldn't load requests.", error)
    return <p className="mt-8 text-red-700">Couldn&apos;t load requests.</p>
  }

  return (
    <>
      <section aria-labelledby="waiting" className="mt-10">
        <h2 id="waiting" className="font-secondary-display text-3xl">
          Waiting ({pending.length})
        </h2>
        {pending.length === 0 ? (
          <p className="mt-3 text-stone-600">Nothing waiting. New student forms will show up here.</p>
        ) : (
          <ul className="mt-4 flex flex-col gap-4">
            {pending.map((r) => (
              <li key={r.id}>
                <RequestCard request={r} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="decided" className="mt-12">
        <h2 id="decided" className="font-secondary-display text-3xl">
          Decided
        </h2>
        {decided.length === 0 ? (
          <p className="mt-3 text-stone-600">No decisions yet.</p>
        ) : (
          <div className="mt-4 overflow-x-auto rounded-lg border border-stone-200 bg-white shadow-sm">
            <table className="w-full text-left">
              <caption className="sr-only">Decided requests</caption>
              <thead className="bg-stone-50 text-sm text-stone-600">
                <tr>
                  <th scope="col" className="px-4 py-2 font-medium">Person</th>
                  <th scope="col" className="px-4 py-2 font-medium">Plan</th>
                  <th scope="col" className="px-4 py-2 font-medium">Decision</th>
                  <th scope="col" className="px-4 py-2 font-medium">Note</th>
                  <th scope="col" className="px-4 py-2 font-medium whitespace-nowrap">Decided</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {decided.map((r) => (
                  <tr key={r.id} className="align-top">
                    <td className="px-4 py-3">
                      <span className="block font-medium">{r.name || r.email}</span>
                      {r.name && <span className="block text-sm break-all text-stone-600">{r.email}</span>}
                    </td>
                    <td className="px-4 py-3 text-sm">{describePlan(r)}</td>
                    <td className={`px-4 py-3 font-medium ${r.status === "approved" ? "text-green-800" : "text-red-800"}`}>
                      {r.status === "approved" ? "Approved" : "Declined"}
                    </td>
                    <td className="px-4 py-3 text-sm whitespace-pre-line">{r.decisionNote ?? ""}</td>
                    <td className="px-4 py-3 text-sm whitespace-nowrap">{r.reviewedAt ? formatDateTime(r.reviewedAt) : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  )
}

function RequestCard({ request: r }: { request: RequestWithPerson }) {
  const rows: [string, string | null][] = [
    ["Plan", describePlan(r)],
    ["Level they picked", r.level ? LEVEL_LABELS[r.level] : "Not sure yet"],
    r.kind === "online"
      ? ["Time zone", r.timeZone]
      : ["Days and times", [r.preferredDays?.join(", "), r.preferredTimes].filter(Boolean).join(" · ") || null],
    ["Playing so far", r.experience],
    ["Would like to learn", r.goals],
  ]
  if (r.isMinor) {
    rows.push(["Age", "17 or under"])
    rows.push(["Parent or guardian", [r.guardianName, r.guardianEmail, r.guardianPhone].filter(Boolean).join(" · ")])
  }

  return (
    <article className="flex flex-col gap-4 rounded-lg border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
      <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <div>
          <h3 className="text-xl font-semibold break-all">{r.name || r.email}</h3>
          {r.name && <p className="text-sm break-all text-stone-600">{r.email}</p>}
        </div>
        <p className="text-sm text-stone-600">
          {STUDENT_TYPE_LABELS[r.kind]} form · sent {formatDateTime(r.createdAt)}
        </p>
      </header>
      <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[12rem_1fr]">
        {rows.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="font-medium text-stone-700">{label}</dt>
            <dd className="whitespace-pre-line text-stone-900">{value || <span className="text-stone-500">-</span>}</dd>
          </div>
        ))}
      </dl>
      <ReviewRequestForm id={r.id} level={r.level} kindLabel={STUDENT_TYPE_LABELS[r.kind]} />
    </article>
  )
}
