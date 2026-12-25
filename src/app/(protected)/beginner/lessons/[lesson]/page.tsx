// Beginner lesson page, e.g. /beginner/lessons/5 or /beginner/lessons/5-10
// src\app\(protected)\beginner\lessons\[lesson]\page.tsx

import type { Metadata } from "next"
import { StudentLessonPage } from "@/components/lessons/StudentLessonPage"

export const metadata: Metadata = {
  title: "Beginner Lesson | Bill Blair's Electric Guitar Academy",
}

export default function BeginnerLessonPage({ params }: PageProps<"/beginner/lessons/[lesson]">) {
  return <StudentLessonPage level="beginner" params={params} />
}
