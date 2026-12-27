// Admin - Data tab: one database table, with search, filters, pages and a CSV download
// src\app\(protected)\admin\data\database\[table]\page.tsx

import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { GateLoading } from "@/components/auth/AccessGate"
import { withRls } from "@/db"
import { getSessionClaims } from "@/lib/auth/dal"
import { Cell } from "@/components/data/Cell"
import { formatCount } from "@/lib/data/format"
import { getTable, listRows, PAGE_SIZE, queryString, readQuery } from "@/lib/data/tables"

export const metadata: Metadata = {
  title: "Database | Data | Bill Blair's Electric Guitar Academy",
}

export default function TablePage({ params, searchParams }: PageProps<"/admin/data/database/[table]">) {
  return (
    <Suspense fallback={<GateLoading />}>
      <TableView params={params} searchParams={searchParams} />
    </Suspense>
  )
}

const field = "h-11 rounded-lg border border-stone-300 bg-white px-3 text-stone-800"
const button = "flex h-11 items-center justify-center rounded-lg border border-stone-300 bg-white px-4 text-stone-800 hover:bg-stone-50"

async function TableView({
  params,
  searchParams,
}: {
  params: Promise<{ table: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const table = getTable((await params).table)
  if (!table) notFound()
  const query = readQuery(table, await searchParams)
  const claims = await getSessionClaims()
  if (!claims) return null
  const { rows, total } = await withRls(claims, (tx) => listRows(tx, table, query))

  const columns = table.columns.filter((c) => !c.detailOnly)
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const base = `/admin/data/database/${table.key}`
  const refLabels = table.refs.filter((r) => query.refs[r.param]).map((r) => r.label)

  return (
    <>
      <Link href="/admin/data/database" className="text-blue-700 underline hover:text-blue-800">
        &larr; All tables
      </Link>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-secondary-display text-3xl">{table.label}</h2>
          <p className="mt-1 text-stone-700">{table.description}</p>
        </div>
        <a href={`${base}/csv${queryString(query, { page: 1 })}`} className={button} download>
          Download CSV
        </a>
      </div>

      {refLabels.length > 0 && (
        <p className="mt-4 flex flex-wrap items-center gap-3 rounded-lg bg-blue-50 px-4 py-2 text-blue-900">
          Showing only the rows for one {refLabels.join(" and one ")}.
          <Link href={base} className="underline">
            Show all
          </Link>
        </p>
      )}

      {/* A plain form, so filtering works with the address bar and the back button */}
      <form method="get" action={base} className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        {Object.entries(query.refs).map(([key, value]) => (
          <input key={key} type="hidden" name={key} value={value} />
        ))}
        {table.search.length > 0 && (
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">Search</span>
            <input type="search" name="q" defaultValue={query.search} className={`${field} sm:w-64`} />
          </label>
        )}
        {table.filters.map((filter) => (
          <label key={filter.key} className="flex flex-col gap-1 text-sm">
            <span className="font-medium">{filter.label}</span>
            <select name={filter.key} defaultValue={query.filters[filter.key] ?? ""} className={field}>
              <option value="">All</option>
              {filter.options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        ))}
        <div className="flex gap-2">
          <button type="submit" className="h-11 cursor-pointer rounded-lg bg-blue-600 px-4 text-white hover:bg-blue-700">
            Apply
          </button>
          <Link href={base} className={button}>
            Clear
          </Link>
        </div>
      </form>

      <p className="mt-4 text-stone-600" aria-live="polite">
        {total === 0 ? "No rows match." : `${formatCount(total)} ${total === 1 ? "row" : "rows"}${pages > 1 ? `, page ${query.page} of ${pages}` : ""}`}
      </p>

      {rows.length > 0 && (
        <div className="mt-2 overflow-x-auto rounded-lg border border-stone-200 bg-white shadow-sm">
          <table className="w-full text-left">
            <caption className="sr-only">{table.label}</caption>
            <thead className="bg-stone-50 text-sm text-stone-600">
              <tr>
                {columns.map((column) => (
                  <th key={column.key} scope="col" className="px-4 py-2 font-medium whitespace-nowrap">
                    {column.label}
                  </th>
                ))}
                {table.openable && (
                  <th scope="col" className="px-4 py-2">
                    <span className="sr-only">Details</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {rows.map((row) => (
                <tr key={row.id} className="align-top hover:bg-stone-50">
                  {columns.map((column) => (
                    <td key={column.key} className="max-w-xs px-4 py-2">
                      <Cell row={row} column={column} />
                    </td>
                  ))}
                  {table.openable && (
                    <td className="px-4 py-2 whitespace-nowrap">
                      <Link href={`${base}/${row.id}`} className="text-blue-700 underline hover:text-blue-800">
                        Details
                      </Link>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pages > 1 && (
        <nav aria-label="Pages" className="mt-4 flex items-center gap-3">
          {query.page > 1 && (
            <Link href={`${base}${queryString(query, { page: query.page - 1 })}`} className={button}>
              &larr; Previous
            </Link>
          )}
          {query.page < pages && (
            <Link href={`${base}${queryString(query, { page: query.page + 1 })}`} className={button}>
              Next &rarr;
            </Link>
          )}
        </nav>
      )}
    </>
  )
}
