-- When students last signed in, for the instructor dashboard's My Students list.
-- Written by hand (Drizzle's schema can't describe functions).
--
-- Like admin_member_activity (0007), but for any staff member (admin, instructor, moderator) and
-- only for students (members and trial members), and only the last sign-in time.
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
    WHERE p.role IN ('member', 'trial');
END;
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.staff_student_activity() FROM public, anon;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.staff_student_activity() TO authenticated;
