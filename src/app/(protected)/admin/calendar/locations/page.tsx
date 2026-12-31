// Admin - Calendar: the places in-person lessons happen
// src\app\(protected)\admin\calendar\locations\page.tsx

import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { GateLoading } from "@/components/auth/AccessGate"
import { LocationForm } from "@/components/calendar/LocationForm"
import { Container } from "@/components/layout/Container"
import { withRls } from "@/db"
import { getSessionClaims } from "@/lib/auth/dal"
import { listLocations } from "@/lib/calendar/service"

export const metadata: Metadata = {
  title: "Locations | Calendar | Bill Blair's Electric Guitar Academy",
}

export default function LocationsPage() {
  return (
    <main className="flex-1 py-10 sm:py-16">
      <Container>
        <div className="mx-auto max-w-3xl">
          <Link href="/admin/calendar" className="text-blue-700 underline hover:text-blue-800">
            &larr; Calendar
          </Link>
          <h1 className="mt-4 font-secondary-display text-4xl sm:text-5xl">Locations</h1>
          <p className="mt-2 text-lg text-stone-700">
            Where in-person lessons and events happen. A student sees a location&apos;s address and notes only once
            they&apos;re booked there.
          </p>
          <Suspense fallback={<GateLoading />}>
            <Locations />
          </Suspense>
        </div>
      </Container>
    </main>
  )
}

const card = "rounded-lg border border-stone-200 bg-white p-5 shadow-sm sm:p-6"

async function Locations() {
  const claims = await getSessionClaims()
  if (!claims) return null
  const places = await withRls(claims, (tx) => listLocations(tx, true))
  return (
    <>
      <section aria-labelledby="add" className={`${card} mt-8`}>
        <h2 id="add" className="text-xl font-semibold">
          Add a location
        </h2>
        <div className="mt-4">
          <LocationForm />
        </div>
      </section>
      {places.length > 0 && (
        <ul className="mt-6 flex flex-col gap-4">
          {places.map((p) => (
            <li key={p.id} className={`${card} ${p.active ? "" : "opacity-70"}`}>
              <h2 className="text-xl font-semibold">
                {p.name}
                {!p.active && <span className="ml-2 text-sm font-normal text-stone-600">(not in use)</span>}
              </h2>
              <div className="mt-4">
                <LocationForm location={{ id: p.id, name: p.name, address: p.address, notes: p.notes, active: p.active }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
