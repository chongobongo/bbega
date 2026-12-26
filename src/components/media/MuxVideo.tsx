"use client"

// Mux Video - plays a lesson video stored in Mux, using private links from our server
// src\components\media\MuxVideo.tsx
//
// Loads the player only when it's about to appear on screen (the "lazy" version),
// keeping lesson pages fast. Always 16:9, the academy's standard video shape.

import MuxPlayer from "@mux/mux-player-react/lazy"
import type { PlaybackTokens } from "@/lib/video/types"

type MuxVideoProps = {
  playbackId: string
  tokens: PlaybackTokens
  title: string
  className?: string
}

export function MuxVideo({ playbackId, tokens, title, className = "" }: MuxVideoProps) {
  return (
    <div className={`aspect-video w-full overflow-hidden rounded-lg bg-black shadow-md ${className}`}>
      <MuxPlayer
        playbackId={playbackId}
        tokens={tokens}
        streamType="on-demand"
        accentColor="#2563eb"
        metadata={{ video_title: title }}
        title={title}
        style={{ width: "100%", height: "100%", aspectRatio: "16 / 9" }}
      />
    </div>
  )
}
