import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

// Load .env.local manually (no dotenv dependency)
const envPath = join(dirname(fileURLToPath(import.meta.url)), "..", ".env.local");
for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (m) process.env[m[1]] = m[2].trim();
}

const PROJECT_REF = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname.split(".")[0];
const TOKEN = process.env.SUPABASE_ACCESS_TOKEN;

const sql = `
create table if not exists countries (
  id bigint generated always as identity primary key,
  name text not null,
  code text unique not null,
  continent text not null
);

create table if not exists destinations (
  id bigint generated always as identity primary key,
  country_id bigint not null references countries(id) on delete cascade,
  city text not null,
  latitude numeric(9,5) not null,
  longitude numeric(9,5) not null,
  description text
);

create table if not exists trips (
  id bigint generated always as identity primary key,
  name text not null,
  start_date date,
  end_date date
);

create table if not exists trip_stops (
  id bigint generated always as identity primary key,
  trip_id bigint not null references trips(id) on delete cascade,
  destination_id bigint not null references destinations(id) on delete cascade,
  position int not null,
  unique (trip_id, position)
);

alter table countries disable row level security;
alter table destinations disable row level security;
alter table trips disable row level security;
alter table trip_stops disable row level security;

insert into countries (name, code, continent)
select * from (values
  ('Indonesia', 'ID', 'Asia'),
  ('Singapore', 'SG', 'Asia'),
  ('Japan', 'JP', 'Asia'),
  ('Thailand', 'TH', 'Asia'),
  ('Vietnam', 'VN', 'Asia')
) as t(name, code, continent)
where not exists (select 1 from countries);

insert into destinations (country_id, city, latitude, longitude, description)
select c.id, v.city, v.lat, v.lng, v.descr
from (values
  ('ID', 'Bali', -8.40952, 115.18892, 'Pulau Dewata, pantai dan sawah terasering'),
  ('SG', 'Marina Bay', 1.28361, 103.86056, 'Ikon kota Singapura dengan Merlion'),
  ('JP', 'Tokyo', 35.67619, 139.65031, 'Ibu kota Jepang, sibuk dan modern'),
  ('TH', 'Bangkok', 13.75633, 100.50177, 'Kota ramai dengan kuil emas'),
  ('VN', 'Ho Chi Minh City', 10.82306, 106.62972, 'Pusat ekonomi Vietnam selatan')
) as v(code, city, lat, lng, descr)
join countries c on c.code = v.code
where not exists (select 1 from destinations);

insert into trips (name, start_date, end_date)
select 'Asia Backpacking', '2026-01-10', '2026-02-20'
where not exists (select 1 from trips);

insert into trip_stops (trip_id, destination_id, position)
select t.id, d.id, v.pos
from (values
  ('Bali', 1),
  ('Marina Bay', 2),
  ('Bangkok', 3),
  ('Ho Chi Minh City', 4),
  ('Tokyo', 5)
) as v(city, pos)
join destinations d on d.city = v.city
cross join (select id from trips order by id limit 1) t
where not exists (select 1 from trip_stops);

grant select, insert, update, delete on all tables in schema public to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;
`;

const res = await fetch(
  `https://api.supabase.com/v1/projects/${PROJECT_REF}/database/query`,
  {
    method: "POST",
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query: sql }),
  }
);

const text = await res.text();
console.log("STATUS:", res.status);
console.log(text);
if (!res.ok) process.exit(1);
