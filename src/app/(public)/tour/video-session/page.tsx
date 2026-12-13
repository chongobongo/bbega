// Public Tour Page - One on One Video Lesson
// src\app\(public)\tour\video-session\page.tsx

import type { Metadata } from "next"
import { ComingSoon } from "@/features/tour/components/ComingSoon"

export const metadata: Metadata = {
  title: "One on One Lesson | Bill Blair's Electric Guitar Academy",
}

export default function PrivateSessonPage() {
  return (
    <ComingSoon
      title="Private Video Instruction"
      description="One on One! Personalized video instruction with Bill in the comfort of your own home."
    />
  )
}