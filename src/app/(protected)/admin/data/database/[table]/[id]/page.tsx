// Admin - Data tab: one row of a database table, with links to the rows that belong to it
// src\app\(protected)\admin\data\database\[table]\[id]\page.tsx

import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { GateLoading } from "@/components/auth/AccessGate"
import { withRls } from "@/db"
import { getSessionClaims } from "@/lib/auth/dal"
import { countRelated, getRow, getTable } from "@/lib/data/tables"
import { Cell } from "@/components/data/Cell"

export const metadata: Metadata = {
  title: "Database | Data | Bill Blair's Electric Guitar Academy",
}

export default function RowPage({ params }: PageProps<"/admin/data/database/[table]/[id]">) {
  return (
    <Suspense fallback={<GateLoading />}>
      <RowView params={params} />
    </Suspense>
  )
}

async function RowView({ params }: { params: Promise<{ table: string; id: string }> }) {
  const { table: key, id } = await params
  const table = getTable(key)
  if (!table) notFound()
  const claims = await getSessionClaims()
  if (!claims) return null
  const found = await withRls(claims, async (tx) => {
    const row = await getRow(tx, table, id)
    return row ? { row, related: await countRelated(tx, table, id) } : null
  })
  if (!found) notFound()
  const { row, related } = found
  const editHref = table.editHref?.(row)

  return (
    <>
      <Link href={`/admin/data/database/${table.key}`} className="text-blue-700 underline hover:text-blue-800">
        &larr; {table.label}
      </Link>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <h2 className="font-secondary-display text-3xl">One row of {table.label}</h2>
        {editHref && (
          <Link
            href={editHref}
            className="flex h-11 items-center justify-center rounded-lg bg-blue-600 px-4 text-white hover:bg-blue-700"
          >
            Make changes on its page
          </Link>
        )}
      </div>

      <dl className="mt-6 divide-y divide-stone-100 overflow-hidden rounded-lg border border-stone-200 bg-white shadow-sm">
        {table.columns.map((column) => (
          <div key={column.key} className="grid gap-1 px-4 py-3 sm:grid-cols-[14rem_1fr] sm:gap-4">
            <dt className="font-medium text-stone-600">{column.label}</dt>
            <dd>
              <Cell row={row} column={column} />
            </dd>
          </div>
        ))}
      </dl>

      {related.length > 0 && (
        <section aria-label="Related rows" className="mt-8">
          <h3 className="text-xl font-semibold">Belonging to this row</h3>
          <ul className="mt-3 flex flex-wrap gap-3">
            {related.map(({ related: r, count }) => (
              <li key={r.label}>
                <Link
                  href={`/admin/data/database/${r.table}?${r.param}=${row.id}`}
                  className="flex h-11 items-center gap-2 rounded-lg border border-stone-300 bg-white px-4 hover:bg-stone-50"
                >
                  {r.label} <span className="rounded-full bg-stone-100 px-2 text-sm">{count}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
