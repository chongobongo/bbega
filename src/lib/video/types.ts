// Video types shared by the server and the browser
// src\lib\video\types.ts

export type PlaybackTokens = { playback: string; thumbnail: string; storyboard: string }

export type VideoInfo = {
  status: "empty" | "uploading" | "processing" | "ready" | "error"
  error: string | null
  durationSeconds: number | null
  aspectRatio: string | null
  playback: { playbackId: string; tokens: PlaybackTokens } | null
}

export function formatDuration(seconds: number | null) {
  if (seconds === null) return ""
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`
}
