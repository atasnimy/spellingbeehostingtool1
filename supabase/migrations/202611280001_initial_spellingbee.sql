-- SpellMaster Bee initial hosted migration
-- Preserves existing tables; role-safe profile creation and seed participants.

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path=public as $$
declare
  requested_role text := coalesce(new.raw_user_meta_data->>'role','student');
begin
  if requested_role not in ('admin','judge','teacher','parent','student') then
    requested_role := 'student';
  end if;
  insert into public.profiles(id,name,email,role)
  values(
    new.id,
    coalesce(new.raw_user_meta_data->>'name','New User'),
    coalesce(new.email,''),
    requested_role::public.app_role
  )
  on conflict(id) do update set name=excluded.name,email=excluded.email,role=excluded.role;
  return new;
end;
$$;

insert into public.participants(participant_id,display_name,grade,status)
values
('PT-101','Ava Chen','6','Active'),
('PT-102','Noah Williams','6','Active'),
('PT-103','Mia Patel','7','Active'),
('PT-104','Leo Martin','7','Active'),
('PT-105','Zoe Davis','8','Active'),
('PT-106','Eli Brooks','5','Active'),
('PT-107','Lily Evans','6','Active')
on conflict(participant_id) do update
set display_name=excluded.display_name,grade=excluded.grade,status=excluded.status;

-- Allow administrators to change another profile role.
drop policy if exists "profiles update admin" on public.profiles;
create policy "profiles update admin" on public.profiles
  for update
  using (public.current_role()='admin')
  with check (public.current_role()='admin');
