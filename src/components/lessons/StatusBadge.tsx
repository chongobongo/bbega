// Status Badge - a lesson's status in the Lesson Maker
// src\components\lessons\StatusBadge.tsx

import type { LessonStatus } from "@/db/schema/enums"

const STYLES: Record<LessonStatus, string> = {
  draft: "bg-stone-200 text-stone-800",
  published: "bg-green-100 text-green-800",
  unpublished: "bg-amber-100 text-amber-900",
  repository: "bg-stone-800 text-white",
}

const LABELS: Record<LessonStatus, string> = {
  draft: "Draft",
  published: "Published",
  unpublished: "Unpublished",
  repository: "Repository",
}

export function StatusBadge({ status, hasDraft = false }: { status: LessonStatus; hasDraft?: boolean }) {
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STYLES[status]}`}>{LABELS[status]}</span>
      {hasDraft && <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold text-blue-800">Draft changes</span>}
    </span>
  )
}
