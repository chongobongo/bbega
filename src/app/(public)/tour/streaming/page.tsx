// Public Tour - Live Stream Shows (Coming Soon)
// src\app\(public)\tour\streaming\page.tsx

import type { Metadata } from "next"
import { ComingSoon } from "@/features/tour/components/ComingSoon"

export const metadata: Metadata = {
  title: "Live Stream Shows | Bill Blair's Electric Guitar Academy",
}

export default function StreamingPage() {
  return (
    <ComingSoon
      title="Live Stream Shows"
      description="Join Bill for live lessons and performances, ask questions in real time, and catch the replays whenever you like."
    />
  )
}
