"use client"

// Video Recorder - records a lesson video in the browser with a camera and a microphone or audio interface
// src\components\media\VideoRecorder.tsx
//
// Steps: turn on the camera, pick the camera and sound input, check the level, record, watch the
// take back, then hand it to the video slot, which sends it to Mux. Nothing leaves the computer
// until "Use This Take" is pressed.

import { useCallback, useEffect, useRef, useState } from "react"
import { formatDuration } from "@/lib/video/types"

type AudioMode = "stereo" | "left" | "right"
type Phase = "off" | "starting" | "live" | "countdown" | "recording" | "review"
type Take = { file: File; url: string; seconds: number }

type VideoRecorderProps = {
  // Sends the take to Mux, reporting progress from 0 to 100. Resolves true once it's uploaded.
  upload: (file: File, onProgress: (percent: number) => void) => Promise<boolean>
  onClose: () => void
}

// Recording quality: 1080p at about 6 Mbps is roughly 45 MB a minute
const VIDEO_BITS_PER_SECOND = 6_000_000
const AUDIO_BITS_PER_SECOND = 192_000
const COUNT_IN_SECONDS = 3

// MP4 first, so a saved copy opens in any video editor. WebM where the browser can't record MP4.
const RECORDING_TYPES = [
  "video/mp4;codecs=avc1.640028,mp4a.40.2",
  "video/mp4;codecs=avc1,mp4a.40.2",
  "video/mp4",
  "video/webm;codecs=vp9,opus",
  "video/webm;codecs=vp8,opus",
  "video/webm",
]

// null = this browser can't record at all; "" = let the browser choose
function pickRecordingType(): string | null {
  if (typeof MediaRecorder === "undefined") return null
  return RECORDING_TYPES.find((type) => MediaRecorder.isTypeSupported(type)) ?? ""
}

// The chosen camera and sound input are remembered on this computer
const CAMERA_KEY = "bbega-recorder-camera"
const MIC_KEY = "bbega-recorder-mic"
const MODE_KEY = "bbega-recorder-audio-mode"

function remember(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Storage can be blocked; the recorder still works
  }
}

function recall(key: string) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function errorName(error: unknown) {
  return error instanceof DOMException || error instanceof Error ? error.name : ""
}

function startProblem(error: unknown) {
  switch (errorName(error)) {
    case "NotAllowedError":
    case "SecurityError":
      return "The browser blocked the camera or microphone. Allow them using the icon in the address bar, then press Turn On Camera again."
    case "NotFoundError":
      return "No camera or microphone was found. Plug one in, then press Turn On Camera again."
    case "NotReadableError":
      return "The camera or microphone is busy in another app (Zoom, OBS, FaceTime…). Close that app, then try again."
    default:
      return "The camera couldn't start. Check it's plugged in, then try again."
  }
}

function fileStamp() {
  const d = new Date()
  const two = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}-${two(d.getHours())}${two(d.getMinutes())}`
}

function ratioLabel(width: number, height: number) {
  const ratio = width / height
  if (Math.abs(ratio - 16 / 9) < 0.02) return "16:9"
  if (Math.abs(ratio - 4 / 3) < 0.02) return "4:3"
  return `${width}×${height}`
}

const button =
  "h-11 cursor-pointer rounded-lg border border-stone-300 bg-white px-4 text-stone-800 hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-50"
const primary =
  "h-11 cursor-pointer rounded-lg bg-blue-600 px-4 font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
const select = "h-11 w-full rounded-lg border border-stone-300 bg-white px-3 text-stone-800"

export function VideoRecorder({ upload, onClose }: VideoRecorderProps) {
  const [phase, setPhase] = useState<Phase>("off")
  const [problem, setProblem] = useState<string | null>(null)
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([])
  const [mics, setMics] = useState<MediaDeviceInfo[]>([])
  const [cameraId, setCameraId] = useState("")
  const [micId, setMicId] = useState("")
  const [audioMode, setAudioMode] = useState<AudioMode>("stereo")
  const [inputChannels, setInputChannels] = useState(1)
  const [size, setSize] = useState<{ width: number; height: number } | null>(null)
  const [preview, setPreview] = useState<MediaStream | null>(null)
  const [mirror, setMirror] = useState(false)
  const [countIn, setCountIn] = useState(true)
  const [countdown, setCountdown] = useState(0)
  const [elapsed, setElapsed] = useState(0)
  const [take, setTake] = useState<Take | null>(null)
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)

  const mountedRef = useRef(false)
  const startCountRef = useRef(0) // ignores a slow camera start if a newer one began
  const rawStreamRef = useRef<MediaStream | null>(null)
  const recordStreamRef = useRef<MediaStream | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const startedAtRef = useRef(0)
  const timerRef = useRef<number | undefined>(undefined)
  const countdownRef = useRef<number | undefined>(undefined)
  const frameRef = useRef(0)
  const meterRef = useRef<HTMLDivElement>(null)
  const clipRef = useRef<HTMLSpanElement>(null)
  const liveVideoRef = useRef<HTMLVideoElement>(null)

  const active = phase !== "off"
  const busy = phase === "countdown" || phase === "recording"
  const unsaved = busy || take !== null

  const stopInputs = useCallback(() => {
    cancelAnimationFrame(frameRef.current)
    rawStreamRef.current?.getTracks().forEach((track) => track.stop())
    rawStreamRef.current = null
    recordStreamRef.current?.getTracks().forEach((track) => track.stop())
    recordStreamRef.current = null
    audioContextRef.current?.close().catch(() => {})
    audioContextRef.current = null
  }, [])

  // Stop the camera, microphone and any recording when the recorder closes
  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      window.clearInterval(timerRef.current)
      window.clearInterval(countdownRef.current)
      const recorder = recorderRef.current
      if (recorder && recorder.state !== "inactive") {
        recorder.onstop = null
        recorder.stop()
      }
      stopInputs()
    }
  }, [stopInputs])

  // Show the live camera
  useEffect(() => {
    const video = liveVideoRef.current
    if (video && video.srcObject !== preview) video.srcObject = preview
  }, [preview, phase])

  // Free the take's memory when it's replaced or the recorder closes
  useEffect(() => {
    if (!take) return
    return () => URL.revokeObjectURL(take.url)
  }, [take])

  // Warn before leaving the page with a recording that hasn't been sent
  useEffect(() => {
    if (!unsaved) return
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ""
    }
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [unsaved])

  // Keep the device lists current when something is plugged in or out
  useEffect(() => {
    const devices = navigator.mediaDevices
    if (!active || !devices) return
    const refresh = async () => {
      const list = await devices.enumerateDevices()
      setCameras(list.filter((d) => d.kind === "videoinput"))
      setMics(list.filter((d) => d.kind === "audioinput"))
    }
    devices.addEventListener("devicechange", refresh)
    return () => devices.removeEventListener("devicechange", refresh)
  }, [active])

  const startInputs = async (wantCamera: string | null, wantMic: string | null, wantMode: AudioMode) => {
    setProblem(null)
    if (!navigator.mediaDevices?.getUserMedia || pickRecordingType() === null) {
      setProblem("This browser can't record here. Use an up-to-date Chrome, Edge or Safari on a secure (https) page.")
      return
    }
    const attempt = ++startCountRef.current
    stopInputs()
    setPreview(null)
    setPhase("starting")

    const ask = (camera: string | null, mic: string | null) =>
      navigator.mediaDevices.getUserMedia({
        video: {
          deviceId: camera ? { exact: camera } : undefined,
          width: { ideal: 1920 },
          height: { ideal: 1080 },
          aspectRatio: { ideal: 16 / 9 },
          frameRate: { ideal: 30 },
        },
        // Guitar needs the raw sound: no echo cancelling, noise removal or automatic volume
        audio: {
          deviceId: mic ? { exact: mic } : undefined,
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
          channelCount: { ideal: 2 },
          sampleRate: { ideal: 48000 },
        },
      })

    let raw: MediaStream
    try {
      try {
        raw = await ask(wantCamera, wantMic)
      } catch (error) {
        // A remembered camera or microphone may have been unplugged: fall back to the defaults
        const name = errorName(error)
        if (!(wantCamera || wantMic) || (name !== "OverconstrainedError" && name !== "NotFoundError")) throw error
        raw = await ask(null, null)
      }
    } catch (error) {
      if (attempt === startCountRef.current && mountedRef.current) {
        setProblem(startProblem(error))
        setPhase("off")
      }
      return
    }
    if (attempt !== startCountRef.current || !mountedRef.current) {
      raw.getTracks().forEach((track) => track.stop())
      return
    }

    const videoTrack = raw.getVideoTracks()[0]
    const audioTrack = raw.getAudioTracks()[0]
    const videoSettings = videoTrack.getSettings()
    const audioSettings = audioTrack?.getSettings()
    const channels = audioSettings?.channelCount ?? 1
    const mode: AudioMode = channels >= 2 ? wantMode : "stereo"

    // Sound runs through Web Audio for the level meter and the mono option
    const context = new AudioContext()
    await context.resume().catch(() => {})
    const output = context.createMediaStreamDestination()
    const analyser = context.createAnalyser()
    analyser.fftSize = 2048
    if (audioTrack) {
      const source = context.createMediaStreamSource(new MediaStream([audioTrack]))
      let last: AudioNode = source
      if (mode !== "stereo") {
        // Many audio interfaces put input 1 on the left only; this copies one input to both ears
        const splitter = context.createChannelSplitter(2)
        const mono = context.createGain()
        source.connect(splitter)
        splitter.connect(mono, mode === "left" ? 0 : 1)
        last = mono
      }
      last.connect(output)
      last.connect(analyser)
    }

    rawStreamRef.current = raw
    audioContextRef.current = context
    recordStreamRef.current = new MediaStream([videoTrack, ...output.stream.getAudioTracks()])

    // If the camera is unplugged mid-take, keep what was recorded
    videoTrack.addEventListener("ended", () => {
      const recorder = recorderRef.current
      if (recorder && recorder.state !== "inactive") recorder.stop()
      if (mountedRef.current) setProblem("The camera disconnected. Anything recorded so far is kept below.")
    })

    // Level meter, drawn straight onto the page so it stays smooth
    const samples = new Float32Array(analyser.fftSize)
    let shown = 0
    let clipUntil = 0
    const draw = () => {
      analyser.getFloatTimeDomainData(samples)
      let peak = 0
      for (const sample of samples) peak = Math.max(peak, Math.abs(sample))
      const decibels = peak > 0 ? 20 * Math.log10(peak) : -100
      const level = Math.max(0, Math.min(100, ((decibels + 60) / 60) * 100))
      shown = Math.max(level, shown - 1.5)
      const now = performance.now()
      if (peak >= 0.99) clipUntil = now + 1500
      const clipping = now < clipUntil
      if (meterRef.current) {
        meterRef.current.style.width = `${shown}%`
        meterRef.current.dataset.clip = clipping ? "yes" : "no"
      }
      if (clipRef.current) clipRef.current.hidden = !clipping
      frameRef.current = requestAnimationFrame(draw)
    }
    frameRef.current = requestAnimationFrame(draw)

    const list = await navigator.mediaDevices.enumerateDevices()
    if (attempt !== startCountRef.current || !mountedRef.current) return
    setCameras(list.filter((d) => d.kind === "videoinput"))
    setMics(list.filter((d) => d.kind === "audioinput"))
    setCameraId(videoSettings.deviceId ?? "")
    setMicId(audioSettings?.deviceId ?? "")
    setInputChannels(channels)
    setAudioMode(mode)
    setSize(videoSettings.width && videoSettings.height ? { width: videoSettings.width, height: videoSettings.height } : null)
    if (videoSettings.deviceId) remember(CAMERA_KEY, videoSettings.deviceId)
    if (audioSettings?.deviceId) remember(MIC_KEY, audioSettings.deviceId)
    remember(MODE_KEY, mode)
    setPreview(new MediaStream([videoTrack]))
    setPhase("live")
  }

  const turnOn = () => {
    const savedMode = recall(MODE_KEY)
    const mode: AudioMode = savedMode === "left" || savedMode === "right" ? savedMode : "stereo"
    void startInputs(recall(CAMERA_KEY), recall(MIC_KEY), mode)
  }

  const beginRecording = () => {
    const stream = recordStreamRef.current
    if (!stream) return
    const type = pickRecordingType() ?? ""
    let recorder: MediaRecorder
    try {
      recorder = new MediaRecorder(stream, {
        ...(type ? { mimeType: type } : {}),
        videoBitsPerSecond: VIDEO_BITS_PER_SECOND,
        audioBitsPerSecond: AUDIO_BITS_PER_SECOND,
      })
    } catch {
      setProblem("This browser couldn't start recording. Try an up-to-date Chrome, Edge or Safari.")
      setPhase("live")
      return
    }
    chunksRef.current = []
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunksRef.current.push(event.data)
    }
    recorder.onstop = () => {
      window.clearInterval(timerRef.current)
      const fullType = recorder.mimeType || type || "video/webm"
      const baseType = fullType.split(";")[0]
      const blob = new Blob(chunksRef.current, { type: baseType })
      chunksRef.current = []
      if (!mountedRef.current) return
      if (blob.size === 0) {
        setProblem("Nothing was recorded. Please try again.")
        setPhase(rawStreamRef.current ? "live" : "off")
        return
      }
      const extension = baseType.includes("mp4") ? "mp4" : "webm"
      const file = new File([blob], `lesson-take-${fileStamp()}.${extension}`, { type: baseType })
      const seconds = Math.round((performance.now() - startedAtRef.current) / 1000)
      setTake({ file, url: URL.createObjectURL(blob), seconds })
      setPhase("review")
    }
    recorder.onerror = () => {
      if (mountedRef.current) setProblem("Recording stopped unexpectedly. Anything recorded so far is kept below.")
    }

    recorder.start(1000) // hand over data every second, so little is lost if something goes wrong
    recorderRef.current = recorder
    startedAtRef.current = performance.now()
    setElapsed(0)
    setPhase("recording")
    timerRef.current = window.setInterval(() => {
      setElapsed(Math.floor((performance.now() - startedAtRef.current) / 1000))
    }, 250)
  }

  const startRecording = () => {
    setProblem(null)
    if (!countIn) {
      beginRecording()
      return
    }
    let left = COUNT_IN_SECONDS
    setCountdown(left)
    setPhase("countdown")
    countdownRef.current = window.setInterval(() => {
      left -= 1
      if (left > 0) {
        setCountdown(left)
        return
      }
      window.clearInterval(countdownRef.current)
      beginRecording()
    }, 1000)
  }

  const cancelCountdown = () => {
    window.clearInterval(countdownRef.current)
    setPhase("live")
  }

  const stopRecording = () => {
    const recorder = recorderRef.current
    if (recorder && recorder.state !== "inactive") recorder.stop()
  }

  const retake = () => {
    if (!window.confirm("Throw away this take and record again?")) return
    setTake(null)
    setProblem(null)
    setProgress(0)
    if (rawStreamRef.current?.getVideoTracks()[0]?.readyState === "live") setPhase("live")
    else turnOn()
  }

  const useTake = async () => {
    if (!take) return
    setProblem(null)
    setUploading(true)
    setProgress(0)
    const done = await upload(take.file, (percent) => {
      if (mountedRef.current) setProgress(percent)
    })
    if (!mountedRef.current) return
    setUploading(false)
    if (!done) setProblem("The take is still here. Press Use This Take to try sending it again.")
  }

  const close = () => {
    if (uploading) return
    if (unsaved && !window.confirm("Close the recorder? The take you haven't sent will be lost.")) return
    onClose()
  }

  const shape = size ? ratioLabel(size.width, size.height) : null

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-stone-300 bg-stone-50 p-4">
      <div className="flex items-center justify-between gap-3">
        <span className="font-medium">Recorder</span>
        <button type="button" onClick={close} disabled={uploading} className={button}>
          Close Recorder
        </button>
      </div>

      {(phase === "off" || phase === "starting") && (
        <div className="flex aspect-video w-full flex-col items-center justify-center gap-3 rounded-lg bg-stone-900 p-4 text-center text-stone-200">
          <p className="max-w-md">The browser will ask to use your camera and microphone. Nothing is sent until you choose a take.</p>
          <button type="button" onClick={turnOn} disabled={phase === "starting"} className={primary}>
            {phase === "starting" ? "Starting…" : "Turn On Camera"}
          </button>
        </div>
      )}

      {(phase === "live" || phase === "countdown" || phase === "recording") && (
        <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-black">
          <video
            ref={liveVideoRef}
            autoPlay
            muted
            playsInline
            aria-label="Live camera"
            className="size-full object-contain"
            style={mirror ? { transform: "scaleX(-1)" } : undefined}
          />
          {phase === "countdown" && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/40 text-8xl font-bold text-white" aria-live="assertive">
              {countdown}
            </div>
          )}
          {phase === "recording" && (
            <div className="absolute top-3 left-3 flex items-center gap-2 rounded-full bg-black/70 px-3 py-1 text-white" aria-live="polite">
              <span className="size-3 animate-pulse rounded-full bg-red-500" aria-hidden="true" />
              <span>REC {formatDuration(elapsed)}</span>
            </div>
          )}
        </div>
      )}

      {phase === "review" && take && (
        <div className="aspect-video w-full overflow-hidden rounded-lg bg-black">
          <video src={take.url} controls playsInline aria-label="Your take" className="size-full object-contain" />
        </div>
      )}

      {(phase === "live" || phase === "countdown" || phase === "recording") && (
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between text-sm text-stone-600">
            <span>Sound level</span>
            <span ref={clipRef} hidden className="font-medium text-red-700">
              Too loud: turn the input gain down
            </span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-stone-200">
            <div ref={meterRef} className="h-full w-0 rounded-full bg-green-600 data-[clip=yes]:bg-red-600" />
          </div>
        </div>
      )}

      {phase === "live" && (
        <>
          {shape && shape !== "16:9" && (
            <p className="text-sm font-medium text-amber-800">
              This camera is giving a {shape} picture, not 16:9. Students will see bars at the sides. Try another camera if you have one.
            </p>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-medium">Camera</span>
              <select
                className={select}
                value={cameraId}
                onChange={(e) => {
                  setCameraId(e.target.value)
                  void startInputs(e.target.value, micId || null, audioMode)
                }}
              >
                {cameras.map((d, i) => (
                  <option key={d.deviceId || i} value={d.deviceId}>
                    {d.label || `Camera ${i + 1}`}
                  </option>
                ))}
              </select>
              {size && <span className="text-stone-500">{`${size.width}×${size.height}`}</span>}
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-medium">Sound input (microphone or audio interface)</span>
              <select
                className={select}
                value={micId}
                onChange={(e) => {
                  setMicId(e.target.value)
                  void startInputs(cameraId || null, e.target.value, audioMode)
                }}
              >
                {mics.map((d, i) => (
                  <option key={d.deviceId || i} value={d.deviceId}>
                    {d.label || `Microphone ${i + 1}`}
                  </option>
                ))}
              </select>
            </label>
            {inputChannels >= 2 && (
              <label className="flex flex-col gap-1 text-sm">
                <span className="font-medium">Channels</span>
                <select
                  className={select}
                  value={audioMode}
                  onChange={(e) => {
                    const mode = e.target.value as AudioMode
                    setAudioMode(mode)
                    void startInputs(cameraId || null, micId || null, mode)
                  }}
                >
                  <option value="stereo">Stereo (both inputs)</option>
                  <option value="left">Mono from input 1 (both ears)</option>
                  <option value="right">Mono from input 2 (both ears)</option>
                </select>
                <span className="text-stone-500">If the guitar is only in one ear, choose the input it&apos;s plugged into.</span>
              </label>
            )}
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={countIn} onChange={(e) => setCountIn(e.target.checked)} className="size-4" />
              3-second countdown before recording
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={mirror} onChange={(e) => setMirror(e.target.checked)} className="size-4" />
              Mirror the preview (the recording isn&apos;t mirrored)
            </label>
          </div>
          <p className="text-sm text-stone-500">Use headphones to hear yourself. The page doesn&apos;t play your sound back, so there&apos;s no echo.</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={startRecording} className={primary}>
              Start Recording
            </button>
          </div>
        </>
      )}

      {phase === "countdown" && (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={cancelCountdown} className={button}>
            Cancel
          </button>
        </div>
      )}

      {phase === "recording" && (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={stopRecording} className="h-11 cursor-pointer rounded-lg bg-red-600 px-4 font-medium text-white hover:bg-red-700">
            Stop Recording
          </button>
        </div>
      )}

      {phase === "review" && take && (
        <>
          <p className="text-sm text-stone-600">
            Take length {formatDuration(take.seconds)} · {(take.file.size / 1_000_000).toFixed(0)} MB. Watch it back, then send it or record again.
          </p>
          {uploading && (
            <div className="flex flex-col gap-1" role="status">
              <div className="h-3 w-full overflow-hidden rounded-full bg-stone-200">
                <div className="h-full rounded-full bg-blue-600 transition-[width]" style={{ width: `${progress}%` }} />
              </div>
              <span className="text-sm text-stone-600">Sending to Mux… {progress}%. Keep this page open.</span>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={useTake} disabled={uploading} className={primary}>
              Use This Take
            </button>
            <button type="button" onClick={retake} disabled={uploading} className={button}>
              Retake
            </button>
            <a href={take.url} download={take.file.name} className={`${button} inline-flex items-center`}>
              Save a Copy to This Computer
            </a>
          </div>
        </>
      )}

      {problem && (
        <p role="alert" className="text-sm text-red-700">
          {problem}
        </p>
      )}
    </div>
  )
}
