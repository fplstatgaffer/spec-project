-- 0004_seed_departments.sql
-- The app needs departments before anyone can sign up. Safe to run twice.

insert into public.departments (name)
values ('Sales'), ('Marketing'), ('Finance'), ('HR'), ('IT')
on conflict (name) do nothing;
