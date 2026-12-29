import { attachDatabasePool } from "@neon/functions";
import { Pool } from "pg";

let _pool: Pool | null = null;

function getPool(): Pool | null {
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString || !connectionString.startsWith("postgres")) {
    return null;
  }
  if (!_pool) {
    _pool = new Pool({ connectionString, max: 5 });
    attachDatabasePool(_pool);
  }
  return _pool;
}

const handler = {
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const pool = getPool();

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204 });
    }

    if (!pool) {
      return Response.json(
        { ok: false, service: "neon-functions/portfolio", error: "DATABASE_URL is not configured" },
        { status: 503 },
      );
    }

    try {
      if (url.pathname.endsWith("/summary")) {
        const [countsRes, dsaRes] = await Promise.all([
          pool.query<{ projects: number; certifications: number; skills: number; dsa_commits: number }>(
            `SELECT
              (SELECT count(*)::int FROM projects) AS projects,
              (SELECT count(*)::int FROM certifications) AS certifications,
              (SELECT count(*)::int FROM skills) AS skills,
              (SELECT count(*)::int FROM dsa_commits) AS dsa_commits`,
          ),
          pool.query<{ solved: number; current_streak: number; longest_streak: number }>(
            `SELECT solved, current_streak, longest_streak FROM dsa_snapshots LIMIT 1`,
          ),
        ]);

        return Response.json({
          ok: true,
          service: "neon-functions/portfolio",
          counts: countsRes.rows[0] ?? null,
          dsa: dsaRes.rows[0] ?? null,
        });
      }

      const pingRes = await pool.query<{ db_time: string }>("SELECT now()::text AS db_time");
      return Response.json({
        ok: true,
        service: "neon-functions/portfolio",
        branch: process.env.NEON_BRANCH ?? "production",
        db_time: pingRes.rows[0]?.db_time ?? null,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Database query failed";
      return Response.json(
        { ok: false, service: "neon-functions/portfolio", error: message },
        { status: 500 },
      );
    }
  },
};

export default handler;
