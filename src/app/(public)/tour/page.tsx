// Public Tour Front Page
// src\app\(public)\tour\page.tsx

import Link from "next/link"

export default function TourPage() {
  return (
    // flex-1 makes the stone grow to the bottom of the screen. The block inside keeps the headline where it is.
    <main className="flex flex-1 flex-col bg-stone-100">
      <div className="flex min-h-[70dvh] flex-col items-center justify-center gap-4 px-4 py-12 text-center">
        <h1
          id="header"
          className="font-cabin text-4xl sm:text-5xl lg:text-6xl"
        >
          Public Tour Page
        </h1>
      </div>
    </main>
  )
}