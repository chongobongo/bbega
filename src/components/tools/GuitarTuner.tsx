"use client"

// Guitar Tuner - listens to the microphone or an audio interface and shows how in tune a string is
// src\components\tools\GuitarTuner.tsx
//
// Pitch detection is done by pitchy (McLeod pitch method), on this device: no sound is sent anywhere.
// Like the recorder, the browser's noise removal, echo cancelling and automatic volume are switched
// off, because they distort a guitar's sound.
//
// Two ways to tune: leave it on Auto and it follows whichever string you play, or tap a string to
// lock onto it (and hear its note). The needle shows cents: 100 cents is one fret.

import { PitchDetector } from "pitchy"
import { useCallback, useEffect, useRef, useState } from "react"
import {
  DEFAULT_A4,
  frequencyToMidi,
  midiToFrequency,
  nearestString,
  noteName,
  noteOctave,
  TUNINGS,
  type Tuning,
} from "@/lib/music/tuning"

const BUFFER_SIZE = 4096 // about 85 ms of sound: enough to read the low E string (82 Hz) reliably
const MIN_CLARITY = 0.9 // below this it's noise, not a note
const MIN_FREQUENCY = 60
const MAX_FREQUENCY = 1400
const IN_TUNE_CENTS = 5
const HOLD_MS = 1200 // how long the last note stays on screen after the string stops ringing

const MIC_KEY = "bbega-tuner-mic"
const TUNING_KEY = "bbega-tuner-tuning"
const A4_KEY = "bbega-tuner-a4"

function recall(key: string) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function remember(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Storage can be blocked; the tuner still works
  }
}

function startProblem(error: unknown) {
  const name = error instanceof DOMException || error instanceof Error ? error.name : ""
  if (name === "NotAllowedError" || name === "SecurityError") {
    return "The browser blocked the microphone. Allow it using the icon in the address bar, then press Start Tuning again."
  }
  if (name === "NotFoundError") return "No microphone was found. Plug one in, then try again."
  if (name === "NotReadableError") return "The microphone is busy in another app. Close that app, then try again."
  return "The microphone couldn't start. Please try again."
}

type Reading = { midi: number; frequency: number } | null

const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.floor(sorted.length / 2)]
}

export function GuitarTuner() {
  const [listening, setListening] = useState(false)
  const [starting, setStarting] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const [mics, setMics] = useState<MediaDeviceInfo[]>([])
  const [micId, setMicId] = useState("")
  const [tuning, setTuning] = useState<Tuning>(() => TUNINGS.find((t) => t.id === recall(TUNING_KEY)) ?? TUNINGS[0])
  const [a4, setA4] = useState(() => {
    const saved = Number(recall(A4_KEY))
    return saved >= 430 && saved <= 450 ? saved : DEFAULT_A4
  })
  const [locked, setLocked] = useState<number | null>(null) // string index, or null for Auto
  const [reading, setReading] = useState<Reading>(null)

  const streamRef = useRef<MediaStream | null>(null)
  const contextRef = useRef<AudioContext | null>(null)
  const frameRef = useRef(0)
  const toneRef = useRef<{ stop: () => void } | null>(null)

  const stop = useCallback(() => {
    cancelAnimationFrame(frameRef.current)
    toneRef.current?.stop()
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    contextRef.current?.close().catch(() => {})
    contextRef.current = null
  }, [])

  // Let go of the microphone when the tuner closes
  useEffect(() => stop, [stop])

  const start = async (wantMic: string | null) => {
    setProblem(null)
    if (!navigator.mediaDevices?.getUserMedia) {
      setProblem("This browser can't use the microphone here. Use an up-to-date browser on a secure (https) page.")
      return
    }
    stop()
    setStarting(true)
    const ask = (mic: string | null) =>
      navigator.mediaDevices.getUserMedia({
        audio: {
          deviceId: mic ? { exact: mic } : undefined,
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      })
    let stream: MediaStream
    try {
      try {
        stream = await ask(wantMic)
      } catch (error) {
        const name = error instanceof DOMException ? error.name : ""
        if (!wantMic || (name !== "OverconstrainedError" && name !== "NotFoundError")) throw error
        stream = await ask(null) // the remembered microphone was unplugged
      }
    } catch (error) {
      setProblem(startProblem(error))
      setStarting(false)
      return
    }

    const context = new AudioContext()
    await context.resume().catch(() => {})
    const analyser = context.createAnalyser()
    analyser.fftSize = BUFFER_SIZE
    context.createMediaStreamSource(stream).connect(analyser) // two-input interfaces are mixed together here
    streamRef.current = stream
    contextRef.current = context

    const detector = PitchDetector.forFloat32Array(BUFFER_SIZE)
    detector.minVolumeDecibels = -45
    const samples = new Float32Array(BUFFER_SIZE)
    const recent: number[] = []
    let lastHeard = 0
    let lastShown = 0

    // About 60 times a second: read the sound, find the pitch, and update the screen up to 20 times a second
    const listen = (now: number) => {
      analyser.getFloatTimeDomainData(samples)
      const [frequency, clarity] = detector.findPitch(samples, context.sampleRate)
      if (clarity >= MIN_CLARITY && frequency >= MIN_FREQUENCY && frequency <= MAX_FREQUENCY) {
        recent.push(frequency)
        if (recent.length > 5) recent.shift()
        lastHeard = now
      } else if (now - lastHeard > 200) {
        recent.length = 0
      }
      if (now - lastShown > 50) {
        lastShown = now
        if (recent.length >= 3) {
          const steady = median(recent)
          setReading({ frequency: steady, midi: frequencyToMidi(steady, a4Ref.current) })
        } else if (now - lastHeard > HOLD_MS) {
          setReading(null)
        }
      }
      frameRef.current = requestAnimationFrame(listen)
    }
    frameRef.current = requestAnimationFrame(listen)

    const devices = await navigator.mediaDevices.enumerateDevices()
    const settings = stream.getAudioTracks()[0]?.getSettings()
    setMics(devices.filter((d) => d.kind === "audioinput"))
    setMicId(settings?.deviceId ?? "")
    if (settings?.deviceId) remember(MIC_KEY, settings.deviceId)
    setStarting(false)
    setListening(true)
  }

  // The listening loop reads A4 from a ref, so changing it doesn't restart the microphone
  const a4Ref = useRef(a4)
  useEffect(() => {
    a4Ref.current = a4
  }, [a4])

  const turnOff = () => {
    stop()
    setListening(false)
    setReading(null)
  }

  // A short reference note for a string, played on this device's speakers
  const playTone = (midi: number) => {
    toneRef.current?.stop()
    const context = contextRef.current ?? new AudioContext()
    const ownContext = !contextRef.current
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    oscillator.type = "triangle"
    oscillator.frequency.value = midiToFrequency(midi, a4)
    const t = context.currentTime
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(0.3, t + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.001, t + 2)
    oscillator.connect(gain).connect(context.destination)
    oscillator.start(t)
    oscillator.stop(t + 2)
    const done = () => {
      if (ownContext) context.close().catch(() => {})
    }
    oscillator.onended = done
    toneRef.current = {
      stop: () => {
        try {
          oscillator.stop()
        } catch {
          // already stopped
        }
      },
    }
  }

  // ---------- What to show ----------
  const flats = Boolean(tuning.flats)
  const target =
    reading === null ? null : locked !== null ? tuning.strings[locked] : tuning.strings[nearestString(reading.midi, tuning.strings)]
  const activeString = locked ?? (reading ? nearestString(reading.midi, tuning.strings) : null)
  // Against the chosen string when one is locked; otherwise against the nearest note (a chromatic tuner)
  const cents = reading === null ? null : Math.round((reading.midi - (locked !== null ? target! : Math.round(reading.midi))) * 100)
  const shownMidi = reading === null ? null : locked !== null ? target! : Math.round(reading.midi)
  const inTune = cents !== null && Math.abs(cents) <= IN_TUNE_CENTS
  const needle = cents === null ? 0 : Math.max(-50, Math.min(50, cents))
  const status =
    cents === null
      ? listening
        ? "Play a string"
        : ""
      : inTune
        ? "In tune"
        : cents < 0
          ? Math.abs(cents) > 50
            ? "Much too low: tune up"
            : `${Math.abs(cents)} cents flat: tune up`
          : cents > 50
            ? "Much too high: tune down"
            : `${cents} cents sharp: tune down`
  // Screen readers hear the note and whether to tune up or down, not every cent
  const spoken = cents === null ? "" : `${noteName(shownMidi!, flats)}. ${inTune ? "In tune" : cents < 0 ? "Tune up" : "Tune down"}.`

  const field = "h-11 w-full rounded-lg border border-stone-300 bg-white px-3 text-stone-800"

  return (
    <div className="flex flex-col gap-5">
      {/* Note and needle */}
      <div className="rounded-xl bg-stone-900 p-5 text-white">
        <div className="flex items-end justify-center gap-1">
          <span className={`font-secondary-display text-7xl font-semibold ${inTune ? "text-green-400" : "text-white"}`}>
            {shownMidi === null ? "–" : noteName(shownMidi, flats)}
          </span>
          {shownMidi !== null && <span className="mb-2 text-2xl text-stone-400">{noteOctave(shownMidi)}</span>}
        </div>
        <div className="relative mx-auto mt-4 h-10 max-w-md" aria-hidden="true">
          <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-stone-700" />
          <div className="absolute top-1/2 left-1/2 h-6 w-[10%] -translate-x-1/2 -translate-y-1/2 rounded bg-green-500/30" />
          {[-50, -25, 0, 25, 50].map((mark) => (
            <div key={mark} className="absolute top-1 h-8 w-px bg-stone-500" style={{ left: `${50 + mark}%` }} />
          ))}
          <div
            className={`absolute top-0 h-10 w-1.5 -translate-x-1/2 rounded-full transition-[left] duration-100 ${
              cents === null ? "bg-stone-600" : inTune ? "bg-green-400" : "bg-amber-400"
            }`}
            style={{ left: `${50 + needle}%` }}
          />
        </div>
        <div className="mx-auto mt-1 flex max-w-md justify-between text-xs text-stone-400" aria-hidden="true">
          <span>Flat</span>
          <span>In tune</span>
          <span>Sharp</span>
        </div>
        <p className={`mt-3 min-h-7 text-center text-lg ${inTune ? "text-green-400" : "text-stone-200"}`}>
          {status}
          {reading && <span className="ml-2 text-sm text-stone-400">{reading.frequency.toFixed(1)} Hz</span>}
        </p>
        <p className="sr-only" aria-live="polite">
          {spoken}
        </p>
      </div>

      {/* Strings */}
      <div>
        <div className="mb-2 flex items-center justify-between gap-3">
          <span className="font-medium">Strings</span>
          <button
            type="button"
            onClick={() => setLocked(null)}
            aria-pressed={locked === null}
            className={`h-9 cursor-pointer rounded-full border px-3 text-sm ${
              locked === null ? "border-blue-600 bg-blue-600 text-white" : "border-stone-300 bg-white text-stone-700"
            }`}
          >
            Auto
          </button>
        </div>
        <div className="grid grid-cols-6 gap-2">
          {tuning.strings.map((midi, index) => {
            const active = activeString === index
            return (
              <button
                key={index}
                type="button"
                onClick={() => {
                  setLocked(index)
                  playTone(midi)
                }}
                aria-pressed={locked === index}
                aria-label={`String ${6 - index}, ${noteName(midi, flats)}${noteOctave(midi)}. Lock on and play the note`}
                className={`flex h-14 cursor-pointer flex-col items-center justify-center rounded-lg border text-lg font-semibold transition-colors ${
                  locked === index
                    ? "border-blue-600 bg-blue-600 text-white"
                    : active
                      ? inTune
                        ? "border-green-600 bg-green-50 text-green-900"
                        : "border-amber-500 bg-amber-50 text-stone-900"
                      : "border-stone-300 bg-white text-stone-800 hover:bg-stone-50"
                }`}
              >
                {noteName(midi, flats)}
                <span className="text-xs font-normal opacity-75">{6 - index}</span>
              </button>
            )
          })}
        </div>
        <p className="mt-2 text-sm text-stone-600">Tap a string to hear its note and lock the tuner onto it. Auto follows whatever you play.</p>
      </div>

      {/* Settings */}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium">Tuning</span>
          <select
            className={field}
            value={tuning.id}
            onChange={(e) => {
              const next = TUNINGS.find((t) => t.id === e.target.value) ?? TUNINGS[0]
              setTuning(next)
              remember(TUNING_KEY, next.id)
            }}
          >
            {TUNINGS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium">A4 reference (Hz)</span>
          <input
            type="number"
            min={430}
            max={450}
            step={1}
            value={a4}
            onChange={(e) => {
              const value = Number(e.target.value)
              if (value >= 430 && value <= 450) {
                setA4(value)
                remember(A4_KEY, String(value))
              }
            }}
            className={field}
          />
        </label>
        {listening && mics.length > 1 && (
          <label className="flex flex-col gap-1 text-sm sm:col-span-2">
            <span className="font-medium">Sound input (microphone or audio interface)</span>
            <select
              className={field}
              value={micId}
              onChange={(e) => {
                setMicId(e.target.value)
                void start(e.target.value)
              }}
            >
              {mics.map((d, i) => (
                <option key={d.deviceId || i} value={d.deviceId}>
                  {d.label || `Microphone ${i + 1}`}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {listening ? (
          <button
            type="button"
            onClick={turnOff}
            className="h-12 cursor-pointer rounded-lg border border-stone-300 bg-white px-5 text-lg text-stone-800 hover:bg-stone-50"
          >
            Stop Tuning
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void start(recall(MIC_KEY))}
            disabled={starting}
            className="h-12 cursor-pointer rounded-lg bg-blue-600 px-5 text-lg font-medium text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {starting ? "Starting…" : "Start Tuning"}
          </button>
        )}
        <span className="text-sm text-stone-600">The sound stays on your device. Nothing is recorded.</span>
      </div>

      {problem && (
        <p role="alert" className="text-red-700">
          {problem}
        </p>
      )}
    </div>
  )
}
