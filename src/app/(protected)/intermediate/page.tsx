// Intermediate Lessons - every published intermediate lesson
// src\app\(protected)\intermediate\page.tsx

import type { Metadata } from "next"
import { Suspense } from "react"
import { GateLoading } from "@/components/auth/AccessGate"
import { Container } from "@/components/layout/Container"
import { StudentLessonList } from "@/components/lessons/StudentLessonList"
import { withRls } from "@/db"
import { getAuthState } from "@/lib/auth/dal"
import { withCovers } from "@/lib/lessons/media"
import { listStudentLessons } from "@/lib/lessons/service"

export const metadata: Metadata = {
  title: "Intermediate Lessons | Bill Blair's Electric Guitar Academy",
}

export default function IntermediatePage() {
  return (
    <main className="flex-1 py-10 sm:py-16">
      <Container>
        <h1 className="font-secondary-display text-4xl sm:text-5xl lg:text-6xl">Intermediate Lessons</h1>
        <p className="mt-3 max-w-2xl text-lg text-stone-700">Pick any lesson, in any order. The level exam comes at the end.</p>
        <div className="mt-8">
          <Suspense fallback={<GateLoading />}>
            <Lessons />
          </Suspense>
        </div>
      </Container>
    </main>
  )
}

async function Lessons() {
  const state = await getAuthState()
  if (state.status !== "signed-in") return null
  const lessons = await withRls(state.claims, async (tx) => withCovers(tx, await listStudentLessons(tx, state.user.id, "intermediate")))
  return <StudentLessonList lessons={lessons} />
}
