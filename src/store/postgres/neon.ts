/**
 * Neon's HTTP driver: one request per query, no connection to keep alive,
 * which suits serverless functions.
 */
import { neon } from "@neondatabase/serverless";

export type SqlRow = Record<string, unknown>;

/** The smallest SQL surface the Postgres store needs. */
export interface SqlClient {
  query(text: string, params?: unknown[]): Promise<SqlRow[]>;
}

export function createNeonSql(connectionString: string): SqlClient {
  const sql = neon(connectionString);
  return {
    async query(text, params = []) {
      return (await sql.query(text, params)) as SqlRow[];
    },
  };
}
