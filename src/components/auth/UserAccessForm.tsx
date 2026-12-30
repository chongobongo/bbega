"use client"

// User Access Form - one user's account type, recommended level and membership, editable by an admin
//
// "Student type" only matters for students (online or in-person); it's hidden for everyone else.
// src\components\auth\UserAccessForm.tsx

import { useActionState, useState } from "react"
import { updateUserAccess } from "@/app/(protected)/admin/actions"
import {
  LEVEL_LABELS,
  LEVELS,
  MEMBERSHIP_LABELS,
  MEMBERSHIP_STATUSES,
  ROLE_LABELS,
  ROLES,
  STUDENT_TYPE_LABELS,
  STUDENT_TYPES,
  type AppRole,
  type MembershipStatus,
  type SkillLevel,
  type StudentType,
} from "@/lib/auth/roles"

type UserAccessFormProps = {
  userId: string
  role: AppRole
  studentType: StudentType | null
  level: SkillLevel | null
  membershipStatus: MembershipStatus
}

const selectClass =
  "mt-1 block h-11 w-full rounded-lg border border-stone-300 bg-white px-2 text-base text-stone-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/30 focus:outline-none"

export function UserAccessForm({ userId, role, studentType, level, membershipStatus }: UserAccessFormProps) {
  const [state, formAction, pending] = useActionState(updateUserAccess, undefined)
  const [chosenRole, setChosenRole] = useState<AppRole>(role)

  return (
    <form action={formAction} className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 lg:grid-cols-5">
      <input type="hidden" name="userId" value={userId} />
      <label className="text-sm text-stone-700">
        Account type
        <select name="role" defaultValue={role} onChange={(e) => setChosenRole(e.target.value as AppRole)} className={selectClass}>
          {ROLES.map((r) => (
            <option key={r} value={r}>{ROLE_LABELS[r]}</option>
          ))}
        </select>
      </label>
      {chosenRole === "student" ? (
        <label className="text-sm text-stone-700">
          Student type
          <select name="studentType" defaultValue={studentType ?? "online"} className={selectClass}>
            {STUDENT_TYPES.map((t) => (
              <option key={t} value={t}>{STUDENT_TYPE_LABELS[t]}</option>
            ))}
          </select>
        </label>
      ) : (
        <p className="pb-3 text-sm text-stone-500">No student type</p>
      )}
      <label className="text-sm text-stone-700">
        Recommended level
        <select name="level" defaultValue={level ?? ""} className={selectClass}>
          <option value="">None yet</option>
          {LEVELS.map((l) => (
            <option key={l} value={l}>{LEVEL_LABELS[l]}</option>
          ))}
        </select>
      </label>
      <label className="text-sm text-stone-700">
        Membership
        <select name="membershipStatus" defaultValue={membershipStatus} className={selectClass}>
          {MEMBERSHIP_STATUSES.map((m) => (
            <option key={m} value={m}>{MEMBERSHIP_LABELS[m]}</option>
          ))}
        </select>
      </label>
      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="h-11 flex-1 cursor-pointer rounded-lg bg-blue-600 px-4 text-white transition-colors hover:bg-blue-700 disabled:cursor-wait disabled:opacity-60"
        >
          {pending ? "Saving…" : "Save"}
        </button>
        <span role="status" className="w-14 text-sm">
          {state?.saved && <span className="text-green-700">Saved</span>}
          {state?.error && <span className="text-red-700">Error</span>}
        </span>
      </div>
      {state?.error && <p className="text-sm text-red-700 sm:col-span-2 lg:col-span-5">{state.error}</p>}
    </form>
  )
}
