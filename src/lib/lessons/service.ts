// Lesson service - the rules for creating, drafting, publishing, replacing and deleting lessons
// src\lib\lessons\service.ts
//
// Server-only. Every function takes a database transaction from withRls(), so it runs as the
// signed-in user and the database's security rules still apply (only admins can change lessons).
// The Server Actions in src/app/(protected)/admin/lessons/actions.ts call these.

import "server-only"
import { and, asc, eq, inArray, ne, notInArray, sql } from "drizzle-orm"
import type { Transaction } from "@/db"
import type { CurrentUser } from "@/lib/auth/dal"
import { canOpenLesson } from "@/lib/auth/roles"
import {
  lessonHistory,
  lessonProgress,
  lessons,
  lessonVersions,
  lessonVideos,
  type Lesson,
  type LessonAction,
  type LessonVersion,
  type LessonVideo,
  type SkillLevel,
} from "@/db/schema"
import { compareLessonNumbers, lessonLabel } from "./numbering"

export class LessonError extends Error {}

// ---------- Shapes the editor sends and receives ---------------------------

export type VideoInput = {
  id?: string // missing for a video added since the last save
  kind: "main" | "extra"
  title: string
  tabTex: string | null
  coverTimeSeconds: number | null
}

export type DraftInput = {
  level: SkillLevel
  number: number | null
  part: number
  title: string
  description: string
  notes: string
  tabTex: string | null
  videos: VideoInput[] // in display order; exactly one "main"
}

export type EditableLesson = {
  lesson: Lesson
  version: LessonVersion // the draft if there is one, otherwise the published version
  videos: LessonVideo[]
  hasDraft: boolean
}

export type PublishResult =
  | { status: "published"; orphanAssetIds: string[] }
  | { status: "conflict"; existing: { id: string; label: string } }

// ---------- Helpers -----------------------------------------------------------

async function logHistory(tx: Transaction, lessonId: string, label: string, action: LessonAction, actorId: string, note?: string) {
  await tx.insert(lessonHistory).values({ lessonId, lessonLabel: label, action, actorId, note: note ?? null })
}

async function getLessonOrThrow(tx: Transaction, lessonId: string) {
  const [lesson] = await tx.select().from(lessons).where(eq(lessons.id, lessonId)).limit(1)
  if (!lesson) throw new LessonError("That lesson wasn't found.")
  return lesson
}

async function getVersion(tx: Transaction, versionId: string) {
  const [version] = await tx.select().from(lessonVersions).where(eq(lessonVersions.id, versionId)).limit(1)
  if (!version) throw new LessonError("That lesson's content wasn't found.")
  return version
}

function labelOf(lesson: Lesson, version?: LessonVersion | null) {
  return lessonLabel(
    lesson.level ?? version?.level ?? null,
    lesson.number ?? version?.number ?? null,
    lesson.number !== null ? lesson.part : (version?.part ?? 0),
    version?.title ?? "",
  )
}

// Of these stored videos, which are no longer used by any lesson version?
// Those can be deleted from the video service (after the database change is saved).
export async function unreferencedAssets(tx: Transaction, assetIds: (string | null)[]): Promise<string[]> {
  const ids = [...new Set(assetIds.filter((id): id is string => !!id))]
  if (ids.length === 0) return []
  const stillUsed = await tx
    .select({ id: lessonVideos.providerAssetId })
    .from(lessonVideos)
    .where(inArray(lessonVideos.providerAssetId, ids))
  const used = new Set(stillUsed.map((r) => r.id))
  return ids.filter((id) => !used.has(id))
}

async function assetIdsOfVersions(tx: Transaction, versionIds: (string | null)[]) {
  const ids = versionIds.filter((id): id is string => !!id)
  if (ids.length === 0) return []
  const rows = await tx.select({ id: lessonVideos.providerAssetId }).from(lessonVideos).where(inArray(lessonVideos.versionId, ids))
  return rows.map((r) => r.id)
}

// Students who completed the old lesson count as having completed its replacement
async function copyProgress(tx: Transaction, fromLessonId: string, toLessonId: string) {
  await tx.execute(sql`
    insert into public.lesson_progress (student_id, lesson_id, completed_at)
    select student_id, ${toLessonId}, completed_at from public.lesson_progress where lesson_id = ${fromLessonId}
    on conflict do nothing
  `)
}

// Copies a version and its videos, for starting a draft from the published lesson
async function copyVersion(tx: Transaction, source: LessonVersion) {
  const { id: _id, createdAt: _c, updatedAt: _u, ...fields } = source
  const [copy] = await tx.insert(lessonVersions).values(fields).returning()
  const videos = await tx.select().from(lessonVideos).where(eq(lessonVideos.versionId, source.id))
  if (videos.length) {
    await tx.insert(lessonVideos).values(
      videos.map(({ id: _vid, createdAt: _vc, updatedAt: _vu, versionId: _v, ...video }) => ({ ...video, versionId: copy.id })),
    )
  }
  return copy
}

// ---------- Create and read ---------------------------------------------------

export async function createLesson(tx: Transaction, actorId: string, level: SkillLevel = "beginner") {
  const [lesson] = await tx.insert(lessons).values({ createdBy: actorId }).returning()
  const [version] = await tx.insert(lessonVersions).values({ lessonId: lesson.id, level }).returning()
  await tx.insert(lessonVideos).values({ versionId: version.id, kind: "main", title: "Main video", position: 0 })
  await tx.update(lessons).set({ draftVersionId: version.id }).where(eq(lessons.id, lesson.id))
  await logHistory(tx, lesson.id, lessonLabel(level, null, 0, ""), "created", actorId)
  return lesson.id
}

export async function getEditableLesson(tx: Transaction, lessonId: string): Promise<EditableLesson | null> {
  const [lesson] = await tx.select().from(lessons).where(eq(lessons.id, lessonId)).limit(1)
  if (!lesson) return null
  const versionId = lesson.draftVersionId ?? lesson.publishedVersionId
  if (!versionId) return null
  const version = await getVersion(tx, versionId)
  const videos = await tx
    .select()
    .from(lessonVideos)
    .where(eq(lessonVideos.versionId, versionId))
    .orderBy(asc(lessonVideos.position))
  return { lesson, version, videos, hasDraft: lesson.draftVersionId !== null && lesson.publishedVersionId !== null }
}

// ---------- Save a draft --------------------------------------------------------

export async function saveDraft(tx: Transaction, lessonId: string, input: DraftInput) {
  const lesson = await getLessonOrThrow(tx, lessonId)
  if (lesson.status === "repository") throw new LessonError("Restore this lesson from the Repository before editing it.")
  if (input.videos.filter((v) => v.kind === "main").length !== 1) throw new LessonError("A lesson needs exactly one main video.")

  // Editing a published lesson starts a draft copy, so students keep seeing the published version
  let draftId = lesson.draftVersionId
  if (!draftId) {
    if (!lesson.publishedVersionId) throw new LessonError("That lesson has no content to edit.")
    const draft = await copyVersion(tx, await getVersion(tx, lesson.publishedVersionId))
    draftId = draft.id
    await tx.update(lessons).set({ draftVersionId: draftId, updatedAt: new Date() }).where(eq(lessons.id, lessonId))
  }

  await tx
    .update(lessonVersions)
    .set({
      level: input.level,
      number: input.number,
      part: input.part,
      title: input.title.trim(),
      description: input.description.trim(),
      notes: input.notes,
      tabTex: input.tabTex?.trim() ? input.tabTex : null,
      updatedAt: new Date(),
    })
    .where(eq(lessonVersions.id, draftId))

  // Videos: keep the ones still listed (matched by id), add new ones, remove the rest.
  // A draft copied from the published version has new ids, so match those by position instead.
  const existing = await tx.select().from(lessonVideos).where(eq(lessonVideos.versionId, draftId)).orderBy(asc(lessonVideos.position))
  const existingIds = new Set(existing.map((v) => v.id))
  const keptIds: string[] = []
  const saved: { id: string; kind: "main" | "extra"; title: string; tabTex: string | null }[] = []

  for (const [position, video] of input.videos.entries()) {
    const fields = {
      kind: video.kind,
      title: video.title.trim(),
      tabTex: video.tabTex?.trim() ? video.tabTex : null,
      coverTimeSeconds: video.coverTimeSeconds,
      position,
      updatedAt: new Date(),
    }
    const match =
      video.id && existingIds.has(video.id)
        ? video.id
        : video.id
          ? existing[input.videos.findIndex((v) => v.id === video.id)]?.id // copied draft: same order
          : undefined

    if (match && !keptIds.includes(match)) {
      await tx.update(lessonVideos).set(fields).where(eq(lessonVideos.id, match))
      keptIds.push(match)
      saved.push({ id: match, ...fields })
    } else {
      const [created] = await tx.insert(lessonVideos).values({ ...fields, versionId: draftId }).returning({ id: lessonVideos.id })
      keptIds.push(created.id)
      saved.push({ id: created.id, ...fields })
    }
  }

  const removed = existing.filter((v) => !keptIds.includes(v.id))
  await tx
    .delete(lessonVideos)
    .where(keptIds.length ? and(eq(lessonVideos.versionId, draftId), notInArray(lessonVideos.id, keptIds)) : eq(lessonVideos.versionId, draftId))

  return {
    savedAt: new Date().toISOString(),
    videos: saved.map(({ id, kind, title, tabTex }) => ({ id, kind, title, tabTex })),
    orphanAssetIds: await unreferencedAssets(tx, removed.map((v) => v.providerAssetId)),
  }
}

// ---------- Publish, replace, unpublish ----------------------------------------

export async function publishLesson(tx: Transaction, actorId: string, lessonId: string, replace: boolean): Promise<PublishResult> {
  const lesson = await getLessonOrThrow(tx, lessonId)
  if (lesson.status === "repository") throw new LessonError("Restore this lesson from the Repository instead.")
  if (!lesson.draftVersionId) throw new LessonError("There are no changes to publish.")

  const draft = await getVersion(tx, lesson.draftVersionId)
  if (!draft.title) throw new LessonError("Give the lesson a title before publishing.")
  if (draft.number === null) throw new LessonError("Give the lesson a number before publishing.")

  // Is another lesson already live (or reserved) at this level and number?
  const [existing] = await tx
    .select()
    .from(lessons)
    .where(
      and(
        eq(lessons.level, draft.level),
        eq(lessons.number, draft.number),
        eq(lessons.part, draft.part),
        inArray(lessons.status, ["published", "unpublished"]),
        ne(lessons.id, lessonId),
      ),
    )
    .limit(1)

  if (existing) {
    const existingVersion = existing.publishedVersionId ? await getVersion(tx, existing.publishedVersionId) : null
    const existingLabel = labelOf(existing, existingVersion)
    if (!replace) return { status: "conflict", existing: { id: existing.id, label: existingLabel } }

    // Replace: the old lesson goes to the Repository, keeping its number for a later swap back
    await tx.update(lessons).set({ status: "repository", updatedAt: new Date() }).where(eq(lessons.id, existing.id))
    await copyProgress(tx, existing.id, lessonId)
    await logHistory(tx, existing.id, existingLabel, "replaced", actorId, `Replaced by: ${draft.title}`)
  }

  const oldPublishedId = lesson.publishedVersionId
  await tx
    .update(lessons)
    .set({
      status: "published",
      level: draft.level,
      number: draft.number,
      part: draft.part,
      publishedVersionId: draft.id,
      draftVersionId: null,
      unpublishNote: null,
      publishedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(lessons.id, lessonId))

  // The previous published content is no longer needed (its videos' files are removed
  // from the video service once one is connected)
  let orphanAssetIds: string[] = []
  if (oldPublishedId && oldPublishedId !== draft.id) {
    const oldAssets = await assetIdsOfVersions(tx, [oldPublishedId])
    await tx.delete(lessonVersions).where(eq(lessonVersions.id, oldPublishedId))
    orphanAssetIds = await unreferencedAssets(tx, oldAssets)
  }

  await logHistory(tx, lessonId, lessonLabel(draft.level, draft.number, draft.part, draft.title), "published", actorId)
  return { status: "published", orphanAssetIds }
}

export async function unpublishLesson(tx: Transaction, actorId: string, lessonId: string, note: string | null) {
  const lesson = await getLessonOrThrow(tx, lessonId)
  if (lesson.status !== "published") throw new LessonError("Only a published lesson can be unpublished.")
  await tx
    .update(lessons)
    .set({ status: "unpublished", unpublishNote: note?.trim() || null, updatedAt: new Date() })
    .where(eq(lessons.id, lessonId))
  const version = lesson.publishedVersionId ? await getVersion(tx, lesson.publishedVersionId) : null
  await logHistory(tx, lessonId, labelOf(lesson, version), "unpublished", actorId, note?.trim() || undefined)
}

// Puts an unpublished lesson back as it was (its number was kept reserved)
export async function republishLesson(tx: Transaction, actorId: string, lessonId: string) {
  const lesson = await getLessonOrThrow(tx, lessonId)
  if (lesson.status !== "unpublished") throw new LessonError("Only an unpublished lesson can be republished.")
  await tx
    .update(lessons)
    .set({ status: "published", unpublishNote: null, updatedAt: new Date() })
    .where(eq(lessons.id, lessonId))
  const version = lesson.publishedVersionId ? await getVersion(tx, lesson.publishedVersionId) : null
  await logHistory(tx, lessonId, labelOf(lesson, version), "republished", actorId)
}

// Throws away unpublished edits to a published lesson
export async function discardDraft(tx: Transaction, actorId: string, lessonId: string) {
  const lesson = await getLessonOrThrow(tx, lessonId)
  if (!lesson.draftVersionId || !lesson.publishedVersionId) throw new LessonError("There are no draft changes to discard.")
  const draftId = lesson.draftVersionId
  const draftAssets = await assetIdsOfVersions(tx, [draftId])
  await tx.update(lessons).set({ draftVersionId: null, updatedAt: new Date() }).where(eq(lessons.id, lessonId))
  await tx.delete(lessonVersions).where(eq(lessonVersions.id, draftId))
  const version = await getVersion(tx, lesson.publishedVersionId)
  await logHistory(tx, lessonId, labelOf(lesson, version), "draft_discarded", actorId)
  return { orphanAssetIds: await unreferencedAssets(tx, draftAssets) }
}

// ---------- Repository -------------------------------------------------------------

// Swaps a Repository lesson back into its old place; whatever is there now goes to the Repository
export async function restoreLesson(tx: Transaction, actorId: string, lessonId: string) {
  const lesson = await getLessonOrThrow(tx, lessonId)
  if (lesson.status !== "repository") throw new LessonError("Only a Repository lesson can be restored.")
  if (!lesson.publishedVersionId || lesson.level === null || lesson.number === null) {
    throw new LessonError("This lesson was never published, so it has no place to return to.")
  }
  const version = await getVersion(tx, lesson.publishedVersionId)
  const label = labelOf(lesson, version)

  const [occupant] = await tx
    .select()
    .from(lessons)
    .where(
      and(
        eq(lessons.level, lesson.level),
        eq(lessons.number, lesson.number),
        eq(lessons.part, lesson.part ?? 0),
        inArray(lessons.status, ["published", "unpublished"]),
      ),
    )
    .limit(1)

  if (occupant) {
    const occupantVersion = occupant.publishedVersionId ? await getVersion(tx, occupant.publishedVersionId) : null
    await tx.update(lessons).set({ status: "repository", updatedAt: new Date() }).where(eq(lessons.id, occupant.id))
    await copyProgress(tx, occupant.id, lessonId)
    await logHistory(tx, occupant.id, labelOf(occupant, occupantVersion), "replaced", actorId, `Swapped out for: ${version.title}`)
  }

  await tx.update(lessons).set({ status: "published", unpublishNote: null, updatedAt: new Date() }).where(eq(lessons.id, lessonId))
  await logHistory(tx, lessonId, label, "restored", actorId)
}

// Permanent. Only for Repository lessons and drafts that were never published.
export async function deleteLesson(tx: Transaction, actorId: string, lessonId: string) {
  const lesson = await getLessonOrThrow(tx, lessonId)
  if (lesson.status !== "repository" && lesson.status !== "draft") {
    throw new LessonError("Only Repository lessons and unpublished drafts can be deleted. Unpublish or replace it first.")
  }
  const versionId = lesson.publishedVersionId ?? lesson.draftVersionId
  const version = versionId ? await getVersion(tx, versionId) : null
  // History stays after the lesson is gone; its lesson link is cleared automatically
  const allVersions = await tx.select({ id: lessonVersions.id }).from(lessonVersions).where(eq(lessonVersions.lessonId, lessonId))
  const assets = await assetIdsOfVersions(tx, allVersions.map((v) => v.id))
  await logHistory(tx, lessonId, labelOf(lesson, version), "deleted", actorId)
  await tx.delete(lessons).where(eq(lessons.id, lessonId)) // removes its versions and videos too
  return { orphanAssetIds: await unreferencedAssets(tx, assets) }
}

// ---------- Lists ------------------------------------------------------------------------

export type AdminLessonRow = {
  id: string
  status: Lesson["status"]
  level: SkillLevel
  number: number | null
  part: number
  title: string
  hasDraft: boolean
  unpublishNote: string | null
  updatedAt: Date
}

// Every lesson for the Lesson Maker. Drafts show where they'll go; published lessons where they are.
export async function listAdminLessons(tx: Transaction, statuses: Lesson["status"][]): Promise<AdminLessonRow[]> {
  const rows = await tx.select().from(lessons).where(inArray(lessons.status, statuses))
  const versionIds = rows.map((l) => l.draftVersionId ?? l.publishedVersionId).filter((id): id is string => !!id)
  const versions = versionIds.length ? await tx.select().from(lessonVersions).where(inArray(lessonVersions.id, versionIds)) : []
  const byId = new Map(versions.map((v) => [v.id, v]))

  return rows
    .map((l) => {
      const shown = byId.get(l.draftVersionId ?? l.publishedVersionId ?? "")
      const live = l.status !== "draft" && l.level !== null
      return {
        id: l.id,
        status: l.status,
        level: (live ? l.level : shown?.level) ?? "beginner",
        number: live ? l.number : (shown?.number ?? null),
        part: (live ? l.part : shown?.part) ?? 0,
        title: shown?.title ?? "",
        hasDraft: l.draftVersionId !== null && l.publishedVersionId !== null,
        unpublishNote: l.unpublishNote,
        updatedAt: l.updatedAt,
      }
    })
    .sort((a, b) =>
      a.number === null ? 1 : b.number === null ? -1 : compareLessonNumbers({ number: a.number, part: a.part }, { number: b.number, part: b.part }),
    )
}

export type StudentLessonRow = {
  id: string
  level: SkillLevel
  number: number
  part: number
  title: string
  description: string
  completed: boolean
  canOpen: boolean // Lesson 1 of each level is free; the rest need an active student membership
  playbackId: string | null // the main video, for the cover image only
  coverTimeSeconds: number | null
  durationSeconds: number | null
}

// Every published lesson, with whether this person can open it. Locked lessons are listed
// too (title, description, cover), so Free Members can see what joining opens. Reads
// public.lesson_catalog (migration 0009), which never returns notes, tab or playable links.
//
// A developer previewing another account type gets the locks that account would see.
export async function listStudentLessons(
  tx: Transaction,
  viewer: Pick<CurrentUser, "id" | "role" | "membershipStatus" | "preview">,
  level?: SkillLevel,
): Promise<StudentLessonRow[]> {
  const studentId = viewer.id
  const rows = await tx.execute<{
    id: string
    level: SkillLevel
    number: number
    part: number | null
    title: string
    description: string
    can_open: boolean
    playback_id: string | null
    cover_time_seconds: number | null
    duration_seconds: number | null
    completed: boolean
  }>(sql`
    select c.*, exists (
      select 1 from public.lesson_progress lp where lp.lesson_id = c.id and lp.student_id = ${studentId}
    ) as completed
    from public.lesson_catalog(${level ?? null}::public.skill_level) c
    order by c.level, c.number, c.part`)

  return rows.map((r) => ({
    id: r.id,
    level: r.level,
    number: r.number,
    part: r.part ?? 0,
    title: r.title,
    description: r.description,
    completed: r.completed,
    canOpen: viewer.preview ? canOpenLesson(viewer, { number: r.number, part: r.part ?? 0 }) : r.can_open,
    playbackId: r.playback_id,
    coverTimeSeconds: r.cover_time_seconds,
    durationSeconds: r.duration_seconds,
  }))
}

export type LessonPageData = {
  lesson: Lesson
  version: LessonVersion
  videos: LessonVideo[]
}

// One published lesson, for students (only returns it if the database lets them see it)
export async function getPublishedLesson(tx: Transaction, level: SkillLevel, number: number, part: number): Promise<LessonPageData | null> {
  const [lesson] = await tx
    .select()
    .from(lessons)
    .where(and(eq(lessons.level, level), eq(lessons.number, number), eq(lessons.part, part), eq(lessons.status, "published")))
    .limit(1)
  if (!lesson?.publishedVersionId) return null
  const version = await getVersion(tx, lesson.publishedVersionId)
  const videos = await tx.select().from(lessonVideos).where(eq(lessonVideos.versionId, version.id)).orderBy(asc(lessonVideos.position))
  return { lesson, version, videos }
}

export async function setLessonComplete(tx: Transaction, studentId: string, lessonId: string, complete: boolean) {
  if (complete) {
    await tx.insert(lessonProgress).values({ studentId, lessonId }).onConflictDoNothing()
  } else {
    await tx.delete(lessonProgress).where(and(eq(lessonProgress.studentId, studentId), eq(lessonProgress.lessonId, lessonId)))
  }
}

// ---------- Videos ------------------------------------------------------------------------

// Checks a video slot belongs to this lesson's draft (uploads always go into the draft,
// so students keep the published video until Bill publishes)
export async function getDraftVideo(tx: Transaction, lessonId: string, videoId: string) {
  const lesson = await getLessonOrThrow(tx, lessonId)
  if (!lesson.draftVersionId) throw new LessonError("Save the lesson first, then upload.")
  const [videoRow] = await tx
    .select()
    .from(lessonVideos)
    .where(and(eq(lessonVideos.id, videoId), eq(lessonVideos.versionId, lesson.draftVersionId)))
    .limit(1)
  if (!videoRow) throw new LessonError("Save the lesson first, then upload.")
  return videoRow
}

// A new upload has started for this slot. Returns the slot's previous video if nothing
// else uses it any more, so it can be deleted from the video service.
export type VideoSource = "recording" | "upload"

export async function recordUploadStarted(
  tx: Transaction,
  videoId: string,
  provider: string,
  uploadId: string,
  source: VideoSource = "upload",
) {
  const [before] = await tx.select().from(lessonVideos).where(eq(lessonVideos.id, videoId)).limit(1)
  await tx
    .update(lessonVideos)
    .set({
      provider,
      source,
      providerUploadId: uploadId,
      providerAssetId: null,
      playbackId: null,
      status: "uploading",
      errorMessage: null,
      durationSeconds: null,
      aspectRatio: null,
      coverTimeSeconds: null,
      updatedAt: new Date(),
    })
    .where(eq(lessonVideos.id, videoId))
  return { orphanAssetIds: await unreferencedAssets(tx, [before?.providerAssetId ?? null]) }
}

export type VideoUpdate =
  | { state: "uploading" }
  | { state: "processing"; assetId: string }
  | { state: "ready"; assetId: string; playbackId: string; durationSeconds: number | null; aspectRatio: string | null }
  | { state: "error"; message: string }

// Saves what the video service reports. Only touches rows still waiting on that upload or video,
// so a late message about a replaced upload can't overwrite the newer one.
export async function applyVideoUpdate(
  tx: Transaction,
  match: { uploadId?: string | null; assetId?: string | null },
  update: VideoUpdate,
) {
  const conditions = [
    match.uploadId ? eq(lessonVideos.providerUploadId, match.uploadId) : undefined,
    match.assetId ? eq(lessonVideos.providerAssetId, match.assetId) : undefined,
  ].filter((c) => c !== undefined)
  if (conditions.length === 0) return 0
  const matches = conditions.length === 1 ? conditions[0] : sql`(${conditions[0]} or ${conditions[1]})`
  // Status only moves forward: Mux can resend or reorder messages, and a stale one must never
  // knock a finished video back to "processing" or "error" (students would lose the video)
  const where =
    update.state === "ready"
      ? and(matches, inArray(lessonVideos.status, ["uploading", "processing", "error", "ready"]))
      : update.state === "processing"
        ? and(matches, inArray(lessonVideos.status, ["uploading", "processing"]))
        : and(matches, inArray(lessonVideos.status, ["uploading", "processing"]))

  const fields =
    update.state === "ready"
      ? {
          status: "ready" as const,
          providerAssetId: update.assetId,
          playbackId: update.playbackId,
          durationSeconds: update.durationSeconds,
          aspectRatio: update.aspectRatio,
          errorMessage: null,
        }
      : update.state === "processing"
        ? { status: "processing" as const, providerAssetId: update.assetId, errorMessage: null }
        : update.state === "error"
          ? { status: "error" as const, errorMessage: update.message }
          : { status: "uploading" as const }

  const updated = await tx.update(lessonVideos).set({ ...fields, updatedAt: new Date() }).where(where).returning({ id: lessonVideos.id })
  return updated.length
}

export async function getVideo(tx: Transaction, videoId: string) {
  const [videoRow] = await tx.select().from(lessonVideos).where(eq(lessonVideos.id, videoId)).limit(1)
  return videoRow ?? null
}

// Every main video's cover for a list of lessons (published versions), for lesson lists
export async function mainVideosForLessons(tx: Transaction, lessonIds: string[]) {
  if (lessonIds.length === 0) return []
  return tx
    .select({
      lessonId: lessons.id,
      playbackId: lessonVideos.playbackId,
      coverTimeSeconds: lessonVideos.coverTimeSeconds,
      durationSeconds: lessonVideos.durationSeconds,
    })
    .from(lessons)
    .innerJoin(lessonVideos, and(eq(lessonVideos.versionId, lessons.publishedVersionId), eq(lessonVideos.kind, "main")))
    .where(inArray(lessons.id, lessonIds))
}
