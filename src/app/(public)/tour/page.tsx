// Public Tour Front Page
// src\app\(public)\tour\page.tsx

import Link from "next/link"
import { Container } from "@/components/layout/Container"

const tourStops = [
  { href: "/tour/lesson-example", label: "Lesson Example" },
  { href: "/tour/tech-info", label: "Tech Information" },
  { href: "/tour/streaming", label: "Live Stream Shows" },
  { href: "/tour/dm", label: "Direct Messaging" },
  { href: "/tour/download", label: "Downloadable Music" },
  { href: "/tour/video-session", label: "One on One Video Lessons" },
  { href: "/tour/forum", label: "Forum Lessons" },
  { href: "/tour/interactive", label: "Student Interaction" },
  { href: "/tour/events", label: "Events and Industry" },
]

export default function TourPage() {
  return (
    <main className="flex-1 py-10 sm:py-16">
      <Container>
        <h1 id="header" className="text-center font-secondary-display text-4xl text-balance sm:text-5xl lg:text-6xl">
          Public Tour Page
        </h1>

        {/* 1 column on phones, 2 from sm (640px), 3 from lg (1024px) */}
        <ul className="mt-8 grid grid-cols-1 gap-4 sm:mt-12 sm:grid-cols-2 lg:grid-cols-3">
          {tourStops.map((stop) => (
            <li key={stop.label}>
              <Link
                href={stop.href}
                className="flex h-full min-h-20 items-center justify-center rounded-lg border border-stone-200 bg-white p-4 text-center text-lg shadow-sm transition-colors hover:border-blue-300 hover:bg-blue-50"
              >
                {stop.label}
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </main>
  )
}
