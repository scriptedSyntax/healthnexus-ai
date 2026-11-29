import { createFileRoute } from "@tanstack/react-router";
import { validateCsvText, type FileKey, type ParsedMap } from "@/lib/data/csv";
import {
  deleteStoredFile,
  isFileKey,
  isStorageConfigured,
  listStoredFiles,
  saveStoredFile,
  validateDatasetRelations,
} from "@/lib/server/storage";

const MAX_FILE_BYTES = 4 * 1024 * 1024;
const jsonHeaders = { "Cache-Control": "no-store" };

function errorResponse(error: string, status: number) {
  return Response.json({ error }, { status, headers: jsonHeaders });
}

export const Route = createFileRoute("/api/datasets")({
  server: {
    handlers: {
      GET: async () => {
        if (!isStorageConfigured()) {
          return Response.json({ configured: false, files: {} }, { headers: jsonHeaders });
        }
        try {
          const rows = await listStoredFiles();
          const files = Object.fromEntries(
            rows.map((row) => [
              row.file_key,
              {
                fileName: row.file_name,
                rowCount: row.row_count,
                warnings: row.warnings ?? [],
                uploadedAt: new Date(row.uploaded_at).toISOString(),
                rows: row.parsed_rows,
              },
            ]),
          );
          return Response.json({ configured: true, files }, { headers: jsonHeaders });
        } catch {
          return errorResponse("Could not connect to the configured database. Check DATABASE_URL.", 503);
        }
      },
      POST: async ({ request }) => {
        if (!isStorageConfigured()) return errorResponse("Set DATABASE_URL to enable persistent storage.", 503);
        const contentLength = Number(request.headers.get("content-length"));
        if (Number.isFinite(contentLength) && contentLength > MAX_FILE_BYTES + 64 * 1024) {
          return errorResponse("CSV files must be smaller than 4 MB.", 413);
        }
        try {
          const form = await request.formData();
          const keyValue = form.get("key");
          const file = form.get("file");
          if (!isFileKey(keyValue)) return errorResponse("Choose one of the five supported dataset files.", 400);
          if (!(file instanceof File)) return errorResponse("Choose a CSV file to upload.", 400);
          if (file.size > MAX_FILE_BYTES) return errorResponse("CSV files must be smaller than 4 MB.", 413);
          if (!file.name.toLowerCase().endsWith(".csv")) return errorResponse("Only .csv files are supported.", 415);

          const csvText = await file.text();
          const result = validateCsvText(keyValue, csvText);
          if (!result.ok) return errorResponse(result.errors.slice(0, 8).join(" "), 400);

          const saved = await listStoredFiles();
          const nextFiles: Partial<ParsedMap> = {};
          for (const item of saved) nextFiles[item.file_key] = item.parsed_rows as never;
          nextFiles[keyValue] = result.rows as never;
          const relationErrors = validateDatasetRelations(nextFiles);
          if (relationErrors.length) return errorResponse(relationErrors.join(" "), 400);

          const safeFileName = file.name.replace(/[\\/\x00-\x1f]/g, "_").slice(0, 180) || "upload.csv";
          await saveStoredFile(keyValue, safeFileName, result.rows as ParsedMap[FileKey], result.warnings);
          return Response.json({ ok: true, rowCount: result.rowCount }, { headers: jsonHeaders });
        } catch (error) {
          console.error("Dataset upload failed", error);
          return errorResponse("The CSV could not be saved. Check the database connection and try again.", 500);
        }
      },
      DELETE: async ({ request }) => {
        if (!isStorageConfigured()) return errorResponse("Set DATABASE_URL to enable persistent storage.", 503);
        try {
          const key = new URL(request.url).searchParams.get("key");
          if (key === "all") {
            await deleteStoredFile();
            return Response.json({ ok: true }, { headers: jsonHeaders });
          }
          if (!isFileKey(key)) return errorResponse("Choose a valid dataset key to delete.", 400);
          await deleteStoredFile(key);
          return Response.json({ ok: true }, { headers: jsonHeaders });
        } catch (error) {
          console.error("Dataset delete failed", error);
          return errorResponse("Saved files could not be deleted. Check the database connection and try again.", 500);
        }
      },
    },
  },
});
