"use client"

// Repository Actions - Restore (swap back) and Delete buttons for a Repository lesson
// src\components\lessons\RepositoryActions.tsx

import { useState, useTransition } from "react"
import { deleteAction, restoreAction } from "@/app/(protected)/admin/lessons/actions"

export function RepositoryActions({ lessonId, label, canRestore }: { lessonId: string; label: string; canRestore: boolean }) {
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  const run = (action: typeof restoreAction, question: string) => {
    if (!window.confirm(question)) return
    setError(null)
    startTransition(async () => {
      const result = await action(lessonId)
      if (!result.ok) setError(result.error)
    })
  }

  return (
    <div className="flex flex-col items-stretch gap-2 sm:items-end">
      <div className="flex gap-2">
        {canRestore && (
          <button
            type="button"
            disabled={pending}
            onClick={() => run(restoreAction, `Restore "${label}"? It will swap places with the lesson that's there now, which moves to the Repository.`)}
            className="h-11 cursor-pointer rounded-lg bg-blue-600 px-4 text-white hover:bg-blue-700 disabled:opacity-60"
          >
            Restore
          </button>
        )}
        <button
          type="button"
          disabled={pending}
          onClick={() => run(deleteAction, `Permanently delete "${label}"? This can't be undone.`)}
          className="h-11 cursor-pointer rounded-lg border border-red-300 bg-white px-4 text-red-700 hover:bg-red-50 disabled:opacity-60"
        >
          Delete
        </button>
      </div>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </div>
  )
}
