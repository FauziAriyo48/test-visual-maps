import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const envPath = join(dirname(fileURLToPath(import.meta.url)), "..", ".env.local");
for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
  const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (match) process.env[match[1]] = match[2].trim();
}

if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_ACCESS_TOKEN) {
  console.error("NEXT_PUBLIC_SUPABASE_URL dan SUPABASE_ACCESS_TOKEN wajib ada di .env.local.");
  process.exit(1);
}

const projectRef = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname.split(".")[0];
const sql = `
create table if not exists public.todo_workspaces (
  user_uuid uuid primary key references auth.users(id) on delete cascade,
  note text not null default '',
  strokes jsonb not null default '[]'::jsonb check (jsonb_typeof(strokes) = 'array'),
  updated_at timestamptz not null default now()
);

alter table public.todo_workspaces enable row level security;

drop policy if exists "users_manage_own_todo_workspace" on public.todo_workspaces;
create policy "users_manage_own_todo_workspace"
  on public.todo_workspaces
  for all
  to authenticated
  using ((select auth.uid()) = user_uuid)
  with check ((select auth.uid()) = user_uuid);

grant select, insert, update, delete on table public.todo_workspaces to authenticated;
`;

const response = await fetch(
  `https://api.supabase.com/v1/projects/${projectRef}/database/query`,
  {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.SUPABASE_ACCESS_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query: sql }),
  },
);

const body = await response.text();
console.log("STATUS:", response.status);
console.log(body);
if (!response.ok) process.exit(1);