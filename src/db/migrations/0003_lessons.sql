CREATE TYPE "public"."lesson_action" AS ENUM('created', 'published', 'unpublished', 'republished', 'replaced', 'restored', 'draft_discarded', 'deleted');--> statement-breakpoint
CREATE TYPE "public"."lesson_status" AS ENUM('draft', 'published', 'unpublished', 'repository');--> statement-breakpoint
CREATE TYPE "public"."lesson_video_kind" AS ENUM('main', 'extra');--> statement-breakpoint
CREATE TYPE "public"."lesson_video_status" AS ENUM('empty', 'uploading', 'processing', 'ready', 'error');--> statement-breakpoint
CREATE TABLE "lesson_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"lesson_id" uuid,
	"lesson_label" text NOT NULL,
	"action" "lesson_action" NOT NULL,
	"note" text,
	"actor_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "lesson_history" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "lesson_progress" (
	"student_id" uuid NOT NULL,
	"lesson_id" uuid NOT NULL,
	"completed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "lesson_progress_student_id_lesson_id_pk" PRIMARY KEY("student_id","lesson_id")
);
--> statement-breakpoint
ALTER TABLE "lesson_progress" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "lesson_versions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"lesson_id" uuid NOT NULL,
	"level" "skill_level" DEFAULT 'beginner' NOT NULL,
	"number" integer,
	"part" integer DEFAULT 0 NOT NULL,
	"title" text DEFAULT '' NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"tab_tex" text,
	"cover_path" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "lesson_versions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "lesson_videos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"version_id" uuid NOT NULL,
	"kind" "lesson_video_kind" NOT NULL,
	"title" text DEFAULT '' NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"tab_tex" text,
	"provider" text,
	"provider_asset_id" text,
	"status" "lesson_video_status" DEFAULT 'empty' NOT NULL,
	"duration_seconds" integer,
	"cover_time_seconds" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "lesson_videos" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "lessons" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"level" "skill_level",
	"number" integer,
	"part" integer,
	"status" "lesson_status" DEFAULT 'draft' NOT NULL,
	"published_version_id" uuid,
	"draft_version_id" uuid,
	"unpublish_note" text,
	"created_by" uuid,
	"published_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "lessons_number_positive" CHECK ("lessons"."number" is null or "lessons"."number" >= 1),
	CONSTRAINT "lessons_part_not_negative" CHECK ("lessons"."part" is null or "lessons"."part" >= 0)
);
--> statement-breakpoint
ALTER TABLE "lessons" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "lesson_history" ADD CONSTRAINT "lesson_history_lesson_id_lessons_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "public"."lessons"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lesson_history" ADD CONSTRAINT "lesson_history_actor_id_profiles_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lesson_progress" ADD CONSTRAINT "lesson_progress_student_id_profiles_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lesson_progress" ADD CONSTRAINT "lesson_progress_lesson_id_lessons_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "public"."lessons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lesson_versions" ADD CONSTRAINT "lesson_versions_lesson_id_lessons_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "public"."lessons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lesson_videos" ADD CONSTRAINT "lesson_videos_version_id_lesson_versions_id_fk" FOREIGN KEY ("version_id") REFERENCES "public"."lesson_versions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lessons" ADD CONSTRAINT "lessons_published_version_id_lesson_versions_id_fk" FOREIGN KEY ("published_version_id") REFERENCES "public"."lesson_versions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lessons" ADD CONSTRAINT "lessons_draft_version_id_lesson_versions_id_fk" FOREIGN KEY ("draft_version_id") REFERENCES "public"."lesson_versions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lessons" ADD CONSTRAINT "lessons_created_by_profiles_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "lesson_history_lesson_idx" ON "lesson_history" USING btree ("lesson_id");--> statement-breakpoint
CREATE INDEX "lesson_versions_lesson_idx" ON "lesson_versions" USING btree ("lesson_id");--> statement-breakpoint
CREATE INDEX "lesson_videos_version_idx" ON "lesson_videos" USING btree ("version_id");--> statement-breakpoint
CREATE UNIQUE INDEX "lessons_live_number_unique" ON "lessons" USING btree ("level","number","part") WHERE "lessons"."status" in ('published', 'unpublished');--> statement-breakpoint
CREATE POLICY "Admins manage lesson history" ON "lesson_history" AS PERMISSIVE FOR ALL TO "authenticated" USING (public.is_admin()) WITH CHECK (public.is_admin());--> statement-breakpoint
CREATE POLICY "Students read their own progress" ON "lesson_progress" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("lesson_progress"."student_id" = (select auth.uid()) or public.is_staff());--> statement-breakpoint
CREATE POLICY "Students record their own progress" ON "lesson_progress" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("lesson_progress"."student_id" = (select auth.uid()));--> statement-breakpoint
CREATE POLICY "Students clear their own progress" ON "lesson_progress" AS PERMISSIVE FOR DELETE TO "authenticated" USING ("lesson_progress"."student_id" = (select auth.uid()));--> statement-breakpoint
CREATE POLICY "Admins manage progress" ON "lesson_progress" AS PERMISSIVE FOR ALL TO "authenticated" USING (public.is_admin()) WITH CHECK (public.is_admin());--> statement-breakpoint
CREATE POLICY "Admins manage lesson versions" ON "lesson_versions" AS PERMISSIVE FOR ALL TO "authenticated" USING (public.is_admin()) WITH CHECK (public.is_admin());--> statement-breakpoint
CREATE POLICY "Students read published versions" ON "lesson_versions" AS PERMISSIVE FOR SELECT TO "authenticated" USING (exists (select 1 from public.lessons l where l.published_version_id = "lesson_versions"."id"));--> statement-breakpoint
CREATE POLICY "Admins manage lesson videos" ON "lesson_videos" AS PERMISSIVE FOR ALL TO "authenticated" USING (public.is_admin()) WITH CHECK (public.is_admin());--> statement-breakpoint
CREATE POLICY "Students read videos of published versions" ON "lesson_videos" AS PERMISSIVE FOR SELECT TO "authenticated" USING (exists (select 1 from public.lesson_versions v where v.id = "lesson_videos"."version_id"));--> statement-breakpoint
CREATE POLICY "Admins manage lessons" ON "lessons" AS PERMISSIVE FOR ALL TO "authenticated" USING (public.is_admin()) WITH CHECK (public.is_admin());--> statement-breakpoint
CREATE POLICY "Students read published lessons at their levels" ON "lessons" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("lessons"."status" = 'published' and public.can_access_level("lessons"."level"));