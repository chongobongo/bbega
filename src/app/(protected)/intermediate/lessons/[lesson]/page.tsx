// Intermediate lesson page, e.g. /intermediate/lessons/5 or /intermediate/lessons/5-10
// src\app\(protected)\intermediate\lessons\[lesson]\page.tsx

import type { Metadata } from "next"
import { StudentLessonPage } from "@/components/lessons/StudentLessonPage"

export const metadata: Metadata = {
  title: "Intermediate Lesson | Bill Blair's Electric Guitar Academy",
}

export default function IntermediateLessonPage({ params }: PageProps<"/intermediate/lessons/[lesson]">) {
  return <StudentLessonPage level="intermediate" params={params} />
}
