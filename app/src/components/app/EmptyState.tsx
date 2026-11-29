import { FilterX } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

export function EmptyState({ title = "No matching records", description = "The current filter combination returned no regions or quarters.", onReset, showUploadLink = false }: { title?: string; description?: string; onReset?: () => void; showUploadLink?: boolean }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border bg-card px-6 py-12 text-center">
      <FilterX className="h-6 w-6 text-muted-foreground" strokeWidth={1.5} />
      <h2 className="mt-3 text-sm font-medium text-foreground">{title}</h2>
      <p className="mt-1 max-w-md text-xs text-muted-foreground">{description}</p>
      {showUploadLink && (
        <Link to="/data-methodology" className="mt-4 inline-flex h-8 items-center rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90">
          Go to data uploads
        </Link>
      )}
      {onReset && (
        <Button variant="outline" size="sm" onClick={onReset} className="mt-4">
          Reset filters
        </Button>
      )}
    </div>
  );
}
