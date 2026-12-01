import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Pool } from 'pg';
import { env } from '../config/env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function isLocalDatabaseUrl(url: string): boolean {
  return /localhost|127\.0\.0\.1/i.test(url) && !/sslmode=require/i.test(url);
}

export const pool = new Pool({
  connectionString: env.databaseUrl,
  ssl: isLocalDatabaseUrl(env.databaseUrl) ? false : { rejectUnauthorized: false },
});

export async function initDatabase(): Promise<void> {
  const candidates = [
    path.resolve(__dirname, 'schema.sql'),
    path.resolve(__dirname, '../../src/db/schema.sql'),
  ];
  const schemaPath = candidates.find((p) => fs.existsSync(p));
  if (!schemaPath) {
    throw new Error(`schema.sql not found in ${candidates.join(', ')}`);
  }
  const sql = fs.readFileSync(schemaPath, 'utf8');
  await pool.query(sql);
}

export function formatPgVector(values: number[] | null): string | null {
  if (!values || values.length === 0) return null;
  return `[${values.map((v) => Number(v).toFixed(6)).join(',')}]`;
}
