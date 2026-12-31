CREATE TYPE "public"."application_status" AS ENUM('pending', 'approved', 'declined');--> statement-breakpoint
CREATE TYPE "public"."in_person_plan" AS ENUM('single', 'pack_4', 'pack_10', 'weekly');--> statement-breakpoint
CREATE TYPE "public"."online_plan" AS ENUM('monthly', 'yearly');--> statement-breakpoint
CREATE TABLE "student_applications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"student_id" uuid NOT NULL,
	"kind" "student_type" NOT NULL,
	"status" "application_status" DEFAULT 'pending' NOT NULL,
	"online_plan" "online_plan",
	"time_zone" text,
	"in_person_plan" "in_person_plan",
	"lesson_minutes" integer,
	"preferred_days" text[],
	"preferred_times" text,
	"level" "skill_level",
	"experience" text,
	"goals" text,
	"is_minor" boolean DEFAULT false NOT NULL,
	"guardian_name" text,
	"guardian_email" text,
	"guardian_phone" text,
	"decision_note" text,
	"reviewed_by" uuid,
	"reviewed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "applications_online_has_plan" CHECK ("student_applications"."kind" <> 'online' or "student_applications"."online_plan" is not null),
	CONSTRAINT "applications_in_person_has_plan" CHECK ("student_applications"."kind" <> 'in_person' or ("student_applications"."in_person_plan" is not null and "student_applications"."lesson_minutes" in (30, 45, 60))),
	CONSTRAINT "applications_minor_has_guardian" CHECK (not "student_applications"."is_minor" or ("student_applications"."guardian_name" is not null and "student_applications"."guardian_email" is not null))
);
--> statement-breakpoint
ALTER TABLE "student_applications" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "student_applications" ADD CONSTRAINT "student_applications_student_id_profiles_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student_applications" ADD CONSTRAINT "student_applications_reviewed_by_profiles_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "applications_one_pending" ON "student_applications" USING btree ("student_id") WHERE "student_applications"."status" = 'pending';--> statement-breakpoint
CREATE INDEX "applications_status_idx" ON "student_applications" USING btree ("status","created_at");--> statement-breakpoint
CREATE POLICY "Admins manage student requests" ON "student_applications" AS PERMISSIVE FOR ALL TO "authenticated" USING (public.is_admin()) WITH CHECK (public.is_admin());--> statement-breakpoint
CREATE POLICY "Members send their own request" ON "student_applications" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("student_applications"."student_id" = (select auth.uid()) and "student_applications"."status" = 'pending' and "student_applications"."reviewed_by" is null
        and "student_applications"."reviewed_at" is null and "student_applications"."decision_note" is null);--> statement-breakpoint
CREATE POLICY "Members read their own requests" ON "student_applications" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("student_applications"."student_id" = (select auth.uid()));