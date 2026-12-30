// Admin - Data tab: download a database table (with the current search and filters) as a CSV file
// src\app\(protected)\admin\data\database\[table]\csv\route.ts
//
// Admin only. Opens in Excel, Numbers and Google Sheets.

import { withRls } from "@/db"
import { getAuthState } from "@/lib/auth/dal"
import { hasRole } from "@/lib/auth/roles"
import { formatValue } from "@/lib/data/format"
import { exportRows, getTable, readQuery } from "@/lib/data/tables"

// Quotes a value when it needs it. A leading = + - @ is made safe so a spreadsheet can't run it as a formula.
function csvCell(value: string) {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
}

export async function GET(request: Request, { params }: { params: Promise<{ table: string }> }) {
  const state = await getAuthState()
  if (state.status !== "signed-in" || !hasRole(state.user.role, ["admin"])) {
    return new Response("Only admins can download data.", { status: 403 })
  }
  const table = getTable((await params).table)
  if (!table) return new Response("No such table.", { status: 404 })

  const query = readQuery(table, Object.fromEntries(new URL(request.url).searchParams))
  const rows = await withRls(state.claims, (tx) => exportRows(tx, table, query))

  const lines = [
    table.columns.map((c) => csvCell(c.label)).join(","),
    ...rows.map((row) => table.columns.map((c) => csvCell(formatValue(row[c.key], c.kind, true))).join(",")),
  ]
  const date = new Date().toISOString().slice(0, 10)
  // The BOM at the start tells Excel the file is UTF-8, so names with accents show correctly
  return new Response(`\uFEFF${lines.join("\r\n")}\r\n`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="bbega-${table.key}-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  })
}
