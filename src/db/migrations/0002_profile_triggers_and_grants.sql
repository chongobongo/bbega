-- Triggers, level-access functions and permissions for profiles.
-- Written by hand: Drizzle's schema can't describe triggers, functions or grants.

-- Signed-out visitors get nothing from profiles.
REVOKE ALL ON public.profiles FROM anon;
--> statement-breakpoint

-- ---------- Level access -------------------------------------------------
-- Beginner = 1, Intermediate = 2, Advanced = 3
CREATE OR REPLACE FUNCTION public.level_rank(lvl public.skill_level)
RETURNS int
LANGUAGE sql IMMUTABLE SET search_path = ''
AS $$
  SELECT CASE lvl WHEN 'beginner' THEN 1 WHEN 'intermediate' THEN 2 WHEN 'advanced' THEN 3 END
$$;
--> statement-breakpoint

-- True when the signed-in user may open lessons of the given level:
--   staff open every level; an active member opens their level and every level below it;
--   trial accounts and lapsed members open none. Lesson tables use this in their rules.
CREATE OR REPLACE FUNCTION public.can_access_level(required public.skill_level)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = (SELECT auth.uid())
      AND (
        p.role IN ('admin', 'instructor', 'moderator')
        OR (
          p.role = 'member'
          AND p.membership_status = 'active'
          AND p.level IS NOT NULL
          AND public.level_rank(p.level) >= public.level_rank(required)
        )
      )
  )
$$;
--> statement-breakpoint

-- ---------- Guard: only admins change role, level, membership or email ---
-- Changes made with no signed-in user (Supabase SQL Editor, migrations) are allowed,
-- which is how the first admin is created.
CREATE OR REPLACE FUNCTION public.guard_profile_changes()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF (SELECT auth.uid()) IS NOT NULL AND NOT public.is_admin() THEN
    IF NEW.role IS DISTINCT FROM OLD.role
       OR NEW.level IS DISTINCT FROM OLD.level
       OR NEW.membership_status IS DISTINCT FROM OLD.membership_status
       OR NEW.email IS DISTINCT FROM OLD.email
       OR NEW.id IS DISTINCT FROM OLD.id THEN
      RAISE EXCEPTION 'Only an admin can change role, level, membership status or email'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  NEW.updated_at := now();
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER profiles_guard_changes
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_profile_changes();
--> statement-breakpoint

-- ---------- Create a profile for every new sign-up ------------------------
-- New accounts start as "trial" with no level and no membership.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, display_name)
  VALUES (NEW.id, NEW.email, nullif(trim(NEW.raw_user_meta_data ->> 'display_name'), ''));
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ==========================================================================
-- AFTER MIGRATING: make yourself the first admin. Sign up on the site, confirm
-- your email, then run this in Supabase's SQL Editor with your email:
--
--   update public.profiles set role = 'admin' where email = 'you@example.com';
-- ==========================================================================
