// Public Tour - Technical Information Page
// src\app\(public)\tour\tech-info\page.tsx

import type { Metadata } from "next"
import { Container } from "@/components/layout/Container"

export const metadata: Metadata = {
  title: "Technical Information | Bill Blair's Electric Guitar Academy",
}

export default function TechInfoPage() {
  return (
    // flex-1 makes the page fill the screen height, so the footer always sits at the bottom
    <main className="flex-1 py-10 sm:py-16">
      <Container>
        <h1 className="font-display text-4xl text-balance sm:text-5xl lg:text-6xl">
          Technical Information
        </h1>

        {/* max-w-3xl keeps lines a comfortable reading length on wide screens */}
        <div className="mt-8 max-w-3xl space-y-6 text-lg leading-relaxed text-stone-700">
          {/* Paragraph text goes here, e.g.
          <p>...</p>
          <p>...</p>
          */}
        </div>
      </Container>
    </main>
  )
}
