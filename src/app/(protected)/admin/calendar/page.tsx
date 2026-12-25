// Admin - Calendar tab (placeholder)
// src\app\(protected)\admin\calendar\page.tsx

import type { Metadata } from "next"
import { AdminComingSoon } from "@/components/admin/AdminComingSoon"

export const metadata: Metadata = {
  title: "Calendar | Bill Blair's Electric Guitar Academy",
}

export default function CalendarPage() {
  return (
    <AdminComingSoon title="Calendar">
      <p>Live streams, events and one-on-one bookings in one calendar.</p>
    </AdminComingSoon>
  )
}
