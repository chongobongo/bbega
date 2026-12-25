"use server"

// Student progress - marking a lesson complete or not
// src\lib\lessons\progress-actions.ts

import { refresh } from "next/cache"
import { withRls } from "@/db"
import { getAuthState } from "@/lib/auth/dal"
import { setLessonComplete } from "./service"

export async function setCompleteAction(lessonId: string, complete: boolean): Promise<{ ok: boolean }> {
  const state = await getAuthState()
  if (state.status !== "signed-in") return { ok: false }
  try {
    // Runs as the student: the database only lets them change their own progress
    await withRls(state.claims, (tx) => setLessonComplete(tx, state.user.id, lessonId, complete))
    refresh()
    return { ok: true }
  } catch (error) {
    console.error("[progress]", error)
    return { ok: false }
  }
}
