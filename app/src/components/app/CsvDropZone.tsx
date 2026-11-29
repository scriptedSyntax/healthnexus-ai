import { useRef, useState } from "react";
import { AlertCircle, CheckCircle2, Download, FileSpreadsheet, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { validateCsvFile, type FileSpec } from "@/lib/data/csv";
import { deleteStoredUpload, persistCsvUpload, type UploadRecord } from "@/lib/data/store";
import { cn } from "@/lib/utils";

export function CsvDropZone({
  spec,
  record,
}: {
  spec: FileSpec;
  record?: UploadRecord | undefined;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [issues, setIssues] = useState<string[]>([]);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setIssues([]);
    try {
      const result = await validateCsvFile(spec.key, file);
      if (!result.ok) {
        setIssues(result.errors);
        return;
      }
      await persistCsvUpload(spec.key, file);
      setIssues([]);
      toast.success(`${spec.fileName} saved to persistent storage.`);
    } catch (error) {
      const message = error instanceof Error ? error.message : "The CSV could not be saved.";
      setIssues([message]);
      toast.error(message);
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const downloadSample = () => {
    const blob = new Blob([`${spec.headers.join(",")}\r\n`], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `sample_${spec.fileName}`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleRemove = async () => {
    setBusy(true);
    try {
      await deleteStoredUpload(spec.key);
      setIssues([]);
      toast.success(`${spec.fileName} removed from persistent storage.`);
    } catch (error) {
      const message = error instanceof Error ? error.message : "The saved file could not be removed.";
      setIssues([message]);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        void handleFile(event.dataTransfer.files[0]);
      }}
      className={cn(
        "rounded-lg border bg-card p-3.5 transition-colors",
        dragging && "border-primary bg-accent/40",
        record && "border-primary/30",
        issues.length > 0 && "border-destructive/40",
      )}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".csv,text/csv"
        className="hidden"
        onChange={(event) => void handleFile(event.target.files?.[0])}
      />
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <FileSpreadsheet className="h-4 w-4 shrink-0 text-primary" />
            <span className="font-mono text-xs font-semibold text-foreground">{spec.fileName}</span>
          </div>
          <div className="mt-0.5 text-xs text-muted-foreground">
            {spec.title} · {spec.grain} · Expected {spec.expectedRows.toLocaleString()} rows
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <Button type="button" variant="ghost" size="sm" className="h-7 gap-1 px-2 text-[11px]" onClick={downloadSample} disabled={busy} title={`Download a sample header for ${spec.fileName}`}>
            <Download className="h-3.5 w-3.5" />
            Sample
          </Button>
          <Button type="button" variant="outline" size="sm" className="h-7 px-2.5 text-xs" disabled={busy} onClick={() => inputRef.current?.click()}>
            <Upload className="mr-1.5 h-3 w-3" />
            {busy ? "Saving…" : record ? "Replace" : "Upload"}
          </Button>
          {record && (
            <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs text-muted-foreground" disabled={busy} onClick={() => void handleRemove()} aria-label={`Remove ${spec.fileName}`}>
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      </div>

      {record && (
        <div className="mt-2.5 space-y-1.5 border-t pt-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 font-medium text-primary">
              <CheckCircle2 className="h-3.5 w-3.5" /> Saved · {record.rowCount.toLocaleString()} rows
            </span>
            <span className="text-muted-foreground">({record.fileName})</span>
            <span className="text-muted-foreground">· persistent storage</span>
          </div>
          {record.warnings.map((warning, index) => (
            <div key={index} className="rounded border border-primary/20 bg-accent/45 px-2.5 py-1.5 text-[11px] text-muted-foreground">
              {warning}
            </div>
          ))}
        </div>
      )}
      {issues.map((issue, index) => (
        <div key={index} className="mt-2 rounded border border-destructive/30 bg-destructive-soft px-2.5 py-1.5 text-[11px] text-destructive">
          <AlertCircle className="mr-1 inline h-3.5 w-3.5" />{issue}
        </div>
      ))}
      {!record && issues.length === 0 && (
        <div className="mt-2.5 text-[11px] text-muted-foreground">
          Download the sample for its column format, add your rows in Excel, save as CSV, then upload here.
        </div>
      )}
    </div>
  );
}
