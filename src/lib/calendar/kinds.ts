// Calendar kinds - names and colours for each kind of calendar item
// src\lib\calendar\kinds.ts
//
// Safe in the browser and on the server.

import type { CalendarAudience, CalendarKind, CalendarStatus } from "@/db/schema/enums"

export type { CalendarAudience, CalendarKind, CalendarStatus }

export const CALENDAR_KINDS: CalendarKind[] = ["in_person", "online", "event", "live_stream", "closure"]
export const LESSON_KINDS: CalendarKind[] = ["in_person", "online"]
export const isLesson = (kind: CalendarKind) => LESSON_KINDS.includes(kind)

export const KIND_LABELS: Record<CalendarKind, string> = {
  in_person: "In-person lesson",
  online: "Online lesson",
  event: "Event",
  live_stream: "Live stream",
  closure: "Studio closed",
}

// Colours so a busy week reads at a glance: chip (background + text) and a dot
export const KIND_COLOURS: Record<CalendarKind, { chip: string; dot: string }> = {
  in_person: { chip: "bg-blue-100 text-blue-950 border-blue-300", dot: "bg-blue-600" },
  online: { chip: "bg-teal-100 text-teal-950 border-teal-300", dot: "bg-teal-600" },
  event: { chip: "bg-amber-100 text-amber-950 border-amber-300", dot: "bg-amber-500" },
  live_stream: { chip: "bg-purple-100 text-purple-950 border-purple-300", dot: "bg-purple-600" },
  closure: { chip: "bg-stone-200 text-stone-800 border-stone-400", dot: "bg-stone-500" },
}

export const AUDIENCE_LABELS: Record<CalendarAudience, string> = {
  private: "Only the student",
  public: "Everyone (also on the tour's Events page)",
  members: "Everyone signed in",
  students: "Students only",
}

export const STATUS_LABELS: Record<CalendarStatus, string> = {
  scheduled: "Scheduled",
  attended: "Attended",
  cancelled: "Cancelled",
  no_show: "No-show",
}

export const LENGTH_OPTIONS = [30, 45, 60, 90, 120, 180]

export const formatLength = (minutes: number) =>
  minutes < 60 ? `${minutes} min` : minutes % 60 ? `${Math.floor(minutes / 60)} hr ${minutes % 60} min` : `${minutes / 60} hr`
