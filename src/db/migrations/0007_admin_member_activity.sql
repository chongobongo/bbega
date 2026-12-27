-- Sign-in activity for the admin Data tab, written by hand (Drizzle's schema can't describe functions).
--
-- Supabase keeps sign-in times and email confirmation in auth.users, which signed-in users can't
-- read. This function hands admins only those three facts for every account, and nothing else
-- (no passwords, tokens or metadata). Anyone who isn't an admin gets an error.
CREATE OR REPLACE FUNCTION public.admin_member_activity()
RETURNS TABLE (id uuid, last_sign_in_at timestamptz, email_confirmed_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only admins can read member activity' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY SELECT u.id, u.last_sign_in_at, u.email_confirmed_at FROM auth.users u;
END;
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.admin_member_activity() FROM public, anon;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.admin_member_activity() TO authenticated;
