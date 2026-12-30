// Advanced area - anyone signed in; each lesson decides whether it opens
// src\app\(protected)\advanced\layout.tsx

import { Suspense, type ReactNode } from "react"
import { AccessGate, GateLoading } from "@/components/auth/AccessGate"

export default function AdvancedLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<GateLoading />}>
      <AccessGate returnTo="/advanced">
        {children}
      </AccessGate>
    </Suspense>
  )
}
