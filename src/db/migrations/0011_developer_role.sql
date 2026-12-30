ALTER TYPE "public"."app_role" ADD VALUE 'developer';--> statement-breakpoint

-- Developer: sees and does everything an admin can, can preview the site as any account type,
-- and is hidden from the app's menus and lists. It can only be given or removed in the database:
--   update public.profiles set role = 'developer' where email = 'you@example.com';
--
-- Postgres can't use a newly added enum value in the same transaction, so these compare role
-- as text.

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  RETURN coalesce(public.current_app_role() IN ('admin', 'developer'), false);
END;
$$;
--> statement-breakpoint

CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS boolean
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  RETURN coalesce(public.current_app_role() IN ('admin', 'instructor', 'moderator', 'developer'), false);
END;
$$;
--> statement-breakpoint

-- Full access: staff (developer included), or a student with an active membership
CREATE OR REPLACE FUNCTION public.has_full_access()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = (SELECT auth.uid())
      AND (
        p.role::text IN ('admin', 'instructor', 'moderator', 'developer')
        OR (p.role::text = 'student' AND p.membership_status = 'active')
      )
  )
$$;
--> statement-breakpoint

-- ---------- Guard: who may change what on a profile ---
-- Changes made with no signed-in user (Supabase SQL Editor, migrations) are always allowed:
-- that's the only way to give or remove the Developer role.
CREATE OR REPLACE FUNCTION public.guard_profile_changes()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF (SELECT auth.uid()) IS NOT NULL THEN
    -- Nobody gives or removes the Developer role from inside the app
    IF (OLD.role::text = 'developer' OR NEW.role::text = 'developer') AND NEW.role IS DISTINCT FROM OLD.role THEN
      RAISE EXCEPTION 'The Developer role can only be changed in the database'
        USING ERRCODE = '42501';
    END IF;

    -- A developer's account is changed only by a developer
    IF OLD.role::text = 'developer' AND OLD.id <> (SELECT auth.uid())
       AND public.current_app_role() IS DISTINCT FROM 'developer' THEN
      RAISE EXCEPTION 'This account can only be changed in the database'
        USING ERRCODE = '42501';
    END IF;

    IF NOT public.is_admin() THEN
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
  END IF;

  NEW.updated_at := now();
  RETURN NEW;
END;
$$;
