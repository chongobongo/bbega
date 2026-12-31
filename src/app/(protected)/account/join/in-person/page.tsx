// In-Person Student Form - what a Free Member sends to become a student
// src\app\(protected)\account\join\in-person\page.tsx

import type { Metadata } from "next"
import { Suspense } from "react"
import { GateLoading } from "@/components/auth/AccessGate"
import { JoinFormPage } from "@/components/join/JoinFormPage"
import { Container } from "@/components/layout/Container"

export const metadata: Metadata = {
  title: "In-Person Student Form | Bill Blair's Electric Guitar Academy",
}

export default function Page() {
  return (
    <main className="flex-1 py-10 sm:py-16">
      <Container>
        <Suspense fallback={<GateLoading />}>
          <JoinFormPage kind="in_person" />
        </Suspense>
      </Container>
    </main>
  )
}
