// Join Form Page - the frame around the Online and In-Person student forms
// src\components\join\JoinFormPage.tsx
//
// Sends anyone who can't (or needn't) send a form back to /account/join, which explains why.

import Link from "next/link"
import { redirect } from "next/navigation"
import { withRls } from "@/db"
import { getMyLatestRequest } from "@/lib/applications"
import { getAuthState, requireUser } from "@/lib/auth/dal"
import { hasFullAccess, isStaff } from "@/lib/auth/roles"
import { InPersonForm } from "./InPersonForm"
import { OnlineForm } from "./OnlineForm"

export async function JoinFormPage({ kind }: { kind: "online" | "in_person" }) {
  const path = kind === "online" ? "/account/join/online" : "/account/join/in-person"
  const user = await requireUser(path)
  if (hasFullAccess(user) || isStaff(user.role)) redirect("/account/join")

  const state = await getAuthState()
  if (state.status === "signed-in" && !user.preview) {
    const request = await withRls(state.claims, (tx) => getMyLatestRequest(tx, user.id))
    if (request?.status === "pending") redirect("/account/join")
  }

  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/account/join" className="text-blue-700 underline hover:text-blue-800">
        &larr; Online or in person
      </Link>
      <h1 className="mt-4 font-secondary-display text-4xl sm:text-5xl">
        {kind === "online" ? "Online Student Form" : "In-Person Student Form"}
      </h1>
      <p className="mt-3 text-lg text-stone-700">
        {kind === "online"
          ? "Every lesson at every level, at your own pace. Bill reads every form himself."
          : "Weekly or as-you-go lessons with Bill in Santa Cruz. Bill reads every form himself."}
      </p>
      {user.preview && (
        <p className="mt-4 rounded-lg border border-purple-200 bg-purple-50 px-4 py-3 text-purple-950">
          Preview: you can fill this in, but it won&apos;t be sent.
        </p>
      )}
      <div className="mt-8">{kind === "online" ? <OnlineForm level={user.level} /> : <InPersonForm level={user.level} />}</div>
    </div>
  )
}
