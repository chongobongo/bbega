// Admin - Financials tab (placeholder)
// src\app\(protected)\admin\financials\page.tsx

import type { Metadata } from "next"
import { AdminComingSoon } from "@/components/admin/AdminComingSoon"

export const metadata: Metadata = {
  title: "Financials | Bill Blair's Electric Guitar Academy",
}

export default function FinancialsPage() {
  return (
    <AdminComingSoon title="Financials">
      <p>Membership income, one-on-one payments and prize costs.</p>
    </AdminComingSoon>
  )
}
