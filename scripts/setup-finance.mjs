import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const envPath = join(dirname(fileURLToPath(import.meta.url)), "..", ".env.local");
for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (m) process.env[m[1]] = m[2].trim();
}

const PROJECT_REF = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname.split(".")[0];
const TOKEN = process.env.SUPABASE_ACCESS_TOKEN;

const sql = `
create table if not exists accounts (
  id bigint generated always as identity primary key,
  name text not null,
  balance decimal(12,2) default 0,
  created_at timestamptz default now(),
  user_uuid uuid references auth.users(id) on delete cascade
);

create table if not exists transactions (
  id bigint generated always as identity primary key,
  user_uuid uuid references auth.users(id) on delete cascade not null,
  account_id bigint references accounts(id) on delete cascade,
  amount decimal(12,2) not null,
  type text not null check (type in ('income', 'expense')),
  category text,
  description text,
  created_at timestamptz default now()
);

create table if not exists categories (
  id bigint generated always as identity primary key,
  name text not null,
  icon text
);

create table if not exists payment_schedules (
  id bigint generated always as identity primary key,
  user_uuid uuid references auth.users(id) on delete cascade not null,
  account_id bigint references accounts(id) on delete set null,
  title text not null,
  amount decimal(12,2) not null check (amount > 0),
  due_date date not null,
  frequency text not null check (frequency in ('once', 'monthly')),
  created_at timestamptz default now()
);

alter table accounts enable row level security;
alter table transactions enable row level security;
alter table categories enable row level security;
alter table payment_schedules enable row level security;

drop policy if exists "own_accounts" on accounts;
create policy "own_accounts" on accounts for all using (user_uuid = auth.uid()) with check (user_uuid = auth.uid());
drop policy if exists "own_transactions" on transactions;
create policy "own_transactions" on transactions for all using (user_uuid = auth.uid()) with check (user_uuid = auth.uid());
drop policy if exists "public_categories" on categories;
create policy "public_categories" on categories for select using (true);
drop policy if exists "own_payment_schedules" on payment_schedules;
create policy "own_payment_schedules" on payment_schedules for all using (user_uuid = auth.uid()) with check (user_uuid = auth.uid());

create or replace function public.mark_payment_schedule_paid(schedule_id bigint)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  schedule public.payment_schedules%rowtype;
  next_due date;
begin
  select * into schedule
  from public.payment_schedules
  where id = schedule_id and user_uuid = (select auth.uid())
  for update;

  if not found then
    raise exception 'Jadwal pembayaran tidak ditemukan atau akses ditolak';
  end if;

  if schedule.account_id is null then
    raise exception 'Pilih rekening pada jadwal sebelum menandai pembayaran';
  end if;

  if not exists (
    select 1 from public.accounts
    where id = schedule.account_id and user_uuid = schedule.user_uuid
  ) then
    raise exception 'Rekening pembayaran tidak ditemukan atau akses ditolak';
  end if;

  insert into public.transactions (user_uuid, account_id, amount, type, description)
  values (schedule.user_uuid, schedule.account_id, schedule.amount, 'expense', 'Pembayaran: ' || schedule.title);

  if schedule.frequency = 'monthly' then
    next_due := (schedule.due_date + interval '1 month')::date;
    if schedule.due_date = (date_trunc('month', schedule.due_date::timestamp) + interval '1 month - 1 day')::date
      or extract(day from schedule.due_date) > extract(day from next_due) then
      next_due := (date_trunc('month', next_due::timestamp) + interval '1 month - 1 day')::date;
    end if;
    update public.payment_schedules set due_date = next_due where id = schedule.id;
  else
    delete from public.payment_schedules where id = schedule.id;
  end if;
end;
$$;

revoke all on function public.mark_payment_schedule_paid(bigint) from public, anon;
grant execute on function public.mark_payment_schedule_paid(bigint) to authenticated;

insert into categories (name, icon)
select defaults.name, defaults.icon
from (values
  ('Makan', '🍽️'),
  ('Transport', '🚗'),
  ('Belanja', '🛒'),
  ('Gaji', '💰'),
  ('Hiburan', '🎮'),
  ('Lain-lain', '📦')
) as defaults(name, icon)
where not exists (
  select 1 from categories where categories.name = defaults.name
);

grant usage, select on all sequences in schema public to authenticated;
grant select, insert, update, delete on table public.accounts to authenticated;
grant select, insert, update, delete on table public.transactions to authenticated;
grant select, insert, update, delete on table public.payment_schedules to authenticated;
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
