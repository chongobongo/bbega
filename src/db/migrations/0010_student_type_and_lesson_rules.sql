CREATE TYPE "public"."student_type" AS ENUM('online', 'in_person');--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "student_type" "student_type";--> statement-breakpoint
DROP POLICY "Students read published versions" ON "lesson_versions" CASCADE;--> statement-breakpoint
DROP POLICY "Students read published lessons at their levels" ON "lessons" CASCADE;--> statement-breakpoint
CREATE POLICY "Students read published versions they can open" ON "lesson_versions" AS PERMISSIVE FOR SELECT TO "authenticated" USING (exists (select 1 from public.lessons l where l.published_version_id = "lesson_versions"."id" and l.status = 'published' and public.can_open_lesson(l.number, l.part)));--> statement-breakpoint
CREATE POLICY "Signed-in users read published lessons" ON "lessons" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("lessons"."status" = 'published');--> statement-breakpoint
ALTER POLICY "Students record their own progress" ON "lesson_progress" TO authenticated WITH CHECK ("lesson_progress"."student_id" = (select auth.uid()) and exists (select 1 from public.lessons l where l.id = "lesson_progress"."lesson_id" and l.status = 'published' and public.can_open_lesson(l.number, l.part)));--> statement-breakpoint
-- Everyone who was a member (now a student) was an online student
UPDATE "profiles" SET "student_type" = 'online' WHERE "role" = 'student' AND "student_type" IS NULL;
