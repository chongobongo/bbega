// Advanced Lessons - placeholder until the lesson list is built
// src\app\(protected)\advanced\page.tsx

import type { Metadata } from "next"
import { Container } from "@/components/layout/Container"

export const metadata: Metadata = {
  title: "Advanced Lessons | Bill Blair's Electric Guitar Academy",
}

export default function AdvancedPage() {
  return (
    <main className="flex-1 py-10 sm:py-16">
      <Container>
        <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl">Advanced Lessons</h1>
        <p className="mt-4 max-w-2xl text-lg text-stone-700">
          The advanced lesson list will appear here: 20&ndash;30 video lessons, each followed by a quiz, and the level
          exam at the end.
        </p>
      </Container>
    </main>
  )
}
