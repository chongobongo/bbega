// Access Gate - shows its contents only to users allowed to see them
// src\components\auth\AccessGate.tsx
//
// Server Component. Always place it inside <Suspense> (it reads the sign-in cookie).
//   <AccessGate returnTo="/admin" roles={["admin"]}> ... </AccessGate>
//   <AccessGate returnTo="/intermediate" level="intermediate"> ... </AccessGate>
//
// This decides what the page shows. Real lesson data must also be protected in the
// database (row-level security with can_access_level), so it can never leak.

import Link from "next/link"
import type { ReactNode } from "react"
import { Container } from "@/components/layout/Container"
import { requireUser } from "@/lib/auth/dal"
import { canAccessLevel, LEVEL_LABELS, type AppRole, type SkillLevel } from "@/lib/auth/roles"

type AccessGateProps = {
  returnTo: string
  roles?: AppRole[]
  level?: SkillLevel
  children: ReactNode
}

export async function AccessGate({ returnTo, roles, level, children }: AccessGateProps) {
  const user = await requireUser(returnTo)

  if (roles && !roles.includes(user.role)) {
    return <AccessDenied reason="This area is for staff only." />
  }

  if (level && !canAccessLevel(user, level)) {
    const reason =
      user.role === "trial"
        ? `${LEVEL_LABELS[level]} lessons are for members. Take the free placement test in the tour to find your level, then join.`
        : user.membershipStatus !== "active"
          ? "Your membership isn't active. Renew it to continue your lessons."
          : `${LEVEL_LABELS[level]} lessons unlock when you pass the exam for the level before it.`
    return <AccessDenied reason={reason} />
  }

  return children
}

function AccessDenied({ reason }: { reason: string }) {
  return (
    <main className="flex flex-1 flex-col">
      <Container className="flex flex-1 flex-col items-center justify-center gap-4 py-16 text-center">
        <h1 className="font-secondary-display text-4xl sm:text-5xl">Not Unlocked Yet</h1>
        <p className="max-w-md text-lg text-pretty text-stone-700">{reason}</p>
        <div className="mt-2 flex w-full max-w-xs flex-col gap-3 sm:max-w-md sm:flex-row sm:justify-center">
          <Link
            href="/account"
            className="flex h-12 w-full sm:w-auto sm:flex-1 items-center justify-center rounded-lg bg-blue-600 px-6 text-lg text-white transition-colors hover:bg-blue-700"
          >
            My Account
          </Link>
          <Link
            href="/tour"
            className="flex h-12 w-full sm:w-auto sm:flex-1 items-center justify-center rounded-lg border border-stone-300 bg-white px-6 text-lg text-stone-800 transition-colors hover:bg-stone-50"
          >
            Take the Tour
          </Link>
        </div>
      </Container>
    </main>
  )
}

// Shown for a moment while the gate checks who is signed in
export function GateLoading() {
  return (
    <main className="flex flex-1 items-center justify-center py-16">
      <p className="text-stone-500">Loading…</p>
    </main>
  )
}
