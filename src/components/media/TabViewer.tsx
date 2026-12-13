"use client"

// Tab Viewer - interactive guitar tablature with playback, powered by alphaTab
// src\components\media\TabViewer.tsx
//
// Pass either:
//   tex  - tab written in alphaTex (alphaTab's plain-text format), or
//   file - path to a Guitar Pro (.gp, .gp5 ...) or MusicXML file in /public, e.g. "/tabs/lesson-1.gp"
//
// alphaTab's runtime files are served from /public/alphatab (copied there by scripts/copy-alphatab.mjs).

import * as alphaTab from "@coderline/alphatab"
import { useEffect, useRef, useState } from "react"

type TabViewerProps = {
  tex?: string
  file?: string
  title?: string            // describes the tab for screen readers
  showNotation?: boolean    // true: standard notation above the tab. false: tab only
  className?: string
}

const speeds = [0.5, 0.75, 1]

export function TabViewer({ tex, file, title = "Guitar tablature", showNotation = true, className = "" }: TabViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const apiRef = useRef<alphaTab.AlphaTabApi | null>(null)

  const [rendering, setRendering] = useState(true)
  const [playerReady, setPlayerReady] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [metronome, setMetronome] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Create alphaTab when the component appears on screen, and clean it up when it leaves
  useEffect(() => {
    const element = containerRef.current
    if (!element) return

    const api = new alphaTab.AlphaTabApi(element, {
      core: {
        file: file ?? null,
        fontDirectory: "/alphatab/font/",
        scriptFile: "/alphatab/alphaTab.mjs", // needed for the audio worklet under Turbopack
      },
      display: {
        staveProfile: showNotation ? "Default" : "Tab",
        // Slightly smaller music on phones so more fits on each line
        scale: window.innerWidth < 640 ? 0.8 : 1,
      },
      player: {
        playerMode: "EnabledSynthesizer",
        soundFont: "/alphatab/soundfont/sonivox.sf2",
        scrollElement: "html,body",
      },
    })
    apiRef.current = api

    const unsubscribe = [
      api.renderStarted.on(() => setRendering(true)),
      api.renderFinished.on(() => setRendering(false)),
      api.playerReady.on(() => setPlayerReady(true)),
      api.playerStateChanged.on((e) => setPlaying(e.state === alphaTab.synth.PlayerState.Playing)),
      api.error.on((e) => {
        console.error(e)
        setError("The tab could not be loaded.")
        setRendering(false)
      }),
    ]

    if (!file && tex) api.tex(tex)

    return () => {
      unsubscribe.forEach((off) => off())
      api.destroy()
      apiRef.current = null
      setPlayerReady(false)
      setPlaying(false)
    }
  }, [tex, file, showNotation])

  const changeSpeed = (value: number) => {
    setSpeed(value)
    if (apiRef.current) apiRef.current.playbackSpeed = value
  }

  const toggleMetronome = () => {
    const on = !metronome
    setMetronome(on)
    if (apiRef.current) apiRef.current.metronomeVolume = on ? 1 : 0
  }

  const buttonBase =
    "flex h-11 items-center justify-center rounded-lg px-4 text-base transition-colors disabled:cursor-not-allowed disabled:opacity-50"

  return (
    <section aria-label={title} className={`overflow-hidden rounded-lg border border-stone-200 bg-white shadow-sm ${className}`}>
      {/* Player controls - wrap onto two rows on narrow phones */}
      <div className="flex flex-wrap items-center gap-2 border-b border-stone-200 bg-stone-50 p-3">
        <button
          type="button"
          onClick={() => apiRef.current?.playPause()}
          disabled={!playerReady}
          className={`${buttonBase} min-w-24 bg-blue-600 text-white hover:bg-blue-700`}
        >
          {playing ? "Pause" : "Play"}
        </button>
        <button
          type="button"
          onClick={() => apiRef.current?.stop()}
          disabled={!playerReady}
          className={`${buttonBase} border border-stone-300 bg-white text-stone-800 hover:bg-stone-100`}
        >
          Stop
        </button>

        <div role="group" aria-label="Playback speed" className="flex overflow-hidden rounded-lg border border-stone-300">
          {speeds.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => changeSpeed(s)}
              aria-pressed={speed === s}
              className={`h-11 px-3 text-base transition-colors ${
                speed === s ? "bg-stone-800 text-white" : "bg-white text-stone-800 hover:bg-stone-100"
              }`}
            >
              {Math.round(s * 100)}%
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={toggleMetronome}
          aria-pressed={metronome}
          className={`${buttonBase} border ${
            metronome ? "border-stone-800 bg-stone-800 text-white" : "border-stone-300 bg-white text-stone-800 hover:bg-stone-100"
          }`}
        >
          Metronome
        </button>

        {!playerReady && !error && <span className="text-sm text-stone-500">Loading sounds…</span>}
      </div>

      {/* The tab itself. alphaTab fills this element and re-flows it to fit the screen width. */}
      <div className="relative min-h-48 p-2 sm:p-4">
        {rendering && !error && (
          <p className="absolute inset-0 flex items-center justify-center text-stone-500">Loading tab…</p>
        )}
        {error && <p className="p-4 text-red-700">{error}</p>}
        <div ref={containerRef} />
      </div>
    </section>
  )
}
