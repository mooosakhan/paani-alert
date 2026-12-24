-- Paani Alert: SAMPLE DATA. Yeh Saylani ka asli data nahi hai.
-- Pehle Supabase > Authentication > Users mein yeh 3 users banao:
--   manager@paani.test, tech1@paani.test, tech2@paani.test
-- Phir yeh file Run karo.

insert into staff (id, full_name, role, area)
select u.id, v.full_name, v.role::staff_role, v.area
from (values
  ('manager@paani.test', 'Demo Manager',      'manager',    null),
  ('tech1@paani.test',   'Demo Technician 1', 'technician', 'Korangi'),
  ('tech2@paani.test',   'Demo Technician 2', 'technician', 'Lyari')
) as v (email, full_name, role, area)
join auth.users u on u.email = v.email;

-- Coordinates ilaqe ke andazan hain
insert into water_points (code, name, area, lat, lng, is_sample) values
  ('PA-001', 'Sample Point Korangi 1',   'Korangi',         24.8300, 67.1300, true),
  ('PA-002', 'Sample Point Korangi 2',   'Korangi',         24.8390, 67.1420, true),
  ('PA-003', 'Sample Point Lyari 1',     'Lyari',           24.8720, 66.9950, true),
  ('PA-004', 'Sample Point Lyari 2',     'Lyari',           24.8650, 66.9890, true),
  ('PA-005', 'Sample Point Orangi',      'Orangi',          24.9480, 66.9900, true),
  ('PA-006', 'Sample Point Baldia',      'Baldia',          24.9150, 66.9600, true),
  ('PA-007', 'Sample Point Landhi',      'Landhi',          24.8450, 67.1900, true),
  ('PA-008', 'Sample Point Malir',       'Malir',           24.8930, 67.2050, true),
  ('PA-009', 'Sample Point Nazimabad',   'Nazimabad',       24.9120, 67.0310, true),
  ('PA-010', 'Sample Point Gulshan',     'Gulshan-e-Iqbal', 24.9200, 67.0920, true);

-- Charts ke liye purani, theek ho chuki reports
insert into reports
  (water_point_id, fault, severity, status, affected_count, is_sample,
   created_at, assigned_at, fixed_at, due_at)
select wp.id, v.fault::fault_type, 'medium', 'fixed', v.people, true,
       t.start, t.start + interval '2 hours',
       t.start + make_interval(hours => v.hours), t.start + interval '3 days'
from (values
  ('PA-001', 'filter',      20, 30, 6), ('PA-002', 'filter',     18, 52, 3),
  ('PA-003', 'leak',        16, 20, 4), ('PA-005', 'filter',     15, 80, 9),
  ('PA-006', 'power',       12, 12, 5), ('PA-007', 'broken_tap', 11, 26, 2),
  ('PA-008', 'dirty_water', 10, 44, 7), ('PA-009', 'leak',        8, 96, 3),
  ('PA-010', 'no_water',     7, 18, 8), ('PA-004', 'filter',      5, 40, 4)
) as v (code, fault, days_ago, hours, people)
join water_points wp on wp.code = v.code
cross join lateral (select now() - make_interval(days => v.days_ago) as start) t;

-- Khuli reports: ek der se (laal), ek nayi (laal)
insert into reports
  (water_point_id, fault, severity, status, affected_count, is_sample, created_at, due_at)
select wp.id, v.fault::fault_type, 'high', 'new', v.people, true,
       now() - make_interval(hours => v.hours_ago),
       now() - make_interval(hours => v.hours_ago) + interval '3 days'
from (values ('PA-005', 'no_water', 90, 11), ('PA-008', 'leak', 5, 2))
  as v (code, fault, hours_ago, people)
join water_points wp on wp.code = v.code;
