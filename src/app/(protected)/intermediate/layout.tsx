// Intermediate area - only users who can open Intermediate lessons get past the gate
// src\app\(protected)\intermediate\layout.tsx

import { Suspense, type ReactNode } from "react"
import { AccessGate, GateLoading } from "@/components/auth/AccessGate"

export default function IntermediateLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<GateLoading />}>
      <AccessGate returnTo="/intermediate" level="intermediate">
        {children}
      </AccessGate>
    </Suspense>
  )
}
