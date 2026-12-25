// Coming Soon - standard placeholder for tour stops that aren't built yet
// src\features\tour\components\ComingSoon.tsx
//
// Usage:
//   <ComingSoon
//     title="Live Stream Shows"
//     description="Watch Bill play and teach live..."
//   />

import Link from "next/link"
import { Container } from "@/components/layout/Container"

type ComingSoonProps = {
  title: string          // name of the feature, shown as the page heading
  description: string    // one or two sentences on what students will get
}

export function ComingSoon({ title, description }: ComingSoonProps) {
  return (
    <main className="flex flex-1 flex-col">
      <Container className="flex flex-1 flex-col items-center justify-center gap-6 py-16 text-center sm:py-24">
        <span className="rounded-full border border-blue-300 bg-blue-50 px-4 py-1 text-sm font-medium tracking-wide text-blue-800 uppercase">
          Coming Soon
        </span>

        <h1 className="max-w-3xl font-secondary-display text-4xl text-balance sm:text-5xl lg:text-6xl">
          {title}
        </h1>

        <p className="max-w-xl text-lg text-pretty text-stone-700 sm:text-xl">
          {description}
        </p>

        <div className="mt-2 flex w-full max-w-xs flex-col gap-3 sm:max-w-md sm:flex-row sm:justify-center">
          <Link
            href="/tour"
            className="flex h-12 w-full sm:w-auto sm:flex-1 items-center justify-center rounded-lg border border-stone-300 bg-white px-6 text-lg text-stone-800 transition-colors hover:bg-stone-50"
          >
            Back to the Tour
          </Link>
          <Link
            href="/tour/lesson-example"
            className="flex h-12 w-full sm:w-auto sm:flex-1 items-center justify-center rounded-lg bg-blue-600 px-6 text-lg text-white transition-colors hover:bg-blue-700"
          >
            See a Lesson
          </Link>
        </div>
      </Container>
    </main>
  )
}
