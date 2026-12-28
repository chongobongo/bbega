// Account Settings - everyone's own name, password and account details
// src\app\(protected)\account\settings\page.tsx
//
// For every role. Email, role, level and membership are shown but only an admin changes them.

import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { NameForm, PasswordForm } from "@/components/account/SettingsForms"
import { GateLoading } from "@/components/auth/AccessGate"
import { SignOutButton } from "@/components/auth/SignOutButton"
import { Container } from "@/components/layout/Container"
import { requireUser } from "@/lib/auth/dal"
import { LEVEL_LABELS, MEMBERSHIP_LABELS, roleHomeHref, ROLE_LABELS } from "@/lib/auth/roles"

export const metadata: Metadata = {
  title: "Account Settings | Bill Blair's Electric Guitar Academy",
}

export default function SettingsPage() {
  return (
    <main className="flex-1 py-10 sm:py-16">
      <Container>
        <Suspense fallback={<GateLoading />}>
          <Settings />
        </Suspense>
      </Container>
    </main>
  )
}

const card = "rounded-lg border border-stone-200 bg-white p-6 shadow-sm"

async function Settings() {
  const user = await requireUser("/account/settings")
  const details: [string, string][] = [
    ["Email", user.email],
    ["Role", ROLE_LABELS[user.role]],
    ["Level", user.level ? LEVEL_LABELS[user.level] : "Not placed yet"],
    ["Membership", MEMBERSHIP_LABELS[user.membershipStatus]],
  ]

  return (
    <>
      <Link href={roleHomeHref(user)} className="text-blue-700 underline hover:text-blue-800">
        &larr; My Dashboard
      </Link>
      <h1 className="mt-4 font-secondary-display text-4xl sm:text-5xl lg:text-6xl">Account Settings</h1>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section aria-labelledby="name" className={card}>
          <h2 id="name" className="mb-4 text-xl font-semibold">
            Name
          </h2>
          <NameForm name={user.displayName ?? ""} />
        </section>

        <section aria-labelledby="password" className={card}>
          <h2 id="password" className="mb-4 text-xl font-semibold">
            Password
          </h2>
          <PasswordForm />
        </section>

        <section aria-labelledby="details" className={`${card} lg:col-span-2`}>
          <h2 id="details" className="text-xl font-semibold">
            Your account
          </h2>
          <dl className="mt-4 divide-y divide-stone-100">
            {details.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4 py-3">
                <dt className="text-stone-600">{label}</dt>
                <dd className="text-right font-medium break-all text-stone-900">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-sm text-stone-600">
            To change your email, role, level or membership, contact Bill. Membership payments will be managed here later.
          </p>
        </section>
      </div>

      <div className="mt-8">
        <SignOutButton className="flex h-12 w-full cursor-pointer items-center justify-center rounded-lg border border-stone-300 bg-white px-6 text-lg text-stone-800 transition-colors hover:bg-stone-50 sm:w-auto" />
      </div>
    </>
  )
}
