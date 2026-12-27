"use client"

// Video Slot Editor - one video in the Lesson Maker: record or upload, progress, preview, cover, replace, download
// src\components\lessons\VideoSlotEditor.tsx
//
// Files upload straight from the browser to Mux. While Mux processes a video, this checks on it
// every few seconds, so it works on your own computer too (where Mux's webhook can't reach).
// Recorded takes go to Mux the same way, in chunks, so a long take survives a dropped connection.

import MuxPlayer from "@mux/mux-player-react"
import MuxUploader from "@mux/mux-uploader-react"
import { useEffect, useRef, useState, type ComponentRef } from "react"
import {
  checkVideoAction,
  coverPreviewAction,
  downloadVideoAction,
  startVideoUploadAction,
} from "@/app/(protected)/admin/lessons/video-actions"
import { VideoRecorder } from "@/components/media/VideoRecorder"
import { formatDuration, type VideoInfo } from "@/lib/video/types"

const CHECK_EVERY_MS = 5000
const CHUNK_KB = 30720 // 30 MB pieces
const EMPTY: VideoInfo = { status: "empty", error: null, durationSeconds: null, aspectRatio: null, playback: null }

type VideoSlotEditorProps = {
  lessonId: string
  title: string
  info: VideoInfo | undefined
  coverTimeSeconds: number | null
  configured: boolean
  // Saves the lesson if needed and returns this video's id (null if it couldn't be saved)
  ensureSaved: () => Promise<string | null>
  videoId: string | undefined
  onInfo: (info: VideoInfo) => void
  onCoverTime: (seconds: number | null) => void
}

const button =
  "h-11 cursor-pointer rounded-lg border border-stone-300 bg-white px-4 text-stone-800 hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-50"

export function VideoSlotEditor({
  lessonId,
  title,
  info = EMPTY,
  coverTimeSeconds,
  configured,
  ensureSaved,
  videoId,
  onInfo,
  onCoverTime,
}: VideoSlotEditorProps) {
  const [replacing, setReplacing] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [coverUrl, setCoverUrl] = useState<string | null>(null)
  const [recorderOpen, setRecorderOpen] = useState(false)
  const [fileUploading, setFileUploading] = useState(false)
  const playerRef = useRef<ComponentRef<typeof MuxPlayer>>(null)

  const waiting = info.status === "uploading" || info.status === "processing"

  // While Mux is busy, check every few seconds
  useEffect(() => {
    if (!waiting || !videoId || replacing) return
    const timer = setInterval(async () => {
      const result = await checkVideoAction(videoId)
      if (result.ok) onInfo(result.video)
    }, CHECK_EVERY_MS)
    return () => clearInterval(timer)
  }, [waiting, videoId, replacing, onInfo])

  // Cover preview for the chosen second
  useEffect(() => {
    if (info.status !== "ready" || !videoId) return
    let cancelled = false
    const timer = setTimeout(async () => {
      const result = await coverPreviewAction(videoId, coverTimeSeconds ?? 5)
      if (!cancelled) setCoverUrl(result.ok ? result.url : null)
    }, 600)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [info.status, videoId, coverTimeSeconds])

  // Warn before leaving the page while a file is uploading
  useEffect(() => {
    if (!fileUploading) return
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ""
    }
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [fileUploading])

  if (!configured) {
    return (
      <div className="mt-3 rounded-lg border-2 border-dashed border-stone-300 bg-stone-50 p-6 text-center text-stone-600">
        Video uploads turn on once the MUX_ keys are added to .env.local.
      </div>
    )
  }

  const getUploadUrl = async (source: "recording" | "upload") => {
    setMessage(null)
    const id = await ensureSaved()
    if (!id) {
      setMessage("The lesson couldn't be saved. Check the lesson details, then try again.")
      throw new Error("Save the lesson first.")
    }
    const result = await startVideoUploadAction(lessonId, id, source)
    if (!result.ok) {
      setMessage(result.error)
      throw new Error(result.error)
    }
    onCoverTime(null) // a new video gets a fresh cover
    return result.url
  }

  // Sends a recorded take to Mux
  const uploadTake = async (file: File, onProgress: (percent: number) => void) => {
    let url: string
    try {
      url = await getUploadUrl("recording")
    } catch {
      return false
    }
    const { createUpload } = await import("@mux/upchunk")
    return new Promise<boolean>((resolve) => {
      const chunks = createUpload({ endpoint: url, file, chunkSize: CHUNK_KB })
      chunks.on("progress", (event) => onProgress(Math.round(Number(event.detail) || 0)))
      chunks.on("success", () => {
        resolve(true)
        setRecorderOpen(false)
        setReplacing(false)
        onInfo({ ...EMPTY, status: "processing" })
      })
      chunks.on("error", () => {
        setMessage("The upload stopped. Check your connection and try again.")
        resolve(false)
      })
    })
  }

  const showUploader = info.status === "empty" || info.status === "error" || replacing

  return (
    <div className="mt-3 flex flex-col gap-3">
      {showUploader && recorderOpen && (
        <VideoRecorder
          upload={uploadTake}
          onClose={() => {
            setRecorderOpen(false)
            setMessage(null)
          }}
        />
      )}

      {showUploader && !recorderOpen && (
        <div className="rounded-lg border-2 border-dashed border-stone-300 bg-stone-50 p-4">
          {info.status === "error" && !replacing && (
            <p role="alert" className="mb-3 text-sm text-red-700">
              {info.error || "That upload didn't work."} Please try again.
            </p>
          )}
          {!fileUploading && (
            <div className="mb-4 flex flex-col gap-2 border-b border-stone-200 pb-4 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={() => {
                  setMessage(null)
                  setRecorderOpen(true)
                }}
                className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-lg bg-blue-600 px-4 font-medium text-white hover:bg-blue-700"
              >
                <span className="size-3 rounded-full bg-red-400" aria-hidden="true" />
                Record a Video
              </button>
              <span className="text-sm text-stone-600">With your camera and a microphone or audio interface. Or upload a file below.</span>
            </div>
          )}
          <MuxUploader
            endpoint={() => getUploadUrl("upload")}
            onUploadStart={() => setFileUploading(true)}
            onSuccess={() => {
              setFileUploading(false)
              setReplacing(false)
              onInfo({ ...EMPTY, status: "processing" })
            }}
            onUploadError={() => {
              setFileUploading(false)
              setMessage("The upload stopped. Check your connection and try again.")
            }}
          />
          <p className="mt-2 text-sm text-stone-500">Landscape 16:9 videos look best on every screen. Large files are fine.</p>
          {replacing && (
            <button type="button" onClick={() => setReplacing(false)} disabled={fileUploading} className={`${button} mt-3`}>
              Keep the current video
            </button>
          )}
        </div>
      )}

      {!showUploader && waiting && (
        <div role="status" className="flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-lg bg-stone-800 p-4 text-center text-stone-200">
          <span className="size-6 animate-spin rounded-full border-2 border-stone-400 border-t-white" aria-hidden="true" />
          {info.status === "uploading" ? "Waiting for the upload to finish…" : "Mux is processing the video. This can take a few minutes."}
        </div>
      )}

      {!showUploader && info.status === "ready" && info.playback && (
        <>
          <div className="aspect-video w-full overflow-hidden rounded-lg bg-black">
            <MuxPlayer
              ref={playerRef}
              playbackId={info.playback.playbackId}
              tokens={info.playback.tokens}
              streamType="on-demand"
              accentColor="#2563eb"
              title={title}
              style={{ width: "100%", height: "100%" }}
            />
          </div>
          <p className="text-sm text-stone-600">
            Length {formatDuration(info.durationSeconds)}
            {info.aspectRatio && info.aspectRatio !== "16:9" && (
              <span className="ml-2 font-medium text-amber-800">
                Heads up: this video is {info.aspectRatio}, not the standard 16:9 shape.
              </span>
            )}
          </p>

          {/* Cover image */}
          <div className="flex flex-col gap-3 rounded-lg border border-stone-200 p-4 sm:flex-row sm:items-center">
            <div className="aspect-video w-full shrink-0 overflow-hidden rounded bg-stone-200 sm:w-48">
              {coverUrl && (
                // eslint-disable-next-line @next/next/no-img-element -- Mux already serves a sized, private image
                <img src={coverUrl} alt="Cover preview" className="size-full object-cover" />
              )}
            </div>
            <div className="flex flex-1 flex-col gap-2">
              <span className="font-medium">Cover image</span>
              <span className="text-sm text-stone-600">
                {coverTimeSeconds === null
                  ? "Using 5 seconds in. Pause the video on a good moment and use that frame."
                  : `Using the frame at ${formatDuration(coverTimeSeconds)}.`}
              </span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className={button}
                  onClick={() => onCoverTime(Math.floor(playerRef.current?.currentTime ?? 0))}
                >
                  Use Current Frame
                </button>
                {coverTimeSeconds !== null && (
                  <button type="button" className={button} onClick={() => onCoverTime(null)}>
                    Reset
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={button}
              onClick={() => {
                if (window.confirm("Replace this video? Students keep seeing the current one until you publish.")) setReplacing(true)
              }}
            >
              Replace Video
            </button>
            <button
              type="button"
              className={button}
              onClick={async () => {
                if (!videoId) return
                const result = await downloadVideoAction(videoId)
                if (result.ok) window.open(result.url, "_blank", "noopener")
                else setMessage(result.error)
              }}
            >
              Download MP4
            </button>
          </div>
          <p className="text-sm text-stone-500">The MP4 download is ready a few minutes after processing finishes.</p>
        </>
      )}

      {message && (
        <p role="alert" className="text-sm text-red-700">
          {message}
        </p>
      )}
    </div>
  )
}
