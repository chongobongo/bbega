// Database client - Drizzle connected to Supabase Postgres
// src\db\index.ts
//
// Server-only. Two ways to query:
//
//   withRls(claims, (tx) => ...)  - USE THIS for anything a user asks for. The query runs as
//                                   that signed-in user, so the database's security rules apply.
//
//   db                            - full access, skips the security rules. Only for trusted
//                                   server jobs (e.g. payment webhooks), never for user requests.

import "server-only"
import { sql } from "drizzle-orm"
import { drizzle } from "drizzle-orm/postgres-js"
import postgres from "postgres"
import * as relations from "./relations"
import * as schema from "./schema"

const connectionString = process.env.DATABASE_URL
if (!connectionString) throw new Error("DATABASE_URL is not set. Add it to .env.local (see drizzle.config.ts).")

// Reuse one connection pool while developing (hot reload would otherwise open a new one each save)
const globalForDb = globalThis as unknown as { bbegaSql?: ReturnType<typeof postgres> }
const client =
  globalForDb.bbegaSql ??
  postgres(connectionString, {
    prepare: false, // required by Supabase's transaction pooler (port 6543)
    max: 5,
  })
if (process.env.NODE_ENV !== "production") globalForDb.bbegaSql = client

export const db = drizzle({ client, schema: { ...schema, ...relations } })

export type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0]

// The verified token claims from supabase.auth.getClaims()
export type SessionClaims = { sub: string; [key: string]: unknown }

// Runs queries as the signed-in user, so row-level security applies exactly as it
// would for Supabase's own client. Settings last only for this transaction.
export async function withRls<T>(claims: SessionClaims, run: (tx: Transaction) => Promise<T>): Promise<T> {
  return db.transaction(async (tx) => {
    await tx.execute(sql`
      select
        set_config('request.jwt.claims', ${JSON.stringify(claims)}, true),
        set_config('request.jwt.claim.sub', ${claims.sub}, true)
    `)
    await tx.execute(sql`set local role authenticated`)
    return run(tx)
  })
}

// Runs queries as a signed-out visitor (Supabase's "anon" role), so only what the
// database's rules show the public comes back. For public pages such as the tour.
export async function withAnon<T>(run: (tx: Transaction) => Promise<T>): Promise<T> {
  return db.transaction(async (tx) => {
    await tx.execute(sql`set local role anon`)
    return run(tx)
  })
}
