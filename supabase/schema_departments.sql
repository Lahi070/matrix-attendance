-- Isolated tables for Knitting, RMW, FG, and Quality departments
-- Does NOT modify or interfere with existing Sewing tables (modules, team_members, attendance)

create table if not exists dept_units (
    id uuid primary key default gen_random_uuid(),
    department text not null check (department in ('knitting', 'rmw', 'fg', 'sewing_quality', 'knitting_quality')),
    shift text check (shift in ('General', 'A', 'B', 'C') or shift is null),
    sub_section text check (sub_section in ('Operations', 'Technical') or sub_section is null),
    name text not null,
    responsible_leader text,
    is_active boolean default true,
    created_at timestamp with time zone default now(),
    unique(department, shift, sub_section)
);

create table if not exists dept_members (
    id uuid primary key default gen_random_uuid(),
    name text not null,
    epf text not null,
    gender text check (gender in ('Male', 'Female', 'N/A')) default 'N/A',
    role text check (role in ('Team Member', 'Group Leader', 'Team Leader', 'Staff')) not null,
    unit_id uuid references dept_units(id) on delete cascade,
    department text not null,
    shift text,
    sub_section text,
    created_at timestamp with time zone default now()
);

create table if not exists dept_attendance (
    id uuid primary key default gen_random_uuid(),
    date date not null default current_date,
    unit_id uuid references dept_units(id) on delete cascade,
    member_id uuid references dept_members(id) on delete cascade,
    status text not null check (status in ('Present', 'Absent')),
    category text,
    reason_id uuid references absence_reasons(id),
    created_at timestamp with time zone default now(),
    unique(date, member_id)
);

-- Enable RLS with open anon/authenticated access (matching existing tables)
alter table dept_units enable row level security;
alter table dept_members enable row level security;
alter table dept_attendance enable row level security;

drop policy if exists "Allow public all access to dept_units" on dept_units;
create policy "Allow public all access to dept_units" on dept_units for all to anon, authenticated using (true) with check (true);

drop policy if exists "Allow public all access to dept_members" on dept_members;
create policy "Allow public all access to dept_members" on dept_members for all to anon, authenticated using (true) with check (true);

drop policy if exists "Allow public all access to dept_attendance" on dept_attendance;
create policy "Allow public all access to dept_attendance" on dept_attendance for all to anon, authenticated using (true) with check (true);

-- Seed standard units
insert into dept_units (department, shift, sub_section, name, is_active) values
  ('knitting', 'General', 'Operations', 'Knitting - General Shift (Operations)', true),
  ('knitting', 'General', 'Technical',  'Knitting - General Shift (Technical)', true),
  ('knitting', 'A',       'Operations', 'Knitting - Shift A (Operations)', true),
  ('knitting', 'A',       'Technical',  'Knitting - Shift A (Technical)', true),
  ('knitting', 'B',       'Operations', 'Knitting - Shift B (Operations)', true),
  ('knitting', 'B',       'Technical',  'Knitting - Shift B (Technical)', true),
  ('knitting', 'C',       'Operations', 'Knitting - Shift C (Operations)', true),
  ('knitting', 'C',       'Technical',  'Knitting - Shift C (Technical)', true),
  ('rmw',      null,      null,         'Raw Material Warehouse (RMW)', true),
  ('fg',       null,      null,         'Finished Goods (FG)', true),
  ('sewing_quality',   'General', null, 'Sewing Quality (General Shift)', true),
  ('knitting_quality', 'General', null, 'Knitting Quality - General Shift', true),
  ('knitting_quality', 'A',       null, 'Knitting Quality - Shift A', true),
  ('knitting_quality', 'B',       null, 'Knitting Quality - Shift B', true),
  ('knitting_quality', 'C',       null, 'Knitting Quality - Shift C', true)
on conflict do nothing;
