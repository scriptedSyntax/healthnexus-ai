import { useSyncExternalStore } from "react";
import { FILE_SPECS, type FileKey, type ParsedMap } from "./csv";
import type { Dataset } from "./types";

export interface UploadRecord {
  fileName: string;
  status: "valid";
  rowCount: number;
  errors: string[];
  warnings: string[];
  loadedAt: string;
}

export interface DataState {
  uploads: Partial<Record<FileKey, UploadRecord>>;
  parsed: Partial<ParsedMap>;
  dataset: Dataset;
  source: "empty" | "uploaded";
  validCount: number;
  loading: boolean;
  storageConfigured: boolean;
  storageError: string | null;
}

const EMPTY_DATASET: Dataset = { countries: [], dates: [], systems: [], performance: [], workforce: [] };

function compose(
  uploads: DataState["uploads"],
  parsed: Partial<ParsedMap>,
  options: Pick<DataState, "loading" | "storageConfigured" | "storageError">,
): DataState {
  const validCount = FILE_SPECS.filter((spec) => uploads[spec.key]?.status === "valid" && parsed[spec.key]).length;
  const complete = validCount === FILE_SPECS.length && parsed.country && parsed.date && parsed.health_system && parsed.fact_health_performance && parsed.workforce;

  return {
    uploads,
    parsed,
    validCount,
    source: complete ? "uploaded" : "empty",
    dataset: complete
      ? { countries: parsed.country!, dates: parsed.date!, systems: parsed.health_system!, performance: parsed.fact_health_performance!, workforce: parsed.workforce! }
      : EMPTY_DATASET,
    ...options,
  };
}

interface StoredUpload {
  fileName: string;
  rowCount: number;
  uploadedAt: string;
  warnings: string[];
  rows: ParsedMap[FileKey];
}

interface StoredResponse {
  configured: boolean;
  files?: Partial<Record<FileKey, StoredUpload>>;
  error?: string;
}

let state: DataState = compose({}, {}, { loading: true, storageConfigured: false, storageError: null });
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

function installStoredFiles(response: StoredResponse) {
  const parsed: Partial<ParsedMap> = {};
  const uploads: DataState["uploads"] = {};

  for (const spec of FILE_SPECS) {
    const saved = response.files?.[spec.key];
    if (!saved) continue;
    parsed[spec.key] = saved.rows as never;
    uploads[spec.key] = {
      fileName: saved.fileName,
      status: "valid",
      rowCount: saved.rowCount,
      errors: [],
      warnings: saved.warnings ?? [],
      loadedAt: saved.uploadedAt,
    };
  }

  state = compose(uploads, parsed, {
    loading: false,
    storageConfigured: response.configured,
    storageError: response.error ?? null,
  });
  emit();
}

export async function loadStoredUploads() {
  state = { ...state, loading: true };
  emit();
  try {
    const response = await fetch("/api/datasets", { cache: "no-store" });
    const body = (await response.json()) as StoredResponse;
    if (!response.ok) throw new Error(body.error ?? "Could not read saved uploads.");
    installStoredFiles(body);
  } catch (error) {
    state = compose(state.uploads, state.parsed, {
      loading: false,
      storageConfigured: false,
      storageError: error instanceof Error ? error.message : "Could not read saved uploads.",
    });
    emit();
  }
}

async function sendMutation(url: string, method: "POST" | "DELETE", body?: BodyInit) {
  const response = await fetch(url, {
    method,
    ...(body ? { body } : {}),
  });
  const result = (await response.json()) as { error?: string };
  if (!response.ok) throw new Error(result.error ?? "The server could not save this dataset.");
  await loadStoredUploads();
}

export async function persistCsvUpload(key: FileKey, file: File) {
  const form = new FormData();
  form.set("key", key);
  form.set("file", file, file.name);
  await sendMutation("/api/datasets", "POST", form);
}

export async function deleteStoredUpload(key: FileKey) {
  await sendMutation(`/api/datasets?key=${encodeURIComponent(key)}`, "DELETE");
}

export async function clearStoredUploads() {
  await sendMutation("/api/datasets?key=all", "DELETE");
}

export function useDataState(): DataState {
  return useSyncExternalStore(subscribe, () => state, () => state);
}
