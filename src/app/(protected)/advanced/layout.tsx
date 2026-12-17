// Advanced area - only users who can open Advanced lessons get past the gate
// src\app\(protected)\advanced\layout.tsx

import { Suspense, type ReactNode } from "react"
import { AccessGate, GateLoading } from "@/components/auth/AccessGate"

export default function AdvancedLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<GateLoading />}>
      <AccessGate returnTo="/advanced" level="advanced">
        {children}
      </AccessGate>
    </Suspense>
  )
}
