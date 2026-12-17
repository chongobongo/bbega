// Drizzle Kit settings - how migrations are generated and applied
// drizzle.config.ts
//
// Commands (see package.json):
//   npm run db:generate   create a migration from changes in src/db/schema
//   npm run db:migrate    apply new migrations to the Supabase database
//   npm run db:studio     browse the database in Drizzle Studio
//
// Needs in .env.local:
//   DATABASE_URL         Supabase "Transaction pooler" connection string (port 6543), used by the site
//   DIRECT_DATABASE_URL  Supabase "Session pooler" or direct connection string (port 5432), used for migrations

import { loadEnvConfig } from "@next/env"
import { defineConfig } from "drizzle-kit"

// Load .env.local the same way Next.js does (on Vercel, the environment is used as it is)
loadEnvConfig(process.cwd())

const url = process.env.DIRECT_DATABASE_URL || process.env.DATABASE_URL
if (!url) {
  throw new Error("No database URL found. Add DATABASE_URL (and DIRECT_DATABASE_URL) to .env.local.")
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema",
  out: "./src/db/migrations",
  dbCredentials: {
    url,
  },
  schemaFilter: ["public"],
  // Supabase already has its own roles (anon, authenticated...) - don't try to create them
  entities: { roles: { provider: "supabase" } },
  strict: true,
  verbose: true,
})
