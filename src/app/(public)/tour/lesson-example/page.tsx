// Lesson Example
// src\app\(public)\tour\lesson-example\page.tsx

import { Container } from "@/components/layout/Container"
import { TabViewer } from "@/components/media/TabViewer"
import { VideoPlayer } from "@/components/media/VideoPlayer"
import { TuneUpButton } from "@/components/tools/TuneUpButton"
import { lesson1Tab } from "@/features/tour/lessons/lesson-1-tab"

export default function LessonExamplePage() {
  return (
    <main className="flex-1 py-10 sm:py-16">
      <Container>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="font-secondary-display text-3xl sm:text-4xl lg:text-5xl">Lesson Example Page</h1>
          {/* Opens the guitar tuner in a panel */}
          <TuneUpButton />
        </div>

        {/* Phones and tablets: video, then tab underneath.
            Laptops and up (lg): video on the left, tab beside it. */}
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:items-start">
          <VideoPlayer
            src="/videos/lesson-1-test-loud.mp4"
            title="Lesson example video"
            orientation="portrait"
          />
          <TabViewer tex={lesson1Tab} title="Lesson example tablature" />
        </div>
      </Container>
    </main>
  )
}
