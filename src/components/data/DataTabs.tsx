"use client"

// Data Tabs - the second row of tabs inside the admin Data tab
// src\components\data\DataTabs.tsx

import Link from "next/link"
import { usePathname } from "next/navigation"

const tabs = [
  { href: "/admin/data", label: "Overview" },
  { href: "/admin/data/database", label: "Database" },
  { href: "/admin/data/media", label: "Media" },
  { href: "/admin/data/health", label: "Health checks" },
]

export function DataTabs() {
  const pathname = usePathname()
  return (
    <nav aria-label="Data sections" className="mt-6">
      <ul className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map((tab) => {
          const active = tab.href === "/admin/data" ? pathname === tab.href : pathname.startsWith(tab.href)
          return (
            <li key={tab.href} className="shrink-0">
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={`block rounded-full border px-4 py-2 text-base whitespace-nowrap transition-colors ${
                  active
                    ? "border-blue-600 bg-blue-600 font-semibold text-white"
                    : "border-stone-300 bg-white text-stone-700 hover:border-stone-400 hover:text-stone-900"
                }`}
              >
                {tab.label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
