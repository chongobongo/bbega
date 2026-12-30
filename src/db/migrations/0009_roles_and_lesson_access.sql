-- New account types and lesson access (December 30). Written by hand.
--
-- Account types:
--   trial  -> free_member : signed up, hasn't joined yet
--   member -> student     : a paying student, online or in-person (student_type, added in 0010)
-- Renaming an enum value keeps every existing row: trial accounts become free members and
-- members become students straight away.
--
-- Lesson access, replacing "your level and the levels below it":
--   * staff open every lesson
--   * a student with an active membership opens every published lesson, at every level
--   * anyone signed in opens Lesson 1 of each level (the free lessons)
--   * anyone signed in can see the published lesson list (titles, covers), so locked lessons
--     can show what they're missing; the content (notes, tab, videos) stays locked.

ALTER TYPE public.app_role RENAME VALUE 'trial' TO 'free_member';
--> statement-breakpoint
ALTER TYPE public.app_role RENAME VALUE 'member' TO 'student';
--> statement-breakpoint

-- Students with full access: staff, or a student with an active membership
CREATE OR REPLACE FUNCTION public.has_full_access()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = (SELECT auth.uid())
      AND (
        p.role IN ('admin', 'instructor', 'moderator')
        OR (p.role = 'student' AND p.membership_status = 'active')
      )
  )
$$;
--> statement-breakpoint

-- True when the signed-in user may open this lesson's content
CREATE OR REPLACE FUNCTION public.can_open_lesson(lesson_number integer, lesson_part integer)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT (SELECT auth.uid()) IS NOT NULL
    AND (public.has_full_access() OR (lesson_number = 1 AND coalesce(lesson_part, 0) = 0))
$$;
--> statement-breakpoint

-- Kept so older code keeps working: levels no longer lock anything, so this is now
-- "may this person open lessons in general" (staff or an active student)
CREATE OR REPLACE FUNCTION public.can_access_level(required public.skill_level)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT public.has_full_access()
$$;
--> statement-breakpoint

-- The published lesson list for any signed-in user: titles, descriptions, covers and whether
-- this user can open each one. Never notes, tab or playable video links (covers are signed
-- by the server, and a signed playback ID can't be played without a token).
CREATE OR REPLACE FUNCTION public.lesson_catalog(only_level public.skill_level DEFAULT NULL)
RETURNS TABLE (
  id uuid,
  level public.skill_level,
  number integer,
  part integer,
  title text,
  description text,
  can_open boolean,
  playback_id text,
  cover_time_seconds integer,
  duration_seconds integer
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT l.id, l.level, l.number, l.part, v.title, v.description,
    public.can_open_lesson(l.number, l.part),
    vd.playback_id, vd.cover_time_seconds, vd.duration_seconds
  FROM public.lessons l
  JOIN public.lesson_versions v ON v.id = l.published_version_id
  LEFT JOIN LATERAL (
    SELECT x.playback_id, x.cover_time_seconds, x.duration_seconds
    FROM public.lesson_videos x
    WHERE x.version_id = v.id AND x.kind = 'main' AND x.status = 'ready'
    LIMIT 1
  ) vd ON true
  WHERE (SELECT auth.uid()) IS NOT NULL
    AND l.status = 'published'
    AND (only_level IS NULL OR l.level = only_level)
  ORDER BY l.level, l.number, l.part
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.lesson_catalog(public.skill_level) FROM public, anon;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.lesson_catalog(public.skill_level) TO authenticated;
--> statement-breakpoint

-- Instructor My Students (from 0008), with the new names
CREATE OR REPLACE FUNCTION public.staff_student_activity()
RETURNS TABLE (id uuid, last_sign_in_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF NOT public.is_staff() THEN
    RAISE EXCEPTION 'Only staff can read student activity' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
    SELECT u.id, u.last_sign_in_at
    FROM auth.users u
    JOIN public.profiles p ON p.id = u.id
    WHERE p.role IN ('student', 'free_member');
END;
$$;
--> statement-breakpoint

-- Only admins change role, student type, level, membership or email (student_type is added in 0010)
CREATE OR REPLACE FUNCTION public.guard_profile_changes()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF (SELECT auth.uid()) IS NOT NULL AND NOT public.is_admin() THEN
    IF NEW.role IS DISTINCT FROM OLD.role
       OR NEW.student_type IS DISTINCT FROM OLD.student_type
       OR NEW.level IS DISTINCT FROM OLD.level
       OR NEW.membership_status IS DISTINCT FROM OLD.membership_status
       OR NEW.email IS DISTINCT FROM OLD.email
       OR NEW.id IS DISTINCT FROM OLD.id THEN
      RAISE EXCEPTION 'Only an admin can change role, student type, level, membership status or email'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  NEW.updated_at := now();
  RETURN NEW;
END;
$$;
