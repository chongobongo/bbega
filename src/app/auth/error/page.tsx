// Auth Error - shown when an email link is invalid or expired
// src\app\auth\error\page.tsx

import type { Metadata } from "next"
import Link from "next/link"

export const metadata: Metadata = {
  title: "Link Problem | Bill Blair's Electric Guitar Academy",
}

export default function AuthErrorPage() {
  return (
    <main className="flex flex-1 flex-col">
      <div className="flex min-h-[70dvh] flex-col items-center justify-center gap-4 px-4 py-12 text-center">
        <h1 className="max-w-4xl font-secondary-display text-4xl text-balance sm:text-5xl">That link didn&apos;t work</h1>
        <p className="max-w-md text-lg text-pretty text-stone-700">
          The confirmation link may have expired or already been used. Try signing in. If your account isn&apos;t
          confirmed yet, sign up again to get a new link.
        </p>
        <div className="mt-2 flex w-full max-w-xs flex-col gap-3 sm:max-w-md sm:flex-row sm:justify-center">
          <Link
            href="/sign-in"
            className="flex h-12 w-full sm:w-auto sm:flex-1 items-center justify-center rounded-lg bg-blue-600 px-6 text-lg text-white transition-colors hover:bg-blue-700"
          >
            Sign In
          </Link>
          <Link
            href="/sign-up"
            className="flex h-12 w-full sm:w-auto sm:flex-1 items-center justify-center rounded-lg border border-stone-300 bg-white px-6 text-lg text-stone-800 transition-colors hover:bg-stone-50"
          >
            Sign Up
          </Link>
        </div>
      </div>
    </main>
  )
}
