// Admin area - admins only
// src\app\(protected)\admin\layout.tsx

import { Suspense, type ReactNode } from "react"
import { AccessGate, GateLoading } from "@/components/auth/AccessGate"

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<GateLoading />}>
      <AccessGate returnTo="/admin" roles={["admin"]}>
        {children}
      </AccessGate>
    </Suspense>
  )
}
