// Student Lesson List - a level's published lessons, with completed marks
// src\components\lessons\StudentLessonList.tsx

import Link from "next/link"
import { formatLessonNumber, lessonSlug } from "@/lib/lessons/numbering"
import type { StudentLessonRow } from "@/lib/lessons/service"

export function StudentLessonList({ lessons }: { lessons: StudentLessonRow[] }) {
  if (lessons.length === 0) return <p className="text-stone-600">Lessons are on their way. Check back soon!</p>

  return (
    <ul className="divide-y divide-stone-100 overflow-hidden rounded-lg border border-stone-200 bg-white shadow-sm">
      {lessons.map((lesson) => (
        <li key={lesson.id}>
          <Link
            href={`/${lesson.level}/lessons/${lessonSlug(lesson.number, lesson.part)}`}
            className="flex items-start gap-4 p-4 hover:bg-stone-50"
          >
            <span className="w-14 shrink-0 text-lg font-semibold text-stone-900">{formatLessonNumber(lesson.number, lesson.part)}</span>
            <span className="flex-1">
              <span className="block font-medium text-stone-900">{lesson.title}</span>
              {lesson.description && <span className="block text-sm text-stone-600">{lesson.description}</span>}
            </span>
            {lesson.completed && (
              <span className="shrink-0 rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-800">✓ Done</span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  )
}
