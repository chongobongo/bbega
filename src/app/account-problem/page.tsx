// Account Problem - signed in, but the account's profile is missing
// src\app\account-problem\page.tsx
//
// Deliberately outside the protected areas and the sign-in pages, so reaching it can never
// start a redirect loop.

import type { Metadata } from "next"
import Link from "next/link"
import { SignOutButton } from "@/components/auth/SignOutButton"

export const metadata: Metadata = {
  title: "Account Problem | Bill Blair's Electric Guitar Academy",
}

export default function AccountProblemPage() {
  return (
    <main className="flex flex-1 flex-col">
      <div className="flex min-h-[70dvh] flex-col items-center justify-center gap-4 px-4 py-12 text-center">
        <h1 className="max-w-4xl font-secondary-display text-4xl text-balance sm:text-5xl">We couldn&apos;t load your account</h1>
        <p className="max-w-md text-lg text-pretty text-stone-700">
          You&apos;re signed in, but your account details are missing. Please contact us so we can fix it, or sign out
          and try again later.
        </p>
        <div className="mt-2 flex w-full max-w-xs flex-col gap-3 sm:max-w-md sm:flex-row sm:justify-center">
          <Link
            href="/account"
            className="flex h-12 w-full items-center justify-center rounded-lg bg-blue-600 px-6 text-lg text-white transition-colors hover:bg-blue-700 sm:w-auto sm:flex-1"
          >
            Try Again
          </Link>
          <div className="w-full sm:w-auto sm:flex-1">
            <SignOutButton className="flex h-12 w-full cursor-pointer items-center justify-center rounded-lg border border-stone-300 bg-white px-6 text-lg text-stone-800 transition-colors hover:bg-stone-50" />
          </div>
        </div>
      </div>
    </main>
  )
}
