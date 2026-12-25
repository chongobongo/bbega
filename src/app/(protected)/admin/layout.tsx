// Admin area - admins only, with a tab for each admin section
// src\app\(protected)\admin\layout.tsx
//
// Tabs are listed in src/components/admin/admin-sections.ts.

import { Suspense, type ReactNode } from "react"
import { AdminTabs } from "@/components/admin/AdminTabs"
import { AccessGate, GateLoading } from "@/components/auth/AccessGate"

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<GateLoading />}>
      <AccessGate returnTo="/admin" roles={["admin"]}>
        <div className="flex flex-1 flex-col">
          <AdminTabs />
          {children}
        </div>
      </AccessGate>
    </Suspense>
  )
}
