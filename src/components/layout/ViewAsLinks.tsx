// View As Links - lets staff open the pages other roles see
// src\components\layout\ViewAsLinks.tsx
//
// Higher roles can open lower roles' pages, the way higher levels open lower ones: admins open the
// instructor and moderator dashboards, and all staff open every level's lesson pages.

import Link from "next/link"
import { LEVEL_LABELS, LEVELS } from "@/lib/auth/roles"

type ViewAsLinksProps = { dashboards?: { href: string; label: string }[] }

const pill = "flex h-10 items-center rounded-full border border-stone-300 bg-white px-4 text-stone-800 hover:bg-stone-50"

export function ViewAsLinks({ dashboards = [] }: ViewAsLinksProps) {
  return (
    <nav aria-label="Other views" className="flex flex-wrap items-center gap-2">
      <span className="text-sm font-medium text-stone-600">View as:</span>
      {dashboards.map((d) => (
        <Link key={d.href} href={d.href} className={pill}>
          {d.label}
        </Link>
      ))}
      {LEVELS.map((level) => (
        <Link key={level} href={`/${level}`} className={pill}>
          {LEVEL_LABELS[level]} student
        </Link>
      ))}
    </nav>
  )
}
