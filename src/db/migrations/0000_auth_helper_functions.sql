-- Helper functions used by the security rules on profiles (and future tables).
-- Written by hand: Drizzle's schema can't describe functions.
--
-- They run with "security definer" so they can read profiles without triggering
-- profiles' own security rules (which call them, and would otherwise loop forever).
-- They're plpgsql so they can be created before the profiles table exists
-- (the security rules in 0001 need them to exist first).

CREATE OR REPLACE FUNCTION public.current_app_role()
RETURNS text
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  RETURN (SELECT role::text FROM public.profiles WHERE id = (SELECT auth.uid()));
END;
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  RETURN coalesce(public.current_app_role() = 'admin', false);
END;
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS boolean
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  RETURN coalesce(public.current_app_role() IN ('admin', 'instructor', 'moderator'), false);
END;
$$;
