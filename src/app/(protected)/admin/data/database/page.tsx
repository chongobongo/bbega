// Admin - Data tab: Database, the list of tables
// src\app\(protected)\admin\data\database\page.tsx

import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { GateLoading } from "@/components/auth/AccessGate"
import { withRls } from "@/db"
import { getSessionClaims } from "@/lib/auth/dal"
import { formatCount } from "@/lib/data/format"
import { countAll, TABLES } from "@/lib/data/tables"

export const metadata: Metadata = {
  title: "Database | Data | Bill Blair's Electric Guitar Academy",
}

export default function DatabasePage() {
  return (
    <>
      <p className="max-w-3xl text-stone-700">
        Every table the site keeps, in plain language. Open one to search it, filter it and download it as a CSV file for a
        spreadsheet.
      </p>
      <Suspense fallback={<GateLoading />}>
        <TableList />
      </Suspense>
    </>
  )
}

async function TableList() {
  const claims = await getSessionClaims()
  if (!claims) return null
  const counts = await withRls(claims, (tx) => countAll(tx))
  return (
    <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {TABLES.map((table) => (
        <li key={table.key}>
          <Link
            href={`/admin/data/database/${table.key}`}
            className="flex h-full flex-col gap-2 rounded-lg border border-stone-200 bg-white p-5 shadow-sm transition-colors hover:border-blue-300 hover:bg-blue-50"
          >
            <span className="flex items-baseline justify-between gap-3">
              <span className="text-xl font-semibold text-stone-900">{table.label}</span>
              <span className="text-stone-600">
                {formatCount(counts[table.key])} {counts[table.key] === 1 ? "row" : "rows"}
              </span>
            </span>
            <span className="text-stone-700">{table.description}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
