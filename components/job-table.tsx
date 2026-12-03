"use client";

import { ChevronDown } from "lucide-react";
import { Fragment, useId, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type JobStatus = "PENDING" | "ACCEPTED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
type JobRow = {
  id: string;
  title: string;
  counterpart: string;
  when: string;
  status: string;
  charge: number;
  details: ReactNode;
  actions?: ReactNode;
};

const states: Record<JobStatus, { label: string; style: string }> = {
  PENDING: { label: "Pending", style: "bg-warning-surface text-warning" },
  ACCEPTED: { label: "Accepted", style: "bg-accent text-accent-foreground" },
  IN_PROGRESS: { label: "In progress", style: "bg-accent text-accent-foreground" },
  COMPLETED: { label: "Completed", style: "bg-success-surface text-success" },
  CANCELLED: { label: "Cancelled", style: "bg-danger-surface text-destructive" },
};

const currency = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });

export function formatJobAmount(amount: number) {
  return Number.isFinite(amount) ? currency.format(amount) : "—";
}

export function formatJobSchedule(time: unknown) {
  const date = time instanceof Date ? time : time && typeof time === "object" && "toDate" in time && typeof time.toDate === "function"
    ? time.toDate()
    : typeof time === "string" || typeof time === "number" ? new Date(time) : null;
  return date instanceof Date && Number.isFinite(date.getTime())
    ? new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(date)
    : "Date unavailable";
}

// Adapted from Blocks.so table-02 (MIT). The desktop rows become stacked cards on narrow screens.
export function JobTable({ label, rows }: { label: string; rows: JobRow[] }) {
  return (
    <div className="min-w-0 overflow-hidden rounded-lg border bg-card">
      <table aria-label={label} role="table" className="w-full table-fixed text-left text-sm max-md:block">
        <thead role="rowgroup" className="border-b bg-muted/40 text-xs text-muted-foreground max-md:sr-only">
          <tr role="row">
            <th role="columnheader" scope="col" className="w-[32%] px-4 py-3 font-medium">Job</th>
            <th role="columnheader" scope="col" className="w-[16%] px-3 py-3 font-medium">Schedule</th>
            <th role="columnheader" scope="col" className="w-[14%] px-3 py-3 font-medium">Status</th>
            <th role="columnheader" scope="col" className="w-[13%] px-3 py-3 font-medium">Charge</th>
            <th role="columnheader" scope="col" className="w-[25%] px-3 py-3 text-right font-medium">Actions</th>
          </tr>
        </thead>
        <tbody role="rowgroup" className="divide-y max-md:block">
          {rows.map((row) => <JobTableRow key={row.id} row={row} />)}
        </tbody>
      </table>
    </div>
  );
}

function JobTableRow({ row }: { row: JobRow }) {
  const [expanded, setExpanded] = useState(false);
  const details = useId();
  const status = states[row.status as JobStatus];

  return (
    <Fragment>
      <tr role="row" className="align-middle max-md:grid max-md:grid-cols-2 max-md:gap-x-3 max-md:gap-y-2 max-md:p-4">
        <th role="rowheader" scope="row" className="min-w-0 break-words text-left font-normal max-md:col-span-2 md:px-4 md:py-3">
          <p className="font-semibold">{row.title}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">{row.counterpart}</p>
        </th>
        <td role="cell" className="min-w-0 break-words text-xs text-muted-foreground max-md:col-span-2 md:px-3 md:py-3">{row.when}</td>
        <td role="cell" className="md:px-3 md:py-3">
          <span className={cn("inline-block rounded-md px-2 py-1 text-xs font-medium", status?.style ?? "bg-muted text-muted-foreground")}>{status?.label ?? row.status}</span>
        </td>
        <td role="cell" className="text-right font-medium tabular-nums md:px-3 md:py-3 md:text-left">{formatJobAmount(row.charge)}</td>
        <td role="cell" className="max-md:col-span-2 md:px-3 md:py-2">
          <div className="flex flex-wrap items-center gap-1.5 max-md:[&_button]:min-h-11 md:justify-end">
            <Button variant="ghost" size="sm" type="button" aria-expanded={expanded} aria-controls={details}
              aria-label={`${expanded ? "Hide" : "Show"} details for ${row.title}`} onClick={() => setExpanded(!expanded)}>
              {expanded ? "Close" : "Details"} <ChevronDown aria-hidden="true" className={expanded ? "rotate-180" : undefined} />
            </Button>
          </div>
        </td>
      </tr>
      <tr role="row" id={details} hidden={!expanded} className={expanded ? "bg-muted/35 max-md:block" : "hidden"}>
        <td role="cell" colSpan={5} className="w-full px-4 py-4 max-md:block">
          {row.details}
          {row.actions && <div className="mt-4 flex flex-wrap items-center gap-2 border-t pt-3 empty:hidden">{row.actions}</div>}
        </td>
      </tr>
    </Fragment>
  );
}

export function JobListLoading({ label }: { label: string }) {
  return (
    <div role="status" className="divide-y overflow-hidden rounded-lg border bg-card">
      <span className="sr-only">{label}</span>
      {[0, 1, 2].map((row) => (
        <div key={row} aria-hidden="true" className="grid animate-pulse grid-cols-2 gap-3 p-4 md:grid-cols-[2fr_1fr_1fr_1fr]">
          <div className="h-4 w-4/5 rounded bg-muted" />
          <div className="h-4 w-3/4 rounded bg-muted" />
          <div className="h-4 w-1/2 rounded bg-muted" />
          <div className="h-4 w-2/3 rounded bg-muted" />
        </div>
      ))}
    </div>
  );
}

export function JobListError({ label, onRetry }: { label: string; onRetry: () => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-4 text-sm">
      <p role="alert" className="text-muted-foreground">{label}</p>
      <Button type="button" variant="outline" onClick={onRetry}>Retry</Button>
    </div>
  );
}
