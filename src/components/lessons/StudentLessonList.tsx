// Student Lesson List - a level's published lessons, with completed marks
//
// Locked lessons (for Free Members, everything but Lesson 1) are listed with a lock, so people
// can see what joining opens. Their page shows the invitation instead of the lesson.
// src\components\lessons\StudentLessonList.tsx

import Link from "next/link"
import type { LessonListItem } from "@/lib/lessons/media"
import { BecomeStudent } from "./BecomeStudent"
import { formatLessonNumber, lessonSlug } from "@/lib/lessons/numbering"
import { formatDuration } from "@/lib/video/types"

export function StudentLessonList({ lessons }: { lessons: LessonListItem[] }) {
  if (lessons.length === 0) return <p className="text-stone-600">Lessons are on their way. Check back soon!</p>

  const someLocked = lessons.some((l) => !l.canOpen)

  return (
    <>
    {someLocked && <BecomeStudent compact className="mb-4" />}
    <ul className="divide-y divide-stone-100 overflow-hidden rounded-lg border border-stone-200 bg-white shadow-sm">
      {lessons.map((lesson) => (
        <li key={lesson.id}>
          <Link
            href={`/${lesson.level}/lessons/${lessonSlug(lesson.number, lesson.part)}`}
            className="flex items-start gap-3 p-3 hover:bg-stone-50 sm:gap-4 sm:p-4"
          >
            {/* Cover image (16:9), from the lesson's main video */}
            <span className="relative aspect-video w-28 shrink-0 overflow-hidden rounded bg-stone-200 sm:w-40">
              {lesson.coverUrl && (
                // eslint-disable-next-line @next/next/no-img-element -- Mux already serves a sized, private image
                <img src={lesson.coverUrl} alt="" loading="lazy" className="size-full object-cover" />
              )}
              {lesson.durationSeconds !== null && (
                <span className="absolute right-1 bottom-1 rounded bg-black/75 px-1.5 text-xs text-white">
                  {formatDuration(lesson.durationSeconds)}
                </span>
              )}
            </span>
            <span className="flex-1">
              <span className="block text-sm font-semibold text-blue-700">Lesson {formatLessonNumber(lesson.number, lesson.part)}</span>
              <span className="block font-medium text-stone-900">{lesson.title}</span>
              {lesson.description && <span className="block text-sm text-stone-600">{lesson.description}</span>}
            </span>
            {!lesson.canOpen && (
              <span className="shrink-0 rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-semibold text-stone-600">
                <span aria-hidden="true">🔒 </span>Students only
              </span>
            )}
            {lesson.canOpen && lesson.number === 1 && lesson.part === 0 && someLocked && (
              <span className="shrink-0 rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold text-blue-800">Free</span>
            )}
            {lesson.completed && (
              <span className="shrink-0 rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-800">✓ Done</span>
            )}
          </Link>
        </li>
      ))}
    </ul>
    </>
  )
}
