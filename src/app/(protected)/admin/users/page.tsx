// Admin - Users tab
// src\app\(protected)\admin\users\page.tsx
//
// Lists every account and lets an admin set its role, level and membership status.

import type { Metadata } from "next"
import { Suspense } from "react"
import { GateLoading } from "@/components/auth/AccessGate"
import { UserAccessForm } from "@/components/auth/UserAccessForm"
import { Container } from "@/components/layout/Container"
import { desc, ne } from "drizzle-orm"
import { withRls } from "@/db"
import { profiles } from "@/db/schema"
import { getSessionClaims } from "@/lib/auth/dal"

export const metadata: Metadata = {
  title: "Manage Users | Bill Blair's Electric Guitar Academy",
}

export default function AdminPage() {
  return (
    <main className="flex-1 py-10 sm:py-16">
      <Container>
        <h1 className="font-secondary-display text-4xl sm:text-5xl lg:text-6xl">Manage Users</h1>
        <p className="mt-3 max-w-2xl text-lg text-stone-700">
          Set each person&apos;s account type, recommended level and membership. Students with an active membership open
          every lesson; Free Members open Lesson 1 of each level.
        </p>
        <Suspense fallback={<GateLoading />}>
          <UserList />
        </Suspense>
      </Container>
    </main>
  )
}

// Developer accounts are hidden here; they're only changed in the database (migration 0011).
async function UserList() {
  // The admin gate already checked the role; the query also runs as this admin,
  // so the database's own rules decide what comes back.
  const claims = await getSessionClaims()
  if (!claims) return null

  let users
  try {
    users = await withRls(claims, (tx) => tx.select().from(profiles).where(ne(profiles.role, "developer")).orderBy(desc(profiles.createdAt)))
  } catch {
    return <p className="mt-8 text-red-700">Couldn&apos;t load users.</p>
  }
  if (users.length === 0) return <p className="mt-8 text-stone-600">No users yet.</p>

  return (
    <ul className="mt-8 flex flex-col gap-4">
      {users.map((u) => (
        <li key={u.id} className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <p className="font-semibold break-all text-stone-900">{u.displayName || u.email}</p>
            {u.displayName && <p className="text-sm break-all text-stone-600">{u.email}</p>}
          </div>
          <UserAccessForm
            userId={u.id}
            role={u.role}
            studentType={u.studentType}
            level={u.level}
            membershipStatus={u.membershipStatus}
          />
        </li>
      ))}
    </ul>
  )
}
