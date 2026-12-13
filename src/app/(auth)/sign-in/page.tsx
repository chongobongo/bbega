// Sign In Temp Page
// src\app\(auth)\sign-in\page.tsx

import Link from "next/link"
import { BackButton } from "@/components/ui/BackButton"

export default function SignInTempPage() {
  return (
    <main className="flex flex-1 flex-col">
      <div className="flex min-h-[70dvh] flex-col items-center justify-center gap-4 px-4 py-12 text-center">
        <h1
          id="header"
          className="max-w-4xl font-display text-4xl text-balance sm:text-5xl lg:text-6xl"
        >
          This is a protected site!
        </h1>
        <p className="max-w-md text-lg text-pretty sm:text-xl">
          We are under construction at the moment. Please take a tour to see what&apos;s coming!
        </p>

        {/* Stacked on phones, side by side from sm (640px) */}
        <div className="mt-2 flex w-full max-w-xs flex-col gap-3 sm:max-w-md sm:flex-row sm:justify-center">
          <BackButton className="flex h-12 flex-1 cursor-pointer items-center justify-center rounded-lg border border-stone-300 bg-white px-6 text-lg text-stone-800 transition-colors hover:bg-stone-50" />
          <Link
            href="/tour"
            className="flex h-12 flex-1 items-center justify-center rounded-lg bg-blue-600 px-6 text-lg text-white transition-colors hover:bg-blue-700"
          >
            Take the Tour
          </Link>
        </div>
      </div>
    </main>
  )
}
