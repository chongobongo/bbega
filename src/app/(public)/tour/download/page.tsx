// Public Tour Page - Downloads
// src\app\(public)\tour\download\page.tsx

import type { Metadata } from "next"
import { ComingSoon } from "@/features/tour/components/ComingSoon"

export const metadata: Metadata = {
  title: "Downloads | Bill Blair's Electric Guitar Academy",
}

export default function DownloadPage() {
  return (
    <ComingSoon
      title="Downloads"
      description="Access to Bill's original music, performances and other goodies for you to own!"
    />
  )
}