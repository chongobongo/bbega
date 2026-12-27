// Cell - one database value as words, linked to its row when it points at another table
// src\components\data\Cell.tsx

import Link from "next/link"
import { formatValue } from "@/lib/data/format"
import type { Column, Row } from "@/lib/data/tables"

export function Cell({ row, column }: { row: Row; column: Column }) {
  const text = formatValue(row[column.key], column.kind)
  if (!text) return <span className="text-stone-400">—</span>
  const linkedId = column.link ? row[column.link.idKey] : null
  if (column.link && typeof linkedId === "string") {
    return (
      <Link href={`/admin/data/database/${column.link.table}/${linkedId}`} className="text-blue-700 underline hover:text-blue-800">
        {text}
      </Link>
    )
  }
  return <span className="break-words">{text}</span>
}
