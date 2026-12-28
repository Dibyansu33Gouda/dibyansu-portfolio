import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { neon } from '@neondatabase/serverless';
import { runSeed } from './seed';

/**
 * Splits SQL scripts safely while respecting `$$ ... $$` DO blocks and string literals.
 */
export function splitSqlStatements(sqlText: string): string[] {
  const statements: string[] = [];
  let current = '';
  let inSingleQuote = false;
  let inDollarBlock = false;

  for (let i = 0; i < sqlText.length; i += 1) {
    const ch = sqlText[i];
    const next = sqlText[i + 1];

    if (!inSingleQuote && ch === '$' && next === '$') {
      inDollarBlock = !inDollarBlock;
      current += '$$';
      i += 1;
      continue;
    }

    if (!inDollarBlock && ch === "'") {
      if (inSingleQuote && next === "'") {
        current += "''";
        i += 1;
        continue;
      }
      inSingleQuote = !inSingleQuote;
      current += ch;
      continue;
    }

    if (!inSingleQuote && !inDollarBlock && ch === ';') {
      const trimmed = current.trim();
      if (trimmed && !trimmed.split('\n').every((line) => !line.trim() || line.trim().startsWith('--'))) {
        statements.push(trimmed);
      }
      current = '';
      continue;
    }

    current += ch;
  }

  const tail = current.trim();
  if (tail && !tail.split('\n').every((line) => !line.trim() || line.trim().startsWith('--'))) {
    statements.push(tail);
  }
  return statements;
}

async function main() {
  const dbUrl = process.env.DATABASE_URL?.trim();
  if (!dbUrl || !dbUrl.startsWith('postgres')) {
    console.error('DATABASE_URL is not set. Add your Neon connection URL to apps/web/.env.local.');
    process.exit(1);
  }

  const sqlPath = path.resolve(import.meta.dirname, './sql/full_schema_and_seed.sql');
  if (fs.existsSync(sqlPath)) {
    const sqlClient = neon(dbUrl);
    const statements = splitSqlStatements(fs.readFileSync(sqlPath, 'utf8'));
    for (const stmt of statements) {
      await sqlClient.query(stmt);
    }
  }

  const summary = await runSeed();
  console.log('Database bootstrap & seed completed:', JSON.stringify(summary));
}

if (typeof process !== 'undefined' && process.argv[1]?.endsWith('bootstrap.ts')) {
  main().catch((err) => {
    console.error('Database bootstrap failed:', err);
    process.exit(1);
  });
}
