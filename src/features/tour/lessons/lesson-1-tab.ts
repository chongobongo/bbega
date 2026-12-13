// Lesson 1 - sample tablature in alphaTex (alphaTab's plain-text tab format)
// src\features\tour\lessons\lesson-1-tab.ts
//
// Notes are written fret.string, with string 6 = low E and string 1 = high E.
// ":8" = eighth notes, ":4" = quarter notes, ":2" = half notes, "r" = rest, "|" = end of bar,
// "(0.6 2.5 2.4)" = notes played together as a chord.
//
// This is a placeholder riff (E minor pentatonic up and down, ending on an E5 power chord).
// Replace it with Bill's tab, or point the TabViewer at a Guitar Pro / MusicXML file instead.

export const lesson1Tab = String.raw`
\title "E Minor Pentatonic Riff"
\subtitle "Lesson Example"
\tempo 90
:8 0.6 3.6 0.5 2.5 0.4 2.4 0.3 2.3 |
0.2 3.2 0.1 3.1 :4 0.1 0.2 |
:8 2.3 0.3 2.4 0.4 2.5 0.5 3.6 0.6 |
:2 (0.6 2.5 2.4) :2 r
`
