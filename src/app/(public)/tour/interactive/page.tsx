// Public Tour Page - Interactive
// 

import type { Metadata } from "next"
import { ComingSoon } from "@/features/tour/components/ComingSoon"

export const metadata: Metadata = {
  title: "Interactive | Bill Blair's Electric Guitar Academy",
}

export default function InteractivePage() {
  return (
    <ComingSoon
      title="Interactive Dashboard"
      description="Interact with your own customizable dashboard. Save your lessons and notes in your very own resposity at Bill's Music Vault!"
    />
  )
}