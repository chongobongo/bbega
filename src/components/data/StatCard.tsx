// Stat Card - one number with a label, for the Data tab and the admin dashboard
// src\components\data\StatCard.tsx

import Link from "next/link"
import type { ReactNode } from "react"

type StatCardProps = {
  label: string
  value: ReactNode
  hint?: ReactNode
  href?: string
  tone?: "plain" | "good" | "warning" | "problem"
}

const tones = {
  plain: "border-stone-200 bg-white",
  good: "border-green-200 bg-green-50",
  warning: "border-amber-200 bg-amber-50",
  problem: "border-red-200 bg-red-50",
}

export function StatCard({ label, value, hint, href, tone = "plain" }: StatCardProps) {
  const body = (
    <>
      <span className="text-sm font-medium text-stone-600">{label}</span>
      <span className="font-secondary-display text-3xl font-semibold text-stone-900">{value}</span>
      {hint && <span className="text-sm text-stone-600">{hint}</span>}
    </>
  )
  const className = `flex h-full flex-col gap-1 rounded-lg border p-4 shadow-sm ${tones[tone]}`
  return href ? (
    <Link href={href} className={`${className} transition-colors hover:border-blue-300 hover:bg-blue-50`}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  )
}
