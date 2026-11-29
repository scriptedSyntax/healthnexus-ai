import { env } from "node:process";
import postgres from "postgres";
import { FILE_SPECS, type FileKey, type ParsedMap } from "@/lib/data/csv";

type Sql = ReturnType<typeof postgres>;
let connection: Sql | undefined;
let storageReady: Promise<Sql> | undefined;

export interface StoredFileRow {
  file_key: FileKey;
  file_name: string;
  row_count: number;
  warnings: string[];
  uploaded_at: Date | string;
  parsed_rows: ParsedMap[FileKey];
}

export function isFileKey(value: unknown): value is FileKey {
  return typeof value === "string" && FILE_SPECS.some((spec) => spec.key === value);
}

export function isStorageConfigured() {
  return Boolean(env["DATABASE_URL"]);
}

export function getDatabase() {
  const databaseUrl = env["DATABASE_URL"];
  if (!databaseUrl) throw new Error("Persistent storage is not configured. Set DATABASE_URL first.");
  connection ??= postgres(databaseUrl, {
    max: 1,
    idle_timeout: 20,
    connect_timeout: 10,
    prepare: false,
    ssl: "require",
    onnotice: false,
  });
  return connection;
}

export function ensureStorageTable(): Promise<Sql> {
  if (!storageReady) {
    const sql = getDatabase();
    storageReady = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS healthnexus_dataset_files (
          file_key text PRIMARY KEY CHECK (file_key IN ('country', 'date', 'health_system', 'fact_health_performance', 'workforce')),
          file_name text NOT NULL,
          row_count integer NOT NULL CHECK (row_count >= 0),
          warnings jsonb NOT NULL DEFAULT '[]'::jsonb,
          uploaded_at timestamptz NOT NULL DEFAULT now(),
          parsed_rows jsonb NOT NULL CHECK (jsonb_typeof(parsed_rows) = 'array')
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS healthnexus_ai_request_limits (
          client_hash text NOT NULL,
          usage_date date NOT NULL DEFAULT CURRENT_DATE,
          request_count integer NOT NULL DEFAULT 0 CHECK (request_count >= 0),
          PRIMARY KEY (client_hash, usage_date)
        )
      `;
      return sql;
    })().catch((error) => {
      storageReady = undefined;
      throw error;
    });
  }
  return storageReady;
}

/** Allow a small per-IP daily allowance to protect the free AI key from public quota abuse. */
export async function consumeAiRequest(clientHash: string, dailyLimit = 20) {
  const sql = await ensureStorageTable();
  const rows = await sql`
    INSERT INTO healthnexus_ai_request_limits (client_hash, request_count)
    VALUES (${clientHash}, 1)
    ON CONFLICT (client_hash, usage_date) DO UPDATE
      SET request_count = healthnexus_ai_request_limits.request_count + 1
      WHERE healthnexus_ai_request_limits.request_count < ${dailyLimit}
    RETURNING request_count
  `;
  return rows.length > 0;
}

export async function listStoredFiles(): Promise<StoredFileRow[]> {
  const sql = await ensureStorageTable();
  return sql<StoredFileRow[]>`
    SELECT file_key, file_name, row_count, warnings, uploaded_at, parsed_rows
    FROM healthnexus_dataset_files
    ORDER BY file_key
  `;
}

export async function saveStoredFile(
  key: FileKey,
  fileName: string,
  rows: ParsedMap[FileKey],
  warnings: string[],
) {
  const sql = await ensureStorageTable();
  await sql`
    INSERT INTO healthnexus_dataset_files (file_key, file_name, row_count, warnings, parsed_rows)
    VALUES (${key}, ${fileName}, ${rows.length}, ${sql.json(warnings)}, ${sql.json(rows)})
    ON CONFLICT (file_key) DO UPDATE SET
      file_name = EXCLUDED.file_name,
      row_count = EXCLUDED.row_count,
      warnings = EXCLUDED.warnings,
      parsed_rows = EXCLUDED.parsed_rows,
      uploaded_at = now()
  `;
}

export async function deleteStoredFile(key?: FileKey) {
  const sql = await ensureStorageTable();
  if (key) await sql`DELETE FROM healthnexus_dataset_files WHERE file_key = ${key}`;
  else await sql`DELETE FROM healthnexus_dataset_files`;
}

export function validateDatasetRelations(files: Partial<ParsedMap>): string[] {
  if (!files.country || !files.date || !files.health_system || !files.fact_health_performance || !files.workforce) return [];

  const errors: string[] = [];
  const duplicates = (values: number[]) => values.length - new Set(values).size;
  const duplicateChecks: Array<[string, number]> = [
    ["country_id", duplicates(files.country.map((row) => row.country_id))],
    ["date_id", duplicates(files.date.map((row) => row.date_id))],
    ["system_id", duplicates(files.health_system.map((row) => row.system_id))],
    ["perf_id", duplicates(files.fact_health_performance.map((row) => row.perf_id))],
    ["workforce_id", duplicates(files.workforce.map((row) => row.workforce_id))],
  ];
  for (const [idName, count] of duplicateChecks) {
    if (count) errors.push(`${count} duplicate ${idName} value(s) found.`);
  }
  if (errors.length) return errors;

  const countries = new Set(files.country.map((row) => row.country_id));
  const dates = new Map(files.date.map((row) => [row.date_id, row]));
  const systems = new Map(files.health_system.map((row) => [row.system_id, row]));
  for (const system of files.health_system) {
    if (!countries.has(system.country_id)) {
      errors.push(`Health system ${system.system_id} refers to missing country ${system.country_id}.`);
      break;
    }
  }
  for (const row of files.fact_health_performance) {
    const system = systems.get(row.system_id);
    if (!system) {
      errors.push(`Performance row ${row.perf_id} refers to missing system ${row.system_id}.`);
      break;
    }
    if (system.country_id !== row.country_id || !countries.has(row.country_id)) {
      errors.push(`Performance row ${row.perf_id} has a country that does not match its health system.`);
      break;
    }
    if (!dates.has(row.date_id)) {
      errors.push(`Performance row ${row.perf_id} refers to missing date ${row.date_id}.`);
      break;
    }
  }
  for (const row of files.workforce) {
    const system = systems.get(row.system_id);
    if (!system) {
      errors.push(`Workforce row ${row.workforce_id} refers to missing system ${row.system_id}.`);
      break;
    }
    if (system.country_id !== row.country_id || !countries.has(row.country_id)) {
      errors.push(`Workforce row ${row.workforce_id} has a country that does not match its health system.`);
      break;
    }
    const date = dates.get(row.date_id);
    if (!date || date.year !== row.survey_year || date.quarter !== 4) {
      errors.push(`Workforce row ${row.workforce_id} must reference a Q4 date in its survey year.`);
      break;
    }
  }
  return errors;
}
