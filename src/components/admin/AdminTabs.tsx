"use client"

// Admin Tabs - the tab bar across the top of every admin page
// src\components\admin\AdminTabs.tsx
//
// Scrolls sideways on phones when there are more tabs than fit.

import Link from "next/link"
import { usePathname } from "next/navigation"
import { adminSections } from "./admin-sections"

const tabs = [{ href: "/admin", label: "Overview" }, ...adminSections]

export function AdminTabs() {
  const pathname = usePathname()

  return (
    <nav aria-label="Admin sections" className="border-b border-stone-200 bg-white">
      <ul className="mx-auto flex w-full max-w-6xl gap-1 overflow-x-auto px-4 sm:px-6 lg:px-8">
        {tabs.map((tab) => {
          const active = tab.href === "/admin" ? pathname === "/admin" : pathname.startsWith(tab.href)
          return (
            <li key={tab.href} className="shrink-0">
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={`block border-b-2 px-4 py-3 text-base whitespace-nowrap transition-colors ${
                  active
                    ? "border-blue-600 font-semibold text-stone-900"
                    : "border-transparent text-stone-600 hover:border-stone-300 hover:text-stone-900"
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
