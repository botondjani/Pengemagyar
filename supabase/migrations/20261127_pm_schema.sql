-- PengeMagyar: minden objektum pm_ előtaggal, hogy ne ütközzön a projektben futó másik appal.
create table public.pm_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('teacher','student')),
  full_name text not null,
  grade text,
  track text,
  next_lesson_at timestamptz,
  next_lesson_note text,
  lesson_link text,
  teacher_message text,
  teacher_message_at timestamptz,
  created_at timestamptz not null default now()
);

create or replace function public.pm_is_teacher() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.pm_profiles where id = auth.uid() and role = 'teacher');
$$;
create or replace function public.pm_is_member() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.pm_profiles where id = auth.uid());
$$;

create table public.pm_terms (
  id bigint generated always as identity primary key,
  category text not null check (category in ('irodalom','nyelvtan')),
  term text not null,
  definition text not null,
  related text[] not null default '{}',
  created_at timestamptz not null default now(),
  unique (category, term)
);

create table public.pm_quiz (
  id bigint generated always as identity primary key,
  topic text not null,
  question text not null,
  options text[] not null,
  answer_index int not null,
  explanation text not null
);

create table public.pm_leads (
  id bigint generated always as identity primary key,
  name text not null check (char_length(name) between 1 and 100),
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 200),
  goal text not null check (goal in ('Érettségi','Felvételi','Év közbeni tanulás')),
  message text check (char_length(message) <= 2000),
  handled boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.pm_tasks (
  id bigint generated always as identity primary key,
  title text not null,
  topic text not null,
  level text not null,
  content text,
  file_path text,
  solution_path text,
  visibility text not null default 'students' check (visibility in ('students','public','bank')),
  created_at timestamptz not null default now()
);

create table public.pm_assignments (
  id bigint generated always as identity primary key,
  student_id uuid not null references public.pm_profiles(id) on delete cascade,
  title text not null,
  kind text not null default 'essay' check (kind in ('essay','task','outline','other')),
  instructions text,
  due_at date,
  task_id bigint references public.pm_tasks(id) on delete set null,
  file_path text,
  status text not null default 'assigned' check (status in ('assigned','submitted','needs_revision','accepted')),
  draft_text text,
  submission_text text,
  submission_file_path text,
  submitted_at timestamptz,
  ai_feedback jsonb,
  comments jsonb not null default '[]',
  score text,
  teacher_message text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.pm_assignments (student_id);

create table public.pm_materials (
  id bigint generated always as identity primary key,
  student_id uuid references public.pm_profiles(id) on delete cascade, -- null = minden diák
  title text not null,
  kind text not null check (kind in ('felvétel','jegyzet','feladatlap')),
  lesson_date date,
  url text,
  file_path text,
  created_at timestamptz not null default now()
);
create index on public.pm_materials (student_id);

create table public.pm_settings (
  key text primary key,
  value text not null
);

alter table public.pm_profiles enable row level security;
alter table public.pm_terms enable row level security;
alter table public.pm_quiz enable row level security;
alter table public.pm_leads enable row level security;
alter table public.pm_tasks enable row level security;
alter table public.pm_assignments enable row level security;
alter table public.pm_materials enable row level security;
alter table public.pm_settings enable row level security;

create policy pm_profiles_self on public.pm_profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.pm_is_teacher()));
create policy pm_profiles_teacher_write on public.pm_profiles for update to authenticated
  using ((select public.pm_is_teacher())) with check ((select public.pm_is_teacher()));

create policy pm_terms_read on public.pm_terms for select to anon, authenticated using (true);
create policy pm_terms_write on public.pm_terms for all to authenticated
  using ((select public.pm_is_teacher())) with check ((select public.pm_is_teacher()));
create policy pm_quiz_read on public.pm_quiz for select to anon, authenticated using (true);
create policy pm_quiz_write on public.pm_quiz for all to authenticated
  using ((select public.pm_is_teacher())) with check ((select public.pm_is_teacher()));

create policy pm_leads_insert on public.pm_leads for insert to anon, authenticated with check (handled = false);
create policy pm_leads_teacher on public.pm_leads for all to authenticated
  using ((select public.pm_is_teacher())) with check ((select public.pm_is_teacher()));

create policy pm_tasks_read on public.pm_tasks for select to anon, authenticated
  using (visibility = 'public'
         or (visibility = 'students' and (select public.pm_is_member()))
         or (select public.pm_is_teacher()));
create policy pm_tasks_write on public.pm_tasks for all to authenticated
  using ((select public.pm_is_teacher())) with check ((select public.pm_is_teacher()));

-- A diák csak olvas, írni RPC-n keresztül tud.
create policy pm_assign_read on public.pm_assignments for select to authenticated
  using (student_id = (select auth.uid()) or (select public.pm_is_teacher()));
create policy pm_assign_teacher on public.pm_assignments for all to authenticated
  using ((select public.pm_is_teacher())) with check ((select public.pm_is_teacher()));

create policy pm_materials_read on public.pm_materials for select to authenticated
  using ((student_id is null and (select public.pm_is_member())) or student_id = (select auth.uid()) or (select public.pm_is_teacher()));
create policy pm_materials_teacher on public.pm_materials for all to authenticated
  using ((select public.pm_is_teacher())) with check ((select public.pm_is_teacher()));

create policy pm_settings_read on public.pm_settings for select to authenticated using ((select public.pm_is_member()));
create policy pm_settings_write on public.pm_settings for all to authenticated
  using ((select public.pm_is_teacher())) with check ((select public.pm_is_teacher()));

create or replace function public.pm_save_draft(p_id bigint, p_text text, p_feedback jsonb default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.pm_assignments
     set draft_text = p_text,
         ai_feedback = coalesce(p_feedback, ai_feedback)
   where id = p_id and student_id = auth.uid() and status in ('assigned','needs_revision');
  if not found then raise exception 'Ez a feladat most nem szerkeszthető.'; end if;
end $$;

create or replace function public.pm_submit(p_id bigint, p_text text, p_file text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(trim(p_text),'') = '' and p_file is null then raise exception 'Üres beadás.'; end if;
  update public.pm_assignments
     set submission_text = p_text, draft_text = p_text,
         submission_file_path = coalesce(p_file, submission_file_path),
         status = 'submitted', submitted_at = now()
   where id = p_id and student_id = auth.uid() and status in ('assigned','needs_revision');
  if not found then raise exception 'Ez a feladat most nem adható be.'; end if;
end $$;

create or replace function public.pm_new_essay(p_title text, p_instructions text)
returns bigint language plpgsql security definer set search_path = '' as $$
declare v_id bigint;
begin
  if not exists (select 1 from public.pm_profiles where id = auth.uid() and role = 'student') then
    raise exception 'Csak diák indíthat esszét.';
  end if;
  insert into public.pm_assignments (student_id, title, kind, instructions)
  values (auth.uid(), left(coalesce(nullif(trim(p_title),''),'Saját esszé'),200), 'essay', left(p_instructions, 2000))
  returning id into v_id;
  return v_id;
end $$;

revoke execute on function public.pm_save_draft(bigint,text,jsonb), public.pm_submit(bigint,text,text), public.pm_new_essay(text,text) from public, anon;
grant execute on function public.pm_save_draft(bigint,text,jsonb), public.pm_submit(bigint,text,text), public.pm_new_essay(text,text) to authenticated;

insert into storage.buckets (id, name, public) values ('pm-files','pm-files', false)
on conflict (id) do nothing;

create policy pm_files_teacher on storage.objects for all to authenticated
  using (bucket_id = 'pm-files' and (select public.pm_is_teacher()))
  with check (bucket_id = 'pm-files' and (select public.pm_is_teacher()));
create policy pm_files_student_read on storage.objects for select to authenticated
  using (bucket_id = 'pm-files' and (select public.pm_is_member()) and (
    (storage.foldername(name))[1] = 'tasks'
    or ((storage.foldername(name))[1] in ('assignments','materials')
        and (storage.foldername(name))[2] in ((select auth.uid())::text, 'all'))));
create policy pm_files_student_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'pm-files' and (select public.pm_is_member())
    and (storage.foldername(name))[1] = 'assignments'
    and (storage.foldername(name))[2] = (select auth.uid())::text);
