"use client"

// Lesson Editor - where Bill builds a lesson in the Lesson Maker
// src\components\lessons\LessonEditor.tsx
//
// Autosaves a few seconds after each change, warns before leaving with unsaved work,
// and asks before replacing a lesson that already has the same number.

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useCallback, useEffect, useRef, useState, useTransition } from "react"
import {
  deleteAction,
  discardDraftAction,
  publishAction,
  republishAction,
  saveDraftAction,
  unpublishAction,
} from "@/app/(protected)/admin/lessons/actions"
import { Markdown } from "@/components/content/Markdown"
import { TabViewer } from "@/components/media/TabViewer"
import { LEVEL_LABELS, LEVELS, type SkillLevel } from "@/lib/auth/roles"
import { parseLessonNumber } from "@/lib/lessons/numbering"
import type { LessonStatus } from "@/db/schema/enums"
import type { VideoInfo } from "@/lib/video/types"
import { StatusBadge } from "./StatusBadge"
import { VideoSlotEditor } from "./VideoSlotEditor"

const AUTOSAVE_DELAY_MS = 3000

export type EditorVideo = {
  key: string
  id?: string
  kind: "main" | "extra"
  title: string
  tabTex: string
  coverTimeSeconds: number | null
}

export type EditorState = {
  level: SkillLevel
  numberText: string
  title: string
  description: string
  notes: string
  tabTex: string
  videos: EditorVideo[]
}

type LessonEditorProps = {
  lessonId: string
  status: LessonStatus
  hasDraft: boolean
  initial: EditorState
  videoConfigured: boolean
  initialMedia: Record<string, VideoInfo> // by video id
}

type SaveState = "saved" | "unsaved" | "saving" | "error"

const inputClass =
  "mt-1 block w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-base text-stone-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/30 focus:outline-none"
const labelClass = "block text-sm font-medium text-stone-800"
const cardClass = "rounded-lg border border-stone-200 bg-white p-5 shadow-sm"
const secondaryButton =
  "h-11 cursor-pointer rounded-lg border border-stone-300 bg-white px-4 text-stone-800 hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-50"
const primaryButton =
  "h-11 cursor-pointer rounded-lg bg-blue-600 px-5 text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"

let keyCounter = 0
const newKey = () => `new-${Date.now()}-${keyCounter++}`

export function LessonEditor({ lessonId, status, hasDraft, initial, videoConfigured, initialMedia }: LessonEditorProps) {
  const router = useRouter()
  const [state, setState] = useState<EditorState>(initial)
  // Upload and processing status of each video, by editor key. Kept apart from the form,
  // because it's saved by the upload itself, not by Save Draft.
  const [media, setMedia] = useState<Record<string, VideoInfo>>(initialMedia)
  const [savedJson, setSavedJson] = useState(() => JSON.stringify(initial))
  const [saveState, setSaveState] = useState<SaveState>("saved")
  const [savedAt, setSavedAt] = useState<string | null>(null)
  const [message, setMessage] = useState<{ kind: "error" | "success"; text: string } | null>(null)
  const [showNotesPreview, setShowNotesPreview] = useState(false)
  const [tabPreview, setTabPreview] = useState<string | null>(null)
  const [conflict, setConflict] = useState<string | null>(null)
  const [busy, startTransition] = useTransition()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const savingRef = useRef(false)
  // Whether a draft exists on the server. Starts from the page, then follows saves and publishes.
  const [draftExists, setDraftExists] = useState(hasDraft)
  const [lastHasDraft, setLastHasDraft] = useState(hasDraft)
  if (hasDraft !== lastHasDraft) {
    // The page reloaded with fresh data (e.g. after publishing): follow it
    setLastHasDraft(hasDraft)
    setDraftExists(hasDraft)
  }

  const dirty = JSON.stringify(state) !== savedJson
  const parsedNumber = state.numberText.trim() ? parseLessonNumber(state.numberText) : null
  const numberInvalid = state.numberText.trim() !== "" && parsedNumber === null

  const update = <K extends keyof EditorState>(key: K, value: EditorState[K]) => setState((s) => ({ ...s, [key]: value }))

  // ---------- Saving --------------------------------------------------------

  // Returns each video's saved id by editor key, or null if the save didn't happen
  const save = useCallback(async (): Promise<Map<string, string> | null> => {
    if (savingRef.current) return null
    if (numberInvalid) {
      setSaveState("error")
      setMessage({ kind: "error", text: "Lesson numbers look like 5 or 5.10." })
      return null
    }
    savingRef.current = true
    setSaveState("saving")
    const snapshot = state
    const result = await saveDraftAction(lessonId, {
      level: snapshot.level,
      number: parsedNumber?.number ?? null,
      part: parsedNumber?.part ?? 0,
      title: snapshot.title,
      description: snapshot.description,
      notes: snapshot.notes,
      tabTex: snapshot.tabTex || null,
      videos: snapshot.videos.map((v) => ({
        id: v.id,
        kind: v.kind,
        title: v.title,
        tabTex: v.tabTex || null,
        coverTimeSeconds: v.coverTimeSeconds,
      })),
    })
    savingRef.current = false

    if (!result.ok) {
      setSaveState("error")
      setMessage({ kind: "error", text: result.error })
      return null
    }

    // The server returns videos in the order sent; remember their ids so the next save updates them
    const idsByKey = new Map(snapshot.videos.map((v, i) => [v.key, result.videos[i]?.id]))
    const withIds = (s: EditorState) => ({ ...s, videos: s.videos.map((v) => ({ ...v, id: idsByKey.get(v.key) ?? v.id })) })
    setState((current) => withIds(current))
    setSavedJson(JSON.stringify(withIds(snapshot)))
    setSavedAt(result.savedAt)
    setDraftExists(true)
    setSaveState("saved")
    setMessage(null)
    return new Map([...idsByKey].filter((entry): entry is [string, string] => !!entry[1]))
  }, [lessonId, numberInvalid, parsedNumber, state])

  // Before an upload: make sure this video slot exists in the saved draft and return its id
  const ensureVideoSaved = async (key: string): Promise<string | null> => {
    const video = state.videos.find((v) => v.key === key)
    const needsSave = dirty || (status !== "draft" && !draftExists) || !video?.id
    if (!needsSave) return video?.id ?? null
    for (let attempt = 0; attempt < 5; attempt++) {
      const ids = await save()
      if (ids) return ids.get(key) ?? null
      await new Promise((resolve) => setTimeout(resolve, 800)) // another save was running
    }
    return null
  }

  const setMediaFor = useCallback((key: string) => (info: VideoInfo) => setMedia((m) => ({ ...m, [key]: info })), [])

  // Autosave a few seconds after the last change
  useEffect(() => {
    if (!dirty) return
    const timer = setTimeout(() => void save(), AUTOSAVE_DELAY_MS)
    return () => clearTimeout(timer)
  }, [dirty, save])

  // Warn before leaving with unsaved changes: closing the tab, reloading, or clicking a link
  useEffect(() => {
    const unsaved = dirty || saveState === "saving"
    if (!unsaved) return
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault()
    const onClick = (e: MouseEvent) => {
      const link = (e.target as HTMLElement | null)?.closest("a[href]")
      if (!link || link.getAttribute("target") === "_blank") return
      if (!window.confirm("You have unsaved changes. Leave this page anyway?")) {
        e.preventDefault()
        e.stopPropagation()
      }
    }
    window.addEventListener("beforeunload", onBeforeUnload)
    document.addEventListener("click", onClick, true)
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload)
      document.removeEventListener("click", onClick, true)
    }
  }, [dirty, saveState])

  // ---------- Publishing and other actions ----------------------------------

  const runAction = (work: () => Promise<{ ok: boolean; error?: string } | void>, success?: string) => {
    setMessage(null)
    startTransition(async () => {
      const result = await work()
      if (result && !result.ok) setMessage({ kind: "error", text: result.error ?? "Something went wrong." })
      else if (success) setMessage({ kind: "success", text: success })
    })
  }

  const publish = (replace: boolean) =>
    runAction(async () => {
      if (dirty && !(await save())) return
      const response = await publishAction(lessonId, replace)
      if (!response.ok) return response
      if (response.result.status === "conflict") {
        setConflict(response.result.existing.label)
        dialogRef.current?.showModal()
        return
      }
      dialogRef.current?.close()
      setConflict(null)
      setDraftExists(false)
      setMessage({ kind: "success", text: "Published! It's now in the level's Lesson List." })
    })

  const unpublish = () => {
    const note = window.prompt("Unpublish this lesson? Students won't see it until you republish.\n\nOptional note for admins (why it's hidden):", "")
    if (note === null) return
    runAction(() => unpublishAction(lessonId, note), "Unpublished. Its number stays reserved.")
  }

  const discard = () => {
    if (!window.confirm("Discard all draft changes and go back to the published version?")) return
    runAction(async () => {
      const result = await discardDraftAction(lessonId)
      if (result.ok) window.location.reload()
      return result
    })
  }

  const deleteDraft = () => {
    if (!window.confirm("Delete this draft lesson permanently? This can't be undone.")) return
    runAction(async () => {
      const result = await deleteAction(lessonId)
      if (result.ok) {
        setSavedJson(JSON.stringify(state)) // nothing left to save
        router.push("/admin/lessons")
      }
      return result
    })
  }

  // ---------- Videos ----------------------------------------------------------

  const setVideo = (key: string, patch: Partial<EditorVideo>) =>
    update("videos", state.videos.map((v) => (v.key === key ? { ...v, ...patch } : v)))
  const addExtraVideo = () =>
    update("videos", [...state.videos, { key: newKey(), kind: "extra", title: "", tabTex: "", coverTimeSeconds: null }])
  const removeVideo = (key: string) => update("videos", state.videos.filter((v) => v.key !== key))
  const moveVideo = (key: string, direction: -1 | 1) => {
    const list = [...state.videos]
    const i = list.findIndex((v) => v.key === key)
    const j = i + direction
    if (j < 1 || j >= list.length) return // the main video always stays first
    ;[list[i], list[j]] = [list[j], list[i]]
    update("videos", list)
  }

  const mainVideo = state.videos.find((v) => v.kind === "main")
  const extraVideos = state.videos.filter((v) => v.kind === "extra")

  const shownState: SaveState = saveState === "saving" || saveState === "error" ? saveState : dirty ? "unsaved" : "saved"
  const saveLabel =
    shownState === "saving"
      ? "Saving…"
      : shownState === "error"
        ? "Not saved"
        : shownState === "unsaved"
          ? "Unsaved changes"
          : savedAt
            ? `Saved ${new Date(savedAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`
            : "All changes saved"

  if (status === "repository") {
    return (
      <p className="mt-8 text-lg text-stone-700">
        This lesson is in the <Link href="/admin/lessons/repository" className="text-blue-700 underline">Repository</Link>. Restore it there
        to edit it.
      </p>
    )
  }

  return (
    <div className="mt-6 flex flex-col gap-6">
      {/* Status and actions - stays at the top while scrolling */}
      <div className="sticky top-16 z-40 flex flex-col gap-3 rounded-lg border border-stone-200 bg-white/95 p-4 shadow-sm backdrop-blur lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <StatusBadge status={status} hasDraft={status !== "draft" && (draftExists || dirty)} />
          <span role="status" className={`text-sm ${shownState === "error" ? "text-red-700" : "text-stone-600"}`}>
            {saveLabel}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => void save()} disabled={!dirty || shownState === "saving"} className={secondaryButton}>
            Save Draft
          </button>
          <Link href={`/admin/lessons/${lessonId}/preview`} className={`${secondaryButton} flex items-center`}>
            Preview
          </Link>
          {status === "unpublished" && (
            <button type="button" onClick={() => runAction(() => republishAction(lessonId), "Republished.")} disabled={busy} className={secondaryButton}>
              Republish
            </button>
          )}
          {status !== "draft" && draftExists && (
            <button type="button" onClick={discard} disabled={busy} className={secondaryButton}>
              Discard Changes
            </button>
          )}
          {status === "published" && (
            <button type="button" onClick={unpublish} disabled={busy} className={secondaryButton}>
              Unpublish
            </button>
          )}
          {status === "draft" && (
            <button type="button" onClick={deleteDraft} disabled={busy} className={`${secondaryButton} text-red-700`}>
              Delete Draft
            </button>
          )}
          <button
            type="button"
            onClick={() => publish(false)}
            disabled={busy || (status !== "draft" && !draftExists && !dirty)}
            className={primaryButton}
          >
            {status === "draft" ? "Publish" : "Publish Changes"}
          </button>
        </div>
      </div>

      {message && (
        <p
          role={message.kind === "error" ? "alert" : "status"}
          className={`rounded-lg border p-3 text-sm ${message.kind === "error" ? "border-red-200 bg-red-50 text-red-800" : "border-green-200 bg-green-50 text-green-800"}`}
        >
          {message.text}
        </p>
      )}

      {/* Basics */}
      <section className={cardClass} aria-labelledby="basics">
        <h2 id="basics" className="text-xl font-semibold">Basics</h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-[1fr_10rem]">
          <label className={labelClass}>
            Level
            <select value={state.level} onChange={(e) => update("level", e.target.value as SkillLevel)} className={inputClass}>
              {LEVELS.map((l) => (
                <option key={l} value={l}>{LEVEL_LABELS[l]}</option>
              ))}
            </select>
          </label>
          <label className={labelClass}>
            Lesson number
            <input
              value={state.numberText}
              onChange={(e) => update("numberText", e.target.value)}
              placeholder="5 or 5.10"
              inputMode="decimal"
              aria-invalid={numberInvalid}
              className={`${inputClass} ${numberInvalid ? "border-red-400" : ""}`}
            />
            {numberInvalid && <span className="mt-1 block text-sm text-red-700">Use a number like 5 or 5.10</span>}
          </label>
        </div>
        <label className={`${labelClass} mt-4`}>
          Title
          <input value={state.title} onChange={(e) => update("title", e.target.value)} maxLength={200} className={inputClass} />
        </label>
        <label className={`${labelClass} mt-4`}>
          Short description <span className="font-normal text-stone-500">(shown in the Lesson List)</span>
          <textarea value={state.description} onChange={(e) => update("description", e.target.value)} rows={2} className={inputClass} />
        </label>
      </section>

      {/* Main video and cover */}
      <section className={cardClass} aria-labelledby="main-video">
        <h2 id="main-video" className="text-xl font-semibold">Main Video</h2>
        {mainVideo && (
          <VideoSlotEditor
            lessonId={lessonId}
            title={state.title || "Main video"}
            videoId={mainVideo.id}
            info={media[mainVideo.key]}
            coverTimeSeconds={mainVideo.coverTimeSeconds}
            configured={videoConfigured}
            ensureSaved={() => ensureVideoSaved(mainVideo.key)}
            onInfo={setMediaFor(mainVideo.key)}
            onCoverTime={(seconds) => setVideo(mainVideo.key, { coverTimeSeconds: seconds })}
          />
        )}
      </section>

      {/* Tablature */}
      <section className={cardClass} aria-labelledby="tab">
        <h2 id="tab" className="text-xl font-semibold">Tablature</h2>
        <p className="mt-1 text-sm text-stone-600">
          Written in alphaTex: fret.string, string 6 = low E. Example: <code className="rounded bg-stone-100 px-1">:8 0.6 3.6 0.5 2.5</code>.
          Uploading Guitar Pro or MusicXML files comes next.
        </p>
        <textarea
          value={state.tabTex}
          onChange={(e) => update("tabTex", e.target.value)}
          rows={6}
          spellCheck={false}
          className={`${inputClass} font-mono text-sm`}
        />
        <div className="mt-3 flex gap-2">
          <button type="button" onClick={() => setTabPreview(state.tabTex)} disabled={!state.tabTex.trim()} className={secondaryButton}>
            {tabPreview === null ? "Preview Tab" : "Refresh Preview"}
          </button>
          {tabPreview !== null && (
            <button type="button" onClick={() => setTabPreview(null)} className={secondaryButton}>
              Hide Preview
            </button>
          )}
        </div>
        {tabPreview && <TabViewer key={tabPreview} tex={tabPreview} showNotation={false} className="mt-4" />}
      </section>

      {/* Notes */}
      <section className={cardClass} aria-labelledby="notes">
        <div className="flex items-center justify-between gap-3">
          <h2 id="notes" className="text-xl font-semibold">Lesson Notes</h2>
          <button type="button" onClick={() => setShowNotesPreview((v) => !v)} className={secondaryButton}>
            {showNotesPreview ? "Edit" : "Preview"}
          </button>
        </div>
        {showNotesPreview ? (
          <div className="mt-4 rounded-lg border border-stone-200 p-4">
            {state.notes.trim() ? <Markdown>{state.notes}</Markdown> : <p className="text-stone-500">Nothing written yet.</p>}
          </div>
        ) : (
          <>
            <p className="mt-1 text-sm text-stone-600">
              Formatting: <code>## Heading</code>, <code>**bold**</code>, <code>- list item</code>, <code>[link text](https://...)</code>
            </p>
            <textarea value={state.notes} onChange={(e) => update("notes", e.target.value)} rows={10} className={inputClass} />
          </>
        )}
      </section>

      {/* Extra videos */}
      <section className={cardClass} aria-labelledby="extras">
        <div className="flex items-center justify-between gap-3">
          <h2 id="extras" className="text-xl font-semibold">Extra Videos</h2>
          <button type="button" onClick={addExtraVideo} className={secondaryButton}>
            Add Extra Video
          </button>
        </div>
        {extraVideos.length === 0 && <p className="mt-3 text-stone-600">No extra videos yet.</p>}
        <ol className="mt-4 flex flex-col gap-4">
          {extraVideos.map((video, i) => (
            <li key={video.key} className="rounded-lg border border-stone-200 p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <label className={`${labelClass} flex-1`}>
                  Title
                  <input value={video.title} onChange={(e) => setVideo(video.key, { title: e.target.value })} className={inputClass} />
                </label>
                <div className="flex gap-2">
                  <button type="button" onClick={() => moveVideo(video.key, -1)} disabled={i === 0} aria-label="Move up" className={secondaryButton}>
                    &uarr;
                  </button>
                  <button
                    type="button"
                    onClick={() => moveVideo(video.key, 1)}
                    disabled={i === extraVideos.length - 1}
                    aria-label="Move down"
                    className={secondaryButton}
                  >
                    &darr;
                  </button>
                  <button type="button" onClick={() => removeVideo(video.key)} className={`${secondaryButton} text-red-700`}>
                    Remove
                  </button>
                </div>
              </div>
              <VideoSlotEditor
                lessonId={lessonId}
                title={video.title || "Extra video"}
                videoId={video.id}
                info={media[video.key]}
                coverTimeSeconds={video.coverTimeSeconds}
                configured={videoConfigured}
                ensureSaved={() => ensureVideoSaved(video.key)}
                onInfo={setMediaFor(video.key)}
                onCoverTime={(seconds) => setVideo(video.key, { coverTimeSeconds: seconds })}
              />
              <label className={`${labelClass} mt-3`}>
                Tablature for this video <span className="font-normal text-stone-500">(optional, alphaTex)</span>
                <textarea
                  value={video.tabTex}
                  onChange={(e) => setVideo(video.key, { tabTex: e.target.value })}
                  rows={3}
                  spellCheck={false}
                  className={`${inputClass} font-mono text-sm`}
                />
              </label>
            </li>
          ))}
        </ol>
      </section>

      {/* "This lesson already exists" */}
      <dialog
        ref={dialogRef}
        aria-labelledby="conflict-title"
        className="m-auto w-[min(32rem,calc(100%-2rem))] rounded-lg p-6 shadow-xl backdrop:bg-black/50"
        onClose={() => setConflict(null)}
      >
        <h2 id="conflict-title" className="text-xl font-semibold">This lesson already exists</h2>
        <p className="mt-3 text-stone-700">
          <strong>{conflict}</strong> is already at this number. Replace it? The current lesson will move to the
          Repository, where you can restore it later. Students keep their progress.
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={() => dialogRef.current?.close()} className={secondaryButton}>
            Cancel
          </button>
          <button type="button" onClick={() => publish(true)} disabled={busy} className={primaryButton}>
            Replace
          </button>
        </div>
      </dialog>
    </div>
  )
}
