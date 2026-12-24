-- Paani Alert: Supabase schema
-- Supabase > SQL Editor mein poora paste kar ke ek dafa Run karo.

create type fault_type as enum
  ('no_water', 'leak', 'dirty_water', 'broken_tap', 'filter', 'power', 'other');
create type report_status as enum ('new', 'assigned', 'fixed');
create type severity_level as enum ('low', 'medium', 'high');
create type staff_role as enum ('manager', 'technician');

-- ---------- Tables ----------

create table water_points (
  id         uuid primary key default gen_random_uuid(),
  code       text not null unique,          -- QR mein yehi code hota hai: /p/PA-001
  name       text not null,
  area       text not null,
  lat        double precision not null,
  lng        double precision not null,
  is_sample  boolean not null default false,
  created_at timestamptz not null default now()
);

create table staff (
  id        uuid primary key references auth.users (id) on delete cascade,
  full_name text not null,
  role      staff_role not null,
  area      text                             -- technician ka ilaqa
);

create table reports (
  id             uuid primary key default gen_random_uuid(),
  tracking_token uuid not null unique default gen_random_uuid(),
  water_point_id uuid not null references water_points (id),
  fault          fault_type not null,
  severity       severity_level not null default 'medium',
  note           text check (char_length(note) <= 500),
  ai_summary_ur  text,
  photo_path     text,
  fix_photo_path text,
  affected_count integer not null default 1, -- "mera bhi yahi masla hai"
  status         report_status not null default 'new',
  technician_id  uuid references staff (id) on delete set null,
  is_sample      boolean not null default false,
  created_at     timestamptz not null default now(),
  assigned_at    timestamptz,
  fixed_at       timestamptz,
  due_at         timestamptz not null default now() + interval '3 days'
);

-- Ek point par ek hi kharabi ki do khuli reports nahi ban saktin
create unique index one_open_report_per_fault
  on reports (water_point_id, fault) where status <> 'fixed';
create index reports_technician_idx on reports (technician_id, status);

-- ---------- Role helper ----------

create function is_manager() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from staff where id = auth.uid() and role = 'manager');
$$;

-- ---------- Functions ----------

-- Sirf server (service role) chalata hai. Nayi report banata hai, ya khuli
-- report mein ginti barhata hai. Usi ilaqe ke sab se kam masroof technician
-- ko khud assign karta hai; koi na mile to status 'new' rehta hai.
create function submit_report(
  p_code text, p_fault fault_type, p_severity severity_level,
  p_note text, p_ai_summary_ur text, p_photo_path text
) returns table (tracking_token uuid, merged boolean)
language plpgsql security definer set search_path = public as $$
declare
  v_point water_points;
  v_tech  uuid;
begin
  select * into v_point from water_points wp where wp.code = p_code;
  if not found then
    raise exception 'water point not found: %', p_code;
  end if;

  select s.id into v_tech
  from staff s
  left join reports r on r.technician_id = s.id and r.status = 'assigned'
  where s.role = 'technician' and s.area = v_point.area
  group by s.id
  order by count(r.id), s.id
  limit 1;

  return query
  insert into reports as r
    (water_point_id, fault, severity, note, ai_summary_ur, photo_path,
     technician_id, status, assigned_at)
  values
    (v_point.id, p_fault, p_severity, p_note, p_ai_summary_ur, p_photo_path,
     v_tech,
     case when v_tech is null then 'new' else 'assigned' end::report_status,
     case when v_tech is null then null else now() end)
  on conflict (water_point_id, fault) where status <> 'fixed'
    do update set affected_count = r.affected_count + 1,
                  -- pehli report baghair photo ke thi to yeh photo us mein lag jaye
                  photo_path = coalesce(r.photo_path, excluded.photo_path)
  returning r.tracking_token, r.affected_count > 1;
end $$;

-- "Mera bhi yahi masla hai" button (sirf server)
create function add_me_too(p_report_id uuid) returns uuid
language sql security definer set search_path = public as $$
  update reports set affected_count = affected_count + 1
  where id = p_report_id and status <> 'fixed'
  returning tracking_token;
$$;

-- Manager technician chunta ya badalta hai
create function assign_report(p_report_id uuid, p_technician_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_manager() then
    raise exception 'only a manager can assign';
  end if;
  if not exists (select 1 from staff where id = p_technician_id and role = 'technician') then
    raise exception 'not a technician';
  end if;
  update reports
  set technician_id = p_technician_id, status = 'assigned', assigned_at = now()
  where id = p_report_id and status <> 'fixed';
  if not found then
    raise exception 'open report not found';
  end if;
end $$;

-- Technician apna kaam band karta hai; photo lazmi hai
create function fix_report(p_report_id uuid, p_fix_photo_path text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(p_fix_photo_path, '') = '' then
    raise exception 'fix photo is required';
  end if;
  update reports
  set status = 'fixed', fixed_at = now(), fix_photo_path = p_fix_photo_path
  where id = p_report_id and status = 'assigned'
    and (technician_id = auth.uid() or is_manager());
  if not found then
    raise exception 'assigned report not found';
  end if;
end $$;

-- ---------- Dashboard views ----------

-- Map pins: green = theek, yellow = kaam jari, red = assign nahi hua ya 3 din guzar gaye
create view point_status with (security_invoker = true) as
select wp.id, wp.code, wp.name, wp.area, wp.lat, wp.lng,
       count(r.id) as open_reports,
       case
         when count(r.id) = 0 then 'green'
         when bool_or(r.status = 'new' or r.due_at < now()) then 'red'
         else 'yellow'
       end as color
from water_points wp
left join reports r on r.water_point_id = wp.id and r.status <> 'fixed'
group by wp.id;

-- Charts: sab se aam kharabi aur ausat repair time
create view fault_stats with (security_invoker = true) as
select fault,
       count(*) as total,
       round((avg(extract(epoch from fixed_at - created_at)) / 3600)::numeric, 1)
         as avg_repair_hours,
       round(100.0 * count(*) filter (where fixed_at <= due_at)
         / nullif(count(*) filter (where status = 'fixed'), 0)) as pct_within_3_days
from reports
group by fault;

-- ---------- Security ----------

alter table water_points enable row level security;
alter table staff        enable row level security;
alter table reports      enable row level security;

create policy "staff read points" on water_points for select to authenticated
  using (exists (select 1 from staff where id = auth.uid()));
create policy "read self or manager reads all" on staff for select to authenticated
  using (id = auth.uid() or is_manager());
create policy "own jobs or manager reads all" on reports for select to authenticated
  using (technician_id = auth.uid() or is_manager());
-- anon ke liye koi policy nahi: aam log sirf Next.js API ke zariye aate hain.

revoke all on water_points, staff, reports, point_status, fault_stats from anon, authenticated;
grant select on water_points, staff, reports, point_status, fault_stats to authenticated;
grant all on water_points, staff, reports to service_role;
grant select on point_status, fault_stats to service_role;

revoke execute on function
  submit_report(text, fault_type, severity_level, text, text, text),
  add_me_too(uuid), assign_report(uuid, uuid), fix_report(uuid, text)
  from public, anon, authenticated;
grant execute on function
  submit_report(text, fault_type, severity_level, text, text, text),
  add_me_too(uuid) to service_role;
grant execute on function assign_report(uuid, uuid), fix_report(uuid, text) to authenticated;

-- ---------- Photos (private bucket) ----------

insert into storage.buckets (id, name, public) values ('photos', 'photos', false);

create policy "staff view photos" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and exists (select 1 from public.staff where id = auth.uid()));
create policy "staff upload fix photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and name like 'fixes/%'
    and exists (select 1 from public.staff where id = auth.uid()));

-- ---------- Live updates ----------

alter publication supabase_realtime add table reports;
