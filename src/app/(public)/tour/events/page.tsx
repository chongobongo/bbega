// Public Tour Page - Events and Industry
// src\app\(public)\tour\events\page.tsx

import type { Metadata } from "next"
import { ComingSoon } from "@/features/tour/components/ComingSoon"

export const metadata: Metadata = {
  title: "Events and Industry | Bill Blair's Electric Guitar Academy",
}

export default function EventsPage() {
  return (
    <ComingSoon
      title="Events and Industry"
      description="Get up to date information on events and see what's happening with Bill's friends in the local underground of Santa Cruz, California!"
    />
  )
}