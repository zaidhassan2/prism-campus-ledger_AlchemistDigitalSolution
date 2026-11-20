import { useEffect, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { EmptyState, ErrorState, TableSkeleton } from "./states";

export interface Column<T> {
  header: string;
  cell: (row: T) => ReactNode;
  className?: string;
}

interface Props<T> {
  rows: T[] | undefined;
  columns: Column<T>[];
  rowKey: (r: T) => string;
  pageSize?: number;
  empty?: string;
  onRowClick?: (r: T) => void;
  loading?: boolean;
  error?: unknown;
  onRetry?: (() => void) | undefined;
}

export function DataTable<T>({
  rows = [],
  columns,
  rowKey,
  pageSize = 10,
  empty = "No records found",
  onRowClick,
  loading,
  error,
  onRetry,
}: Props<T>) {
  const [page, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  useEffect(() => setPage(0), [rows.length]);
  if (loading) return <TableSkeleton />;
  if (error) return <ErrorState error={error} onRetry={onRetry} />;
  const slice = rows.slice(page * pageSize, page * pageSize + pageSize);

  return (
    <div className="surface overflow-hidden">
      <div className="max-h-[620px] overflow-auto">
        <table className="w-full text-sm">
          <thead className="sticky top-0 z-10 bg-muted/95 backdrop-blur">
            <tr className="border-b">
              {columns.map((c, i) => (
                <th
                  key={i}
                  className={cn(
                    "whitespace-nowrap px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground",
                    c.className,
                  )}
                >
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {slice.map((r) => (
              <tr
                key={rowKey(r)}
                onClick={onRowClick ? () => onRowClick(r) : undefined}
                className={cn(
                  "border-b transition-colors last:border-0 hover:bg-accent/50",
                  onRowClick && "cursor-pointer",
                )}
              >
                {columns.map((c, i) => (
                  <td key={i} className={cn("whitespace-nowrap px-4 py-3", c.className)}>
                    {c.cell(r)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <EmptyState message={empty} />}
      </div>
      {rows.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t px-3 sm:px-4 py-2.5 sm:py-3 text-xs sm:text-sm text-muted-foreground">
          <span className="truncate">
            Showing {page * pageSize + 1}–{Math.min(rows.length, (page + 1) * pageSize)} of{" "}
            {rows.length}
          </span>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <Button
              variant="outline"
              size="icon"
              className="size-8 sm:size-9"
              disabled={page === 0}
              onClick={() => setPage(page - 1)}
              aria-label="Previous page"
            >
              <ChevronLeft className="size-4" />
            </Button>
            <span className="tabular px-1">
              {page + 1} / {pages}
            </span>
            <Button
              variant="outline"
              size="icon"
              className="size-8 sm:size-9"
              disabled={page >= pages - 1}
              onClick={() => setPage(page + 1)}
              aria-label="Next page"
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
