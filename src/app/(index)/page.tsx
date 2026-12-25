// Home Page - Blair Academy
// src\app\(index)\page.tsx

import Link from "next/link"

export default function HomePage() {
  return (
    // flex-1 makes the stone grow to the bottom of the screen. The block inside keeps the headline where it is.
    <main className="flex flex-1 flex-col">
      <div className="flex min-h-[70dvh] flex-col items-center justify-center gap-4 px-4 py-12 text-center">
        <h1
          id="header"
          className="max-w-4xl font-secondary-display text-4xl text-balance sm:text-5xl lg:text-6xl"
        >
          Bill Blair&apos;s Electric Guitar Academy
        </h1>
        <div className="mt-2 flex w-full max-w-xs flex-col gap-3 sm:max-w-md sm:flex-row sm:justify-center">
          <Link
            href="/tour"
            className="flex h-12 w-full sm:w-auto sm:flex-1 items-center justify-center rounded-lg bg-blue-300 px-6 text-xl text-white transition-colors hover:bg-blue-200"
          >
            Take a tour
          </Link>
          <Link
            href="/sign-in"
            className="flex h-12 w-full sm:w-auto sm:flex-1 items-center justify-center rounded-lg bg-blue-300 px-6 text-xl text-white transition-colors hover:bg-blue-200"
          >
            Sign In
          </Link>
        </div>
      </div>
    </main>
  )
}
