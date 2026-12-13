// Lesson Example
// src\app\(public)\tour\lesson-example\page.tsx

import { Container } from "@/components/layout/Container"
import { VideoPlayer } from "@/components/media/VideoPlayer"

export default function LessonExamplePage() {
  return (
    <main className="flex-1 py-10 sm:py-16">
      <Container>
        <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl">Lesson Example Page</h1>

        <VideoPlayer
          src="/videos/lesson-1-test-loud.mp4"
          title="Lesson example video"
          orientation="portrait"
          className="mt-8"
        />
      </Container>
    </main>
  )
}
