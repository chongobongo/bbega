// Intermediate area - anyone signed in; each lesson decides whether it opens
// src\app\(protected)\intermediate\layout.tsx

import { Suspense, type ReactNode } from "react"
import { AccessGate, GateLoading } from "@/components/auth/AccessGate"

export default function IntermediateLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<GateLoading />}>
      <AccessGate returnTo="/intermediate">
        {children}
      </AccessGate>
    </Suspense>
  )
}
