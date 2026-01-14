-- Enable necessary extensions
create extension if not exists "uuid-ossp";

-- Enums
create type user_role as enum ('admin', 'member');
create type task_status as enum ('todo', 'in_progress', 'review', 'done', 'canceled');
create type sprint_status as enum ('planned', 'active', 'completed');

-- Profiles Table (Extends auth.users)
create table profiles (
  id uuid references auth.users(id) on delete cascade not null primary key,
  email text not null,
  full_name text,
  role user_role default 'member'::user_role not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Projects Table
create table projects (
  id uuid default uuid_generate_v4() primary key,
  name text not null,
  description text,
  status text default 'active', -- simple text status for project level
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Sprints Table
create table sprints (
  id uuid default uuid_generate_v4() primary key,
  project_id uuid references projects(id) on delete cascade not null,
  name text not null, -- e.g., "Sprint 1"
  start_date date not null,
  end_date date not null,
  status sprint_status default 'planned'::sprint_status not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Features Table (Group tasks)
create table features (
  id uuid default uuid_generate_v4() primary key,
  project_id uuid references projects(id) on delete cascade not null,
  title text not null,
  description text,
  status text default 'open',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Tasks Table
create table tasks (
  id uuid default uuid_generate_v4() primary key,
  project_id uuid references projects(id) on delete cascade not null,
  sprint_id uuid references sprints(id) on delete set null,
  feature_id uuid references features(id) on delete set null,
  assignee_id uuid references profiles(id) on delete set null,
  title text not null,
  description text,
  status task_status default 'todo'::task_status not null,
  priority text default 'medium', -- low, medium, high, urgent
  due_date timestamp with time zone,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Task Notes (Comments)
create table task_notes (
  id uuid default uuid_generate_v4() primary key,
  task_id uuid references tasks(id) on delete cascade not null,
  user_id uuid references profiles(id) on delete cascade not null,
  content text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Indexes
create index tasks_project_id_idx on tasks(project_id);
create index tasks_sprint_id_idx on tasks(sprint_id);
create index tasks_assignee_id_idx on tasks(assignee_id);
create index features_project_id_idx on features(project_id);
create index sprints_project_id_idx on sprints(project_id);

-- RLS Enable
alter table profiles enable row level security;
alter table projects enable row level security;
alter table sprints enable row level security;
alter table features enable row level security;
alter table tasks enable row level security;
alter table task_notes enable row level security;

-- Function to handle new user signup (auto-create profile)
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (new.id, new.email, new.raw_user_meta_data->>'full_name', 'member');
  return new;
end;
$$ language plpgsql security definer;

-- Trigger for new user
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Standard RLS Policies (Draft - Internal usage assumed)
-- 'admin' can do everything.
-- 'member' can view everything (transparency) but only edit specific things.
-- specific edit policies to be refined, starting with "authenticated can view all".

-- READ Policies (Allow all authenticated users to read)
create policy "Allow read access for authenticated users" on profiles for select using (auth.role() = 'authenticated');
create policy "Allow read access for authenticated users" on projects for select using (auth.role() = 'authenticated');
create policy "Allow read access for authenticated users" on sprints for select using (auth.role() = 'authenticated');
create policy "Allow read access for authenticated users" on features for select using (auth.role() = 'authenticated');
create policy "Allow read access for authenticated users" on tasks for select using (auth.role() = 'authenticated');
create policy "Allow read access for authenticated users" on task_notes for select using (auth.role() = 'authenticated');

-- WRITE Policies (Start restricted, Admin only for structural, Members can update tasks)

-- Helper function to check role
create or replace function is_admin()
returns boolean as $$
begin
  return exists (
    select 1 from profiles
    where id = auth.uid() and role = 'admin'
  );
end;
$$ language plpgsql security definer;

-- Project/Sprint/Feature: Only Admin can insert/update/delete
create policy "Allow admin full access" on projects for all using (is_admin());
create policy "Allow admin full access" on sprints for all using (is_admin());
create policy "Allow admin full access" on features for all using (is_admin());

-- Tasks: Admin full access; Members can create and update
create policy "Allow admin full access" on tasks for all using (is_admin());
create policy "Allow members to create tasks" on tasks for insert with check (auth.role() = 'authenticated'); 
create policy "Allow members to update tasks" on tasks for update using (auth.role() = 'authenticated'); 

-- Profiles: Users can update their own profile
create policy "Users can update own profile" on profiles for update using (auth.uid() = id);

-- Notes: Authenticated can create, Authors can delete/edit
create policy "Allow authenticated to create notes" on task_notes for insert with check (auth.role() = 'authenticated');
create policy "Users can manage own notes" on task_notes for all using (auth.uid() = user_id);

