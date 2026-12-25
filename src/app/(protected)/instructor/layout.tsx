// Instructor area - instructors and admins only
// src\app\(protected)\instructor\layout.tsx

import { Suspense, type ReactNode } from "react"
import { AccessGate, GateLoading } from "@/components/auth/AccessGate"

export default function InstructorLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<GateLoading />}>
      <AccessGate returnTo="/instructor" roles={["instructor", "admin"]}>
        {children}
      </AccessGate>
    </Suspense>
  )
}
