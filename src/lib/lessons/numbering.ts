// Lesson numbering - "5" and "5.10" style numbers, safe for server and browser
// src\lib\lessons\numbering.ts
//
// Stored as two whole numbers: lesson 5 = (5, 0), lesson 5.10 = (5, 10).
// That keeps the order 5 -> 5.1 -> 5.9 -> 5.10 -> 5.11 -> 6.

import { LEVEL_LABELS, type SkillLevel } from "@/lib/auth/roles"

export type LessonNumber = { number: number; part: number }

export function formatLessonNumber(number: number | null, part: number | null): string {
  if (number === null) return "No number"
  return part ? `${number}.${part}` : `${number}`
}

// "5" -> { 5, 0 }, "5.10" -> { 5, 10 }. Returns null if it isn't a valid lesson number.
export function parseLessonNumber(input: string): LessonNumber | null {
  const match = /^\s*(\d{1,4})(?:\.(\d{1,4}))?\s*$/.exec(input)
  if (!match) return null
  const number = Number(match[1])
  const part = match[2] === undefined ? 0 : Number(match[2])
  if (number < 1) return null
  return { number, part }
}

// Web address piece: 5 -> "5", 5.10 -> "5-10"
export function lessonSlug(number: number, part: number): string {
  return part ? `${number}-${part}` : `${number}`
}

export function parseLessonSlug(slug: string): LessonNumber | null {
  return parseLessonNumber(slug.replace("-", "."))
}

export function lessonLabel(level: SkillLevel | null, number: number | null, part: number | null, title: string) {
  const where = level ? `${LEVEL_LABELS[level]} ${formatLessonNumber(number, part)}` : "Unnumbered"
  return title ? `${where} - ${title}` : where
}

export function compareLessonNumbers(a: LessonNumber, b: LessonNumber) {
  return a.number - b.number || a.part - b.part
}
