// Become a Student - the invitation Free Members see where a lesson is locked
// src\components\lessons\BecomeStudent.tsx
//
// One place to change when the Online and In-Person student forms are built (step 3): the
// buttons will go to those forms. Until then they point to the tour and ask people to contact Bill.

import Link from "next/link"

type BecomeStudentProps = { compact?: boolean; className?: string }

export function BecomeStudent({ compact = false, className = "" }: BecomeStudentProps) {
  if (compact) {
    return (
      <p className={`rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-blue-950 ${className}`}>
        <strong>Lesson 1 of each level is free.</strong> Become a student to open every lesson.{" "}
        <Link href="/tour" className="font-medium text-blue-800 underline hover:text-blue-900">
          See how it works
        </Link>
      </p>
    )
  }
  return (
    <section aria-labelledby="become-student" className={`rounded-lg border border-blue-200 bg-blue-50 p-6 ${className}`}>
      <h2 id="become-student" className="text-xl font-semibold text-blue-950">
        Become a student
      </h2>
      <p className="mt-2 text-blue-950">
        Students open all 300 lessons across every level, join live streams and message Bill. Learn online, or in person
        with Bill in Santa Cruz, with every lesson filmed for you.
      </p>
      <p className="mt-2 text-sm text-blue-900">Sign-up forms are on their way. For now, contact Bill and he&apos;ll set you up.</p>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        <Link
          href="/tour"
          className="flex h-12 items-center justify-center rounded-lg bg-blue-600 px-6 text-lg text-white hover:bg-blue-700"
        >
          Take the Tour
        </Link>
      </div>
    </section>
  )
}
