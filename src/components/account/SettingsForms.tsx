"use client"

// Settings Forms - the name and password forms on Account Settings
// src\components\account\SettingsForms.tsx

import { useActionState } from "react"
import { changePasswordAction, updateNameAction, type SettingsState } from "@/app/(protected)/account/settings/actions"

const field = "h-12 w-full rounded-lg border border-stone-300 bg-white px-3 text-lg text-stone-900"
const button =
  "flex h-12 cursor-pointer items-center justify-center rounded-lg bg-blue-600 px-6 text-lg text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"

function Message({ state }: { state: SettingsState }) {
  if (!state) return null
  return (
    <p role={state.ok ? "status" : "alert"} className={state.ok ? "text-green-800" : "text-red-700"}>
      {state.message}
    </p>
  )
}

export function NameForm({ name }: { name: string }) {
  const [state, action, pending] = useActionState(updateNameAction, null)
  return (
    <form action={action} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1">
        <span className="font-medium">Your name</span>
        <span className="text-sm text-stone-600">Shown on your dashboard and to your instructors.</span>
        <input name="displayName" defaultValue={name} maxLength={60} autoComplete="name" className={field} />
      </label>
      <button type="submit" disabled={pending} className={`${button} sm:w-fit`}>
        {pending ? "Saving…" : "Save Name"}
      </button>
      <Message state={state} />
    </form>
  )
}

export function PasswordForm() {
  const [state, action, pending] = useActionState(changePasswordAction, null)
  return (
    <form action={action} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1">
        <span className="font-medium">New password</span>
        <span className="text-sm text-stone-600">At least 8 characters.</span>
        <input name="password" type="password" minLength={8} required autoComplete="new-password" className={field} />
      </label>
      <label className="flex flex-col gap-1">
        <span className="font-medium">Type it again</span>
        <input name="confirm" type="password" minLength={8} required autoComplete="new-password" className={field} />
      </label>
      <button type="submit" disabled={pending} className={`${button} sm:w-fit`}>
        {pending ? "Changing…" : "Change Password"}
      </button>
      <Message state={state} />
    </form>
  )
}
