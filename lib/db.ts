import { neon } from "@neondatabase/serverless";

const url = process.env.DATABASE_URL;
if (!url) console.warn("DATABASE_URL is not set");
export const sql = neon(url ?? "postgresql://invalid");

export type Row = Record<string, any>;
export const q = async (text: string, params: unknown[] = []): Promise<Row[]> =>
  (await sql.query(text, params)) as Row[];
