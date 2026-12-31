// Public Tour Page - Events and Industry
// src\app\(public)\tour\events\page.tsx
//
// Upcoming public events from the calendar (events Bill marks "Everyone"), for any visitor.

import type { Metadata } from "next"
import Link from "next/link"
import { connection } from "next/server"
import { Suspense } from "react"
import { AgendaList } from "@/components/calendar/CalendarViews"
import { Container } from "@/components/layout/Container"
import { withAnon } from "@/db"
import { listPublicEvents } from "@/lib/calendar/service"
import { STUDIO_TZ_LABEL } from "@/lib/calendar/time"

export const metadata: Metadata = {
  title: "Events and Industry | Bill Blair's Electric Guitar Academy",
}

export default function EventsPage() {
  return (
    <main className="flex-1 py-10 sm:py-16">
      <Container>
        <div className="mx-auto max-w-3xl">
          <Link href="/tour" className="text-blue-700 underline hover:text-blue-800">
            &larr; Back to the Tour
          </Link>
          <h1 className="mt-4 font-secondary-display text-4xl sm:text-5xl lg:text-6xl">Events and Industry</h1>
          <p className="mt-3 text-lg text-stone-700">
            Recitals, workshops and jam nights, and what&apos;s happening with Bill&apos;s friends in the local underground of
            Santa Cruz, California.
          </p>
          <p className="mt-1 text-sm text-stone-600">Times are {STUDIO_TZ_LABEL}.</p>
          <div className="mt-8">
            <Suspense fallback={<p className="text-stone-500">Loading events…</p>}>
              <Events />
            </Suspense>
          </div>
        </div>
      </Container>
    </main>
  )
}

async function Events() {
  await connection()
  let events
  try {
    events = await withAnon((tx) => listPublicEvents(tx))
  } catch (error) {
    console.error("[events] Couldn't load public events.", error)
    return <p className="text-stone-600">Events couldn&apos;t be loaded right now. Please try again later.</p>
  }
  return <AgendaList entries={events} forStaff={false} empty="No public events scheduled yet. Check back soon!" />
}
