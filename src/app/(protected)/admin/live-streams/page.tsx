// Admin - Live Streams tab (placeholder)
// src\app\(protected)\admin\live-streams\page.tsx

import type { Metadata } from "next"
import { AdminComingSoon } from "@/components/admin/AdminComingSoon"

export const metadata: Metadata = {
  title: "Live Streams | Bill Blair's Electric Guitar Academy",
}

export default function LiveStreamsPage() {
  return (
    <AdminComingSoon title="Live Streams">
      <p>Schedule live stream lessons, assign instructors and manage recordings.</p>
    </AdminComingSoon>
  )
}
