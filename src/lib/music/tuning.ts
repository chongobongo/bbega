// Tuning maths - notes, frequencies, cents, and guitar tunings
// src\lib\music\tuning.ts
//
// Plain functions shared by the tuner. MIDI note numbers are used inside: A4 = 69, and each
// semitone is one number. A cent is a hundredth of a semitone.

const SHARP_NAMES = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"]
const FLAT_NAMES = ["C", "D♭", "D", "E♭", "E", "F", "G♭", "G", "A♭", "A", "B♭", "B"]

export const DEFAULT_A4 = 440

export function midiToFrequency(midi: number, a4 = DEFAULT_A4) {
  return a4 * 2 ** ((midi - 69) / 12)
}

// The exact (not rounded) MIDI number of a frequency, e.g. 69.12 is a bit sharp of A4
export function frequencyToMidi(frequency: number, a4 = DEFAULT_A4) {
  return 69 + 12 * Math.log2(frequency / a4)
}

export function noteName(midi: number, flats = false) {
  const index = ((Math.round(midi) % 12) + 12) % 12
  return (flats ? FLAT_NAMES : SHARP_NAMES)[index]
}

export function noteOctave(midi: number) {
  return Math.floor(Math.round(midi) / 12) - 1
}

export type Tuning = {
  id: string
  label: string
  strings: number[] // MIDI numbers, low (6th string) to high (1st string)
  flats?: boolean
}

// E2 = 40, A2 = 45, D3 = 50, G3 = 55, B3 = 59, E4 = 64
export const TUNINGS: Tuning[] = [
  { id: "standard", label: "Standard (E A D G B E)", strings: [40, 45, 50, 55, 59, 64] },
  { id: "drop-d", label: "Drop D (D A D G B E)", strings: [38, 45, 50, 55, 59, 64] },
  { id: "half-down", label: "Half step down (E♭ A♭ D♭ G♭ B♭ E♭)", strings: [39, 44, 49, 54, 58, 63], flats: true },
  { id: "whole-down", label: "Whole step down (D G C F A D)", strings: [38, 43, 48, 53, 57, 62] },
  { id: "drop-c", label: "Drop C (C G C F A D)", strings: [36, 43, 48, 53, 57, 62] },
  { id: "open-g", label: "Open G (D G D G B D)", strings: [38, 43, 50, 55, 59, 62] },
  { id: "dadgad", label: "DADGAD (D A D G A D)", strings: [38, 45, 50, 55, 57, 62] },
]

// The string whose note is closest to what's being played
export function nearestString(midi: number, strings: number[]) {
  let best = 0
  for (let i = 1; i < strings.length; i++) {
    if (Math.abs(strings[i] - midi) < Math.abs(strings[best] - midi)) best = i
  }
  return best
}
