// Moderator area - moderators and admins only
// src\app\(protected)\moderator\layout.tsx

import { Suspense, type ReactNode } from "react"
import { AccessGate, GateLoading } from "@/components/auth/AccessGate"

export default function ModeratorLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<GateLoading />}>
      <AccessGate returnTo="/moderator" roles={["moderator", "admin"]}>
        {children}
      </AccessGate>
    </Suspense>
  )
}
