// Public Tour Page - Forum
// 

import type { Metadata } from "next"
import { ComingSoon } from "@/features/tour/components/ComingSoon"

export const metadata: Metadata = {
  title: "Forum | Bill Blair's Electric Guitar Academy",
}

export default function ForumPage() {
  return (
    <ComingSoon
      title="Academy Forum"
      description="Join Bill's Forum and have a session with guitar players from all over the world!"
    />
  )
}