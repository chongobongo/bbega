CREATE TYPE "public"."calendar_audience" AS ENUM('private', 'public', 'members', 'students');--> statement-breakpoint
CREATE TYPE "public"."calendar_kind" AS ENUM('in_person', 'online', 'event', 'live_stream', 'closure');--> statement-breakpoint
CREATE TYPE "public"."calendar_status" AS ENUM('scheduled', 'attended', 'cancelled', 'no_show');--> statement-breakpoint
CREATE TABLE "calendar_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"series_id" uuid,
	"kind" "calendar_kind" NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	"all_day" boolean DEFAULT false NOT NULL,
	"student_id" uuid,
	"location_id" uuid,
	"meeting_url" text,
	"audience" "calendar_audience" DEFAULT 'private' NOT NULL,
	"status" "calendar_status" DEFAULT 'scheduled' NOT NULL,
	"note" text,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "items_ends_after_start" CHECK ("calendar_items"."ends_at" > "calendar_items"."starts_at"),
	CONSTRAINT "items_lessons_have_student" CHECK ("calendar_items"."kind" not in ('in_person', 'online') or "calendar_items"."student_id" is not null),
	CONSTRAINT "items_lessons_are_private" CHECK ("calendar_items"."kind" not in ('in_person', 'online') or "calendar_items"."audience" = 'private')
);
--> statement-breakpoint
ALTER TABLE "calendar_items" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "calendar_series" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kind" "calendar_kind" NOT NULL,
	"title" text NOT NULL,
	"student_id" uuid,
	"first_date" date NOT NULL,
	"start_time" text NOT NULL,
	"minutes" integer NOT NULL,
	"weeks" integer,
	"ended_at" timestamp with time zone,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "series_minutes_positive" CHECK ("calendar_series"."minutes" > 0),
	CONSTRAINT "series_weeks_positive" CHECK ("calendar_series"."weeks" is null or "calendar_series"."weeks" >= 1)
);
--> statement-breakpoint
ALTER TABLE "calendar_series" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "locations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"address" text,
	"notes" text,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "locations" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "calendar_items" ADD CONSTRAINT "calendar_items_series_id_calendar_series_id_fk" FOREIGN KEY ("series_id") REFERENCES "public"."calendar_series"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "calendar_items" ADD CONSTRAINT "calendar_items_student_id_profiles_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "calendar_items" ADD CONSTRAINT "calendar_items_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "calendar_items" ADD CONSTRAINT "calendar_items_created_by_profiles_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "calendar_series" ADD CONSTRAINT "calendar_series_student_id_profiles_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "calendar_series" ADD CONSTRAINT "calendar_series_created_by_profiles_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "calendar_items_starts_idx" ON "calendar_items" USING btree ("starts_at");--> statement-breakpoint
CREATE INDEX "calendar_items_student_idx" ON "calendar_items" USING btree ("student_id","starts_at");--> statement-breakpoint
CREATE INDEX "calendar_items_series_idx" ON "calendar_items" USING btree ("series_id");--> statement-breakpoint
CREATE POLICY "Admins manage calendar items" ON "calendar_items" AS PERMISSIVE FOR ALL TO "authenticated" USING (public.is_admin()) WITH CHECK (public.is_admin());--> statement-breakpoint
CREATE POLICY "Students read their own lessons" ON "calendar_items" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("calendar_items"."student_id" = (select auth.uid()));--> statement-breakpoint
CREATE POLICY "Users read shared calendar items" ON "calendar_items" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("calendar_items"."audience" in ('public', 'members') or ("calendar_items"."audience" = 'students' and public.has_full_access()));--> statement-breakpoint
CREATE POLICY "Visitors read public calendar items" ON "calendar_items" AS PERMISSIVE FOR SELECT TO "anon" USING ("calendar_items"."audience" = 'public');--> statement-breakpoint
CREATE POLICY "Admins manage series" ON "calendar_series" AS PERMISSIVE FOR ALL TO "authenticated" USING (public.is_admin()) WITH CHECK (public.is_admin());--> statement-breakpoint
CREATE POLICY "Students read their own series" ON "calendar_series" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("calendar_series"."student_id" = (select auth.uid()));--> statement-breakpoint
CREATE POLICY "Admins manage locations" ON "locations" AS PERMISSIVE FOR ALL TO "authenticated" USING (public.is_admin()) WITH CHECK (public.is_admin());--> statement-breakpoint
CREATE POLICY "Users read locations of their calendar items" ON "locations" AS PERMISSIVE FOR SELECT TO "authenticated" USING (exists (
        select 1 from public.calendar_items i
        where i.location_id = locations.id
          and (i.student_id = (select auth.uid())
            or i.audience in ('public', 'members')
            or (i.audience = 'students' and public.has_full_access()))
      ));--> statement-breakpoint

-- Bill teaches every lesson, so two lessons can't overlap (cancelled ones don't count).
-- Written by hand: Drizzle's schema can't describe exclusion rules.
ALTER TABLE "calendar_items" ADD CONSTRAINT "calendar_items_no_overlapping_lessons"
  EXCLUDE USING gist (tstzrange("starts_at", "ends_at") WITH &&)
  WHERE ("kind" IN ('in_person', 'online') AND "status" <> 'cancelled');
