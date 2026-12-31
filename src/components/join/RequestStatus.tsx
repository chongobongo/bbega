// Request Status - what happened to the student form someone sent
// src\components\join\RequestStatus.tsx
//
// Shown on My Dashboard and the Become a Student page while a request waits, and once if Bill
// declined it (with his note).

import Link from "next/link"
import type { StudentApplication } from "@/db/schema"
import { describePlan } from "@/lib/applications"
import { formatDateTime } from "@/lib/data/format"

export function RequestStatus({ request, email, className = "" }: { request: StudentApplication; email: string; className?: string }) {
  if (request.status === "pending") {
    return (
      <section aria-labelledby="request-status" role="status" className={`rounded-lg border border-green-200 bg-green-50 p-6 ${className}`}>
        <h2 id="request-status" className="text-xl font-semibold text-green-950">
          Your request is with Bill
        </h2>
        <p className="mt-2 text-green-950">
          {describePlan(request)}, sent {formatDateTime(request.createdAt)}.
        </p>
        <p className="mt-2 text-green-900">
          Bill will contact you at <span className="font-medium">{email}</span> to arrange payment
          {request.kind === "in_person" ? " and your lesson time" : ""}. Your lessons open as soon as he approves it.
        </p>
      </section>
    )
  }
  if (request.status === "declined") {
    return (
      <section aria-labelledby="request-status" className={`rounded-lg border border-amber-200 bg-amber-50 p-6 ${className}`}>
        <h2 id="request-status" className="text-xl font-semibold text-amber-950">
          About your request
        </h2>
        <p className="mt-2 text-amber-950">
          Bill couldn&apos;t approve your {request.kind === "online" ? "online" : "in-person"} request
          {request.decisionNote ? ":" : "."}
        </p>
        {request.decisionNote && <p className="mt-2 whitespace-pre-line text-amber-950 italic">{request.decisionNote}</p>}
        <p className="mt-3">
          <Link href="/account/join" className="font-medium text-amber-900 underline hover:text-amber-950">
            Send a new request
          </Link>
        </p>
      </section>
    )
  }
  return null
}
