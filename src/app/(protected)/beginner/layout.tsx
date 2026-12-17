// Beginner area - only users who can open Beginner lessons get past the gate
// src\app\(protected)\beginner\layout.tsx

import { Suspense, type ReactNode } from "react"
import { AccessGate, GateLoading } from "@/components/auth/AccessGate"

export default function BeginnerLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<GateLoading />}>
      <AccessGate returnTo="/beginner" level="beginner">
        {children}
      </AccessGate>
    </Suspense>
  )
}
