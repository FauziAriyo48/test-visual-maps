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
select
  c.relname as table_name,
  c.relrowsecurity as rls_enabled,
  count(p.policyname) as policy_count
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
left join pg_policies p on p.tablename = c.relname and p.schemaname = n.nspname
where n.nspname = 'public' and c.relkind = 'r'
group by c.relname, c.relrowsecurity
order by c.relname;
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
if (!res.ok) {
  console.error("STATUS:", res.status, text);
  process.exit(1);
}

const rows = JSON.parse(text);
if (rows.length === 0) {
  console.log("Tidak ada tabel di schema public.");
  process.exit(0);
}

console.table(
  rows.map((r) => ({
    Tabel: r.table_name,
    "RLS aktif": r.rls_enabled ? "YA ✅" : "TIDAK ❌",
    "Jumlah policy": Number(r.policy_count),
  }))
);
