// Public Tour - Direct Messaging
// src\app\(public)\tour\dm\page.tsx

import type { Metadata } from "next"
import { ComingSoon } from "@/features/tour/components/ComingSoon"

export const metadata: Metadata = {
  title: "Direct Messaging | Bill Blair's Electric Guitar Academy",
}

export default function StreamingPage() {
  return (
    <ComingSoon
      title="Direct Messaging"
      description="Chat with Bill through direct messaging. He'll answer all your questions!"
    />
  )
}