"use client";

import { WorkspaceFilter } from "@/components/workspace-filter";
import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";
import { Skeleton } from "@/components/ui/skeleton";
import { X } from "lucide-react";
import { useState, type ReactElement } from "react";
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

export function NotificationDrawer({ notifications, unreadCount, loading, error, onNavigate, children }: {
  children: ReactElement;
  notifications: Notification[];
  unreadCount: number;
  loading: boolean;
  error: string | null;
  onNavigate: () => void;
}) {
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [isOpen, setOpen] = useState(false);
  const router = useRouter();
  const entries = unreadOnly ? notifications.filter((entry) => !entry.read) : notifications;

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
      setOpen(false);
      onNavigate();
      router.push(entry.actionUrl);
    }
  }

  return (
    <Drawer open={isOpen} onOpenChange={setOpen}>
      <DrawerTrigger asChild>{children}</DrawerTrigger>
      <DrawerContent className="mx-auto w-full max-w-[900px]">
        <DrawerHeader className="shrink-0 flex-row items-center justify-between border-b text-left">
          <div><DrawerTitle>Notifications</DrawerTitle><DrawerDescription>{unreadCount} unread</DrawerDescription></div>
          <DrawerClose asChild><Button variant="ghost" size="icon" aria-label="Close notifications"><X /></Button></DrawerClose>
        </DrawerHeader>
        <div className="grid min-h-0 gap-3 overscroll-contain overflow-y-auto px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-3">

          <WorkspaceFilter label="Filter notifications" value={unreadOnly ? "unread" : "all"}
            options={[{ value: "all", label: "All" }, { value: "unread", label: "Unread", count: unreadCount }]}
            onChange={(value) => setUnreadOnly(value === "unread")} />
          {loading ? (
            <div role="status" aria-label="Loading notifications"><Skeleton className="mb-2 h-5 w-1/3" /><Skeleton className="h-4 w-2/3" /></div>
          ) : error ? (
            <p role="alert" className="rounded-md border p-3 text-sm text-muted-foreground">Notifications could not be loaded.</p>
          ) : entries.length === 0 ? (
            <p className="rounded-md border p-3 text-sm text-muted-foreground">{unreadOnly ? "No unread notifications." : "No notifications yet."}</p>
          ) : (
            <ul className="divide-y">
              {entries.map((entry) => (
                <li key={entry.id}>
                  <Button variant="ghost" type="button" className={cn(
                    "block h-auto min-h-11 w-full rounded-md px-2 py-3 text-left text-sm whitespace-normal wrap-anywhere text-foreground hover:bg-muted focus-visible:outline-offset-[-2px]",
                    !entry.read && "border-l-2 border-primary bg-muted/50",
                  )} onClick={() => void open(entry)}>
                    <span className="block font-medium">
                      {!entry.read && <span className="sr-only">Unread. </span>}
                      {entry.title.replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}]/gu, "").trim().replace(/!$/, "")}
                    </span>
                    <span className="mt-1 block text-xs text-muted-foreground">{entry.message}</span>
                    <span className="mt-1 block text-xs text-muted-foreground">{formatTime(entry.createdAt)}</span>
                  </Button>
                </li>
              ))}
            </ul>
          )}
          {unreadCount > 0 && <Button type="button" variant="outline" disabled={markingAll} onClick={() => void markAll()}>{markingAll ? "Marking as read…" : "Mark all as read"}</Button>}
        </div>
      </DrawerContent>
    </Drawer>
  );
}
