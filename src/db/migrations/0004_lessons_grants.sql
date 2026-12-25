-- Signed-out visitors get nothing from the lesson tables.
-- Written by hand: Drizzle's schema can't describe grants.
REVOKE ALL ON public.lessons FROM anon;
--> statement-breakpoint
REVOKE ALL ON public.lesson_versions FROM anon;
--> statement-breakpoint
REVOKE ALL ON public.lesson_videos FROM anon;
--> statement-breakpoint
REVOKE ALL ON public.lesson_history FROM anon;
--> statement-breakpoint
REVOKE ALL ON public.lesson_progress FROM anon;
