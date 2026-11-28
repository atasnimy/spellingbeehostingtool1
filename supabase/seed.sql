-- Seed users must be created in Supabase Auth first.
-- This file links Supabase Auth users to fictional platform profiles after signup.
-- Replace the placeholder UUIDs only after creating the corresponding Auth users.

insert into public.participants (participant_id,display_name,grade,status)
values
('PT-101','Ava Chen','6','Active'),
('PT-102','Noah Williams','6','Active'),
('PT-103','Mia Patel','7','Active'),
('PT-104','Leo Martin','7','Active'),
('PT-105','Zoe Davis','8','Active')
on conflict (participant_id) do update set display_name=excluded.display_name,grade=excluded.grade,status=excluded.status;
