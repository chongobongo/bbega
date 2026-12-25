"use client"

// Complete Button - lets a student mark a lesson as completed (or undo it)
// src\components\lessons\CompleteButton.tsx

import { useOptimistic, useTransition } from "react"
import { setCompleteAction } from "@/lib/lessons/progress-actions"

export function CompleteButton({ lessonId, completed }: { lessonId: string; completed: boolean }) {
  const [pending, startTransition] = useTransition()
  const [shown, setShown] = useOptimistic(completed)

  const toggle = () =>
    startTransition(async () => {
      setShown(!shown)
      await setCompleteAction(lessonId, !shown)
    })

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      aria-pressed={shown}
      className={`h-12 cursor-pointer rounded-lg px-6 text-lg transition-colors disabled:opacity-70 ${
        shown ? "bg-green-600 text-white hover:bg-green-700" : "border border-stone-300 bg-white text-stone-800 hover:bg-stone-50"
      }`}
    >
      {shown ? "✓ Completed" : "Mark as Complete"}
    </button>
  )
}
