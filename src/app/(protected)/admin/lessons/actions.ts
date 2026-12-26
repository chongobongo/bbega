"use server"

// Lesson Maker Server Actions - admin only
// src\app\(protected)\admin\lessons\actions.ts
//
// Each action checks the admin role here, then runs the lesson rules in src/lib/lessons/service.ts
// as the signed-in admin, so the database's security rules apply as well.

import { redirect } from "next/navigation"
import { refresh } from "next/cache"
import { withRls } from "@/db"
import { requireRole } from "@/lib/auth/dal"
import { LEVELS } from "@/lib/auth/roles"
import * as lessons from "@/lib/lessons/service"
import type { DraftInput, PublishResult } from "@/lib/lessons/service"
import { cleanUpAssets } from "@/lib/video/server-helpers"

export type ActionResult<T = object> = ({ ok: true } & T) | { ok: false; error: string }

async function asAdmin<T>(run: (tx: Parameters<Parameters<typeof withRls>[1]>[0], actorId: string) => Promise<T>): Promise<T> {
  const { user, claims } = await requireRole(["admin"])
  return withRls(claims, (tx) => run(tx, user.id))
}

function failure(error: unknown): { ok: false; error: string } {
  if (error instanceof lessons.LessonError) return { ok: false, error: error.message }
  console.error("[lessons]", error)
  return { ok: false, error: "Something went wrong. Please try again." }
}

function validDraft(input: DraftInput): string | null {
  if (!LEVELS.includes(input.level)) return "Choose a level."
  if (input.number !== null && (!Number.isInteger(input.number) || input.number < 1)) return "Lesson numbers start at 1."
  if (!Number.isInteger(input.part) || input.part < 0) return "That lesson number isn't valid."
  if (input.title.length > 200) return "The title is too long."
  for (const v of input.videos) {
    if (v.coverTimeSeconds !== null && (!Number.isInteger(v.coverTimeSeconds) || v.coverTimeSeconds < 0)) return "Cover times must be whole seconds."
  }
  return null
}

export async function createLessonAction() {
  const id = await asAdmin((tx, actorId) => lessons.createLesson(tx, actorId))
  redirect(`/admin/lessons/${id}`)
}

export async function saveDraftAction(
  lessonId: string,
  input: DraftInput,
): Promise<ActionResult<Awaited<ReturnType<typeof lessons.saveDraft>>>> {
  const invalid = validDraft(input)
  if (invalid) return { ok: false, error: invalid }
  try {
    const result = await asAdmin((tx) => lessons.saveDraft(tx, lessonId, input))
    await cleanUpAssets(result.orphanAssetIds)
    return { ok: true, ...result }
  } catch (error) {
    return failure(error)
  }
}

export async function publishAction(lessonId: string, replace: boolean): Promise<ActionResult<{ result: PublishResult }>> {
  try {
    const result = await asAdmin((tx, actorId) => lessons.publishLesson(tx, actorId, lessonId, replace))
    if (result.status === "published") {
      await cleanUpAssets(result.orphanAssetIds)
      refresh()
    }
    return { ok: true, result }
  } catch (error) {
    return failure(error)
  }
}

export async function unpublishAction(lessonId: string, note: string | null): Promise<ActionResult> {
  try {
    await asAdmin((tx, actorId) => lessons.unpublishLesson(tx, actorId, lessonId, note))
    refresh()
    return { ok: true }
  } catch (error) {
    return failure(error)
  }
}

export async function republishAction(lessonId: string): Promise<ActionResult> {
  try {
    await asAdmin((tx, actorId) => lessons.republishLesson(tx, actorId, lessonId))
    refresh()
    return { ok: true }
  } catch (error) {
    return failure(error)
  }
}

export async function discardDraftAction(lessonId: string): Promise<ActionResult> {
  try {
    const { orphanAssetIds } = await asAdmin((tx, actorId) => lessons.discardDraft(tx, actorId, lessonId))
    await cleanUpAssets(orphanAssetIds)
    refresh()
    return { ok: true }
  } catch (error) {
    return failure(error)
  }
}

export async function restoreAction(lessonId: string): Promise<ActionResult> {
  try {
    await asAdmin((tx, actorId) => lessons.restoreLesson(tx, actorId, lessonId))
    refresh()
    return { ok: true }
  } catch (error) {
    return failure(error)
  }
}

export async function deleteAction(lessonId: string): Promise<ActionResult> {
  try {
    const { orphanAssetIds } = await asAdmin((tx, actorId) => lessons.deleteLesson(tx, actorId, lessonId))
    await cleanUpAssets(orphanAssetIds)
    refresh()
    return { ok: true }
  } catch (error) {
    return failure(error)
  }
}
