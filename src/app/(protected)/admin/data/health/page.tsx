// Admin - Data tab: Health checks, where the database and Mux are compared
// src\app\(protected)\admin\data\health\page.tsx

import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { GateLoading } from "@/components/auth/AccessGate"
import { withRls } from "@/db"
import { getSessionClaims } from "@/lib/auth/dal"
import { getMediaLibrary } from "@/lib/data/media"

export const metadata: Metadata = {
  title: "Health Checks | Data | Bill Blair's Electric Guitar Academy",
}

export default function HealthPage() {
  return (
    <>
      <p className="max-w-3xl text-stone-700">
        The site compares the lessons in the database with the videos in Mux. <strong>Problems</strong> can show students an
        error; <strong>things to check</strong> are tidy-ups. Each one links to where it&apos;s fixed.
      </p>
      <Suspense fallback={<GateLoading />}>
        <Checks />
      </Suspense>
    </>
  )
}

async function Checks() {
  const claims = await getSessionClaims()
  if (!claims) return null
  const library = await withRls(claims, (tx) => getMediaLibrary(tx))

  return (
    <>
      {library.muxError && <p className="mt-4 text-amber-800">{library.muxError}</p>}
      {!library.configured && <p className="mt-4 text-stone-700">Mux isn&apos;t set up, so only the database checks ran.</p>}
      {library.health.length === 0 ? (
        <p className="mt-6 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-green-900">
          All clear. Every lesson&apos;s videos are where they should be.
        </p>
      ) : (
        <ul className="mt-6 flex flex-col gap-3">
          {library.health.map((item, index) => (
            <li
              key={index}
              className={`flex flex-col gap-2 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between ${
                item.severity === "problem" ? "border-red-200 bg-red-50" : "border-amber-200 bg-amber-50"
              }`}
            >
              <div>
                <p className="font-semibold">
                  <span className="sr-only">{item.severity === "problem" ? "Problem: " : "To check: "}</span>
                  {item.title}
                </p>
                {item.detail && <p className="text-stone-700">{item.detail}</p>}
              </div>
              <Link
                href={item.href}
                className="flex h-11 shrink-0 items-center justify-center rounded-lg border border-stone-300 bg-white px-4 text-stone-800 hover:bg-stone-50"
              >
                {item.hrefLabel}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
