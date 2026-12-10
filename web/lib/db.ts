import { Pool } from 'pg';

const g = globalThis as unknown as { _paperPool?: Pool };

function makePool(): Pool {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL이 설정되지 않았습니다 (.env.local 확인)');
  const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
  return new Pool({
    connectionString: url,
    ssl: local ? undefined : { rejectUnauthorized: false }, // Supabase pooler
    max: 5,
  });
}

export function getPool(): Pool {
  if (!g._paperPool) g._paperPool = makePool();
  return g._paperPool;
}
