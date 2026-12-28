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

alter table accounts enable row level security;
alter table transactions enable row level security;
alter table categories enable row level security;

create policy "own_accounts" on accounts for all using (user_uuid = auth.uid()) with check (user_uuid = auth.uid());
create policy "own_transactions" on transactions for all using (user_uuid = auth.uid()) with check (user_uuid = auth.uid());
create policy "public_categories" on categories for select using (true);

insert into categories (name, icon) values
  ('Makan', '🍽️'),
  ('Transport', '🚗'),
  ('Belanja', '🛒'),
  ('Gaji', '💰'),
  ('Hiburan', '🎮'),
  ('Lain-lain', '📦')
on conflict do nothing;

grant usage, select on all sequences in schema public to authenticated;
grant select, insert, update, delete on table public.transactions to authenticated;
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
