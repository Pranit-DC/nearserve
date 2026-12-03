"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { Notification } from "@/hooks/use-notifications";
import { cn } from "@/lib/utils";

const dateFormat = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" });

function formatTime(timestamp: Notification["createdAt"]) {
  if (!timestamp) return "";
  const date = typeof timestamp.toDate === "function" ? timestamp.toDate() : new Date(timestamp);
  return date instanceof Date && Number.isFinite(date.getTime()) ? dateFormat.format(date) : "";
}

export function NotificationPanel({ notifications, unreadCount, loading, error, onNavigate, history, onHistory }: {
  history: boolean;
  onHistory: () => void;
  notifications: Notification[];
  unreadCount: number;
  loading: boolean;
  error: string | null;
  onNavigate: () => void;
}) {
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const router = useRouter();
  const entries = unreadOnly ? notifications.filter((entry) => !entry.read) : history ? notifications : notifications.slice(0, 4);

  async function markAll() {
    setMarkingAll(true);
    try {
      const response = await fetch("/api/notifications/mark-all-read", { method: "POST" });
      if (!response.ok) throw new Error();
    } catch {
      toast.error("Notifications could not be marked as read.");
    } finally {
      setMarkingAll(false);
    }
  }

  async function open(entry: Notification) {
    try {
      if (!entry.read) {
        const response = await fetch("/api/notifications/mark-read", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ notificationId: entry.id }),
        });
        if (!response.ok) throw new Error();
      }
    } catch {
      toast.error("This notification could not be marked as read.");
    }
    if (entry.actionUrl?.startsWith("/") && !entry.actionUrl.startsWith("//") && !entry.actionUrl.includes("\\")) {
      onNavigate();
      router.push(entry.actionUrl);
    }
  }

  return (
    <div className="grid gap-3">
      {history ? <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter notifications">
        <Button type="button" variant={unreadOnly ? "ghost" : "secondary"} aria-pressed={!unreadOnly} onClick={() => setUnreadOnly(false)}>All</Button>
        <Button type="button" variant={unreadOnly ? "secondary" : "ghost"} aria-pressed={unreadOnly} onClick={() => setUnreadOnly(true)}>Unread{unreadCount > 0 ? ` (${unreadCount})` : ""}</Button>
      </div> : <h3 className="text-sm font-medium text-muted-foreground">Recent activity</h3>}
      {loading ? (
        <p role="status" className="rounded-md border p-3 text-sm text-muted-foreground">Loading notifications…</p>
      ) : error ? (
        <p role="alert" className="rounded-md border p-3 text-sm text-muted-foreground">Notifications could not be loaded.</p>
      ) : entries.length === 0 ? (
        <p className="rounded-md border p-3 text-sm text-muted-foreground">{unreadOnly ? "No unread notifications." : "No notifications yet."}</p>
      ) : (
        <ul className="divide-y">
          {entries.map((entry) => (
            <li key={entry.id}>
              <button type="button" className={cn("block w-full rounded-md break-words px-2 py-3 text-left text-sm hover:bg-muted focus-visible:outline-offset-[-2px]", !entry.read && "border-l-2 border-primary bg-muted/50")} onClick={() => void open(entry)}>
                <span className="block font-medium">
                  {!entry.read && <span className="sr-only">Unread. </span>}
                  {entry.title.replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}]/gu, "").trim().replace(/!$/, "")}
                </span>
                <span className="mt-1 block text-xs text-muted-foreground">{entry.message}</span>
                <span className="mt-1 block text-xs text-muted-foreground">{formatTime(entry.createdAt)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {history && unreadCount > 0 && <Button type="button" variant="outline" disabled={markingAll} onClick={() => void markAll()}>{markingAll ? "Marking as read…" : "Mark all as read"}</Button>}
      {!history && notifications.length > 0 && <Button variant="outline" onClick={onHistory}>View notification history</Button>}
    </div>
  );
}
