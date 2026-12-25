// Advanced lesson page, e.g. /advanced/lessons/5 or /advanced/lessons/5-10
// src\app\(protected)\advanced\lessons\[lesson]\page.tsx

import type { Metadata } from "next"
import { StudentLessonPage } from "@/components/lessons/StudentLessonPage"

export const metadata: Metadata = {
  title: "Advanced Lesson | Bill Blair's Electric Guitar Academy",
}

export default function AdvancedLessonPage({ params }: PageProps<"/advanced/lessons/[lesson]">) {
  return <StudentLessonPage level="advanced" params={params} />
}
