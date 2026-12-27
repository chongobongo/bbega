"use client"

// Media Item Actions - Watch and Delete for one video in the Data tab's Media list
// src\components\data\MediaItemActions.tsx
//
// Watch asks the server for a short-lived private link. Delete only appears for videos no lesson
// uses; the server checks that again before deleting, because deleting from Mux is permanent.

import { useState, useTransition } from "react"
import { MuxVideo } from "@/components/media/MuxVideo"
import type { PlaybackTokens } from "@/lib/video/types"
import { deleteUnusedVideoAction, mediaPlaybackAction } from "@/app/(protected)/admin/data/actions"

type MediaItemActionsProps = {
  assetId: string
  playbackId: string | null
  canDelete: boolean
  label: string
}

const button =
  "h-10 cursor-pointer rounded-lg border border-stone-300 bg-white px-3 text-stone-800 hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-50"

export function MediaItemActions({ assetId, playbackId, canDelete, label }: MediaItemActionsProps) {
  const [tokens, setTokens] = useState<PlaybackTokens | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  const watch = () =>
    startTransition(async () => {
      setMessage(null)
      if (tokens) {
        setTokens(null)
        return
      }
      const result = await mediaPlaybackAction(assetId)
      if (result.ok) setTokens(result.tokens)
      else setMessage(result.error)
    })

  const remove = () => {
    if (!window.confirm(`Permanently delete ${label} from Mux? This can't be undone.`)) return
    startTransition(async () => {
      setMessage(null)
      const result = await deleteUnusedVideoAction(assetId)
      if (!result.ok) setMessage(result.error)
    })
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        {playbackId && (
          <button type="button" onClick={watch} disabled={pending} className={button}>
            {tokens ? "Close" : "Watch"}
          </button>
        )}
        {canDelete && (
          <button type="button" onClick={remove} disabled={pending} className={`${button} text-red-700`}>
            Delete
          </button>
        )}
      </div>
      {tokens && playbackId && (
        <div className="w-full max-w-xl">
          <MuxVideo playbackId={playbackId} tokens={tokens} title={label} />
        </div>
      )}
      {message && (
        <p role="alert" className="text-sm text-red-700">
          {message}
        </p>
      )}
    </div>
  )
}
