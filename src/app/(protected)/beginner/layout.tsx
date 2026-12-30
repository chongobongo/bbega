// Beginner area - anyone signed in; each lesson decides whether it opens
// src\app\(protected)\beginner\layout.tsx

import { Suspense, type ReactNode } from "react"
import { AccessGate, GateLoading } from "@/components/auth/AccessGate"

export default function BeginnerLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<GateLoading />}>
      <AccessGate returnTo="/beginner">
        {children}
      </AccessGate>
    </Suspense>
  )
}
