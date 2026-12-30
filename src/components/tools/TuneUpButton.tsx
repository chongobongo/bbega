"use client"

// Tune Up Button - opens the guitar tuner in a panel, on lesson pages
// src\components\tools\TuneUpButton.tsx
//
// The tuner only exists while the panel is open, so the microphone is never on in the background.

import { useRef, useState } from "react"
import { GuitarTuner } from "./GuitarTuner"

export function TuneUpButton({ className = "" }: { className?: string }) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)

  const show = () => {
    setOpen(true)
    dialogRef.current?.showModal()
  }
  const hide = () => dialogRef.current?.close()

  return (
    <>
      <button
        type="button"
        onClick={show}
        className={`inline-flex h-11 cursor-pointer items-center gap-2 rounded-lg border border-stone-300 bg-white px-4 text-stone-800 shadow-sm transition-colors hover:bg-stone-50 ${className}`}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 3v12" strokeLinecap="round" />
          <circle cx="12" cy="18" r="3" />
          <path d="M5 8l2 2M19 8l-2 2M3 13h2M19 13h2" strokeLinecap="round" />
        </svg>
        Tune Up
      </button>

      <dialog
        ref={dialogRef}
        onClose={() => setOpen(false)}
        aria-labelledby="tuner-title"
        className="m-auto w-[min(36rem,calc(100vw-1.5rem))] rounded-2xl bg-stone-50 p-0 text-stone-900 shadow-2xl backdrop:bg-black/60"
      >
        <div className="max-h-[calc(100dvh-2rem)] overflow-y-auto p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 id="tuner-title" className="font-secondary-display text-3xl">
              Tune Up
            </h2>
            <button
              type="button"
              onClick={hide}
              className="h-10 cursor-pointer rounded-lg border border-stone-300 bg-white px-3 text-stone-800 hover:bg-stone-50"
            >
              Close
            </button>
          </div>
          {open && <GuitarTuner />}
        </div>
      </dialog>
    </>
  )
}
