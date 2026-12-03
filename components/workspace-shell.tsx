"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { ArrowLeft, Bell, Check, Globe2, LogOut, Menu, Moon, PanelLeftClose, PanelLeftOpen, Sun, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { customerNavigation } from "@/components/customer/sidebar-nav";
import { workerNavigation } from "@/components/worker/sidebar-nav";
import { NotificationPanel } from "@/components/notification-bell";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogOverlay, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useAuth } from "@/contexts/AuthContext";
import { useNotifications } from "@/hooks/use-notifications";
import { useUserProfile } from "@/hooks/use-user-profile";
import { clearGoogleTranslateCookie } from "@/lib/translation-preference";
import { cn } from "@/lib/utils";

const languages = [
  { value: "en", label: "English" },
  { value: "hi", label: "हिन्दी" },
  { value: "mr", label: "मराठी" },
];

function SignOut({ collapsed }: { collapsed: boolean }) {
  const { signOut } = useAuth();
  const [pending, setPending] = useState(false);

  async function confirm() {
    setPending(true);
    try {
      await signOut();
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button type="button" variant="ghost" aria-label="Sign out" title={collapsed ? "Sign out" : undefined} className={cn("min-h-11 w-full text-muted-foreground", !collapsed && "justify-start")}>
          <LogOut aria-hidden="true" />
          {!collapsed && "Sign out"}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Sign out?</DialogTitle>
          <DialogDescription>You can sign back in at any time.</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild><Button type="button" variant="outline" disabled={pending}>Cancel</Button></DialogClose>
          <Button type="button" onClick={confirm} disabled={pending}>{pending ? "Signing out…" : "Sign out"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const panelTitles = {
  notifications: "Notifications",
  language: "Language",
  history: "Notification history",
};

type Panel = keyof typeof panelTitles;

const navItem = "flex min-h-11 w-full min-w-0 items-center gap-2.5 rounded-md px-2.5 text-sm font-medium text-muted-foreground hover:bg-muted aria-[current=page]:bg-accent aria-[current=page]:text-accent-foreground aria-expanded:bg-accent aria-expanded:text-accent-foreground";

// Adapted from Blocks.so sidebar-05 (MIT).
export function WorkspaceShell({ role, children }: { role: "customer" | "worker"; children: ReactNode }) {
  const { user } = useAuth();
  const { resolvedTheme, setTheme } = useTheme();
  const { userProfile, loading: profileLoading } = useUserProfile();
  const notifications = useNotifications({ userId: userProfile?.id ?? null, maxNotifications: 100 });
  const pathname = usePathname();
  const [language, setLanguage] = useState("en");
  const [collapsed, setCollapsed] = useState(false);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const id = useId();
  const desktopTrigger = useRef<HTMLButtonElement>(null);
  const mobileTrigger = useRef<HTMLButtonElement>(null);
  const closePanel = useRef<HTMLButtonElement>(null);
  const mobileBack = useRef<HTMLButtonElement>(null);

  const links = role === "worker" ? workerNavigation : customerNavigation;
  const displayName = user?.displayName || userProfile?.name || user?.email?.split("@")[0] || "Your account";
  const initial = displayName.trim().charAt(0).toUpperCase() || "N";
  const selectedLanguage = languages.find(({ value }) => language === value)?.label;

  useEffect(() => {
    const stored = localStorage.getItem("preferredLanguage");
    if (stored && languages.some(({ value }) => value === stored)) setLanguage(stored);
  }, []);

  useEffect(() => {
    if (mobileOpen) {
      if (panel) mobileBack.current?.focus();
      else mobileTrigger.current?.focus();
    } else if (panel) {
      closePanel.current?.focus();
    }
  }, [mobileOpen, panel]);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 64rem)");
    const reset = () => {
      setMobileOpen(false);
      setPanel(null);
      mobileTrigger.current = null;
      desktopTrigger.current = null;
    };
    desktop.addEventListener("change", reset);
    return () => desktop.removeEventListener("change", reset);
  }, []);

  function changeLanguage(value: string) {
    if (value === language) return;
    localStorage.setItem("preferredLanguage", value);
    if (value === "en") {
      clearGoogleTranslateCookie();
      window.location.reload();
      return;
    }
    setLanguage(value);
    const translator = document.querySelector<HTMLSelectElement>(".goog-te-combo");
    if (translator) {
      translator.value = value;
      translator.dispatchEvent(new Event("change"));
    }
  }

  function closeDesktopPanel() {
    setPanel(null);
  }

  function changeMobileOpen(open: boolean) {
    if (!open) {
      setPanel(null);
      mobileTrigger.current = null;
    }
    setMobileOpen(open);
  }

  function triggerProps(key: Panel, mobile: boolean) {
    return {
      "aria-expanded": panel === key,
      "aria-controls": `${id}-${mobile ? "mobile" : "desktop"}`,
      onClick: (event: React.MouseEvent<HTMLButtonElement>) => {
        if (mobile) mobileTrigger.current = event.currentTarget;
        else desktopTrigger.current = event.currentTarget;
        setPanel(panel === key ? null : key);
      },
    };
  }

  function panelContent(active: Panel, mobile: boolean) {
    if (active !== "language") {
      return <NotificationPanel key={active} history={active === "history"} onHistory={() => setPanel("history")} {...notifications} loading={profileLoading || notifications.loading} onNavigate={() => {
        if (mobile) changeMobileOpen(false);
        else closeDesktopPanel();
      }} />;
    }

    if (active === "language") {
      return (
        <ul className="space-y-1" aria-label="Available languages">
          {languages.map(({ label, value }) => (
            <li key={value}>
              <button type="button" className={cn(navItem, "justify-between", language === value && "bg-accent text-accent-foreground")}
                aria-pressed={language === value} onClick={() => changeLanguage(value)}>
                <span lang={value}>{label}</span>
                {language === value && <Check size={17} aria-hidden="true" />}
              </button>
            </li>
          ))}
        </ul>
      );
    }


  }

  function rail(mobile: boolean) {
    const compact = !mobile && collapsed;
    const itemClass = cn(navItem, compact && "justify-center px-0");
    const { unreadCount } = notifications;
    const notificationLabel = unreadCount ? `Notifications, ${unreadCount} unread` : "Notifications";

    return (
      <div className="flex h-full min-h-0 flex-col">
        {!mobile && (
          <div className="flex h-16 shrink-0 items-center justify-between gap-2 border-b px-3">
            <Link href="/" aria-label="NearServe home" className="flex min-h-11 items-center gap-2 px-1 font-semibold">
              <Image src="/logo.svg" alt="" width={23} height={23} className="site-logo" />
              {!compact && <span>NearServe</span>}
            </Link>
            {!compact && (
              <Button type="button" variant="ghost" aria-label="Collapse sidebar" className="size-9 p-0" onClick={() => setCollapsed(true)}><PanelLeftClose /></Button>
            )}
          </div>
        )}
        <nav aria-label={role === "worker" ? "Worker navigation" : "Customer navigation"} className="min-h-0 flex-1 overflow-y-auto px-2 py-3">
          {!compact && <p className="mb-1 px-2 text-xs font-medium text-muted-foreground">Workspace</p>}
          {compact && (
            <Button type="button" variant="ghost" aria-label="Expand sidebar" title="Expand sidebar" className="mb-3 min-h-11 w-full p-0" onClick={() => setCollapsed(false)}><PanelLeftOpen /></Button>
          )}
          <ul className="space-y-0.5">
            {links.map(({ label, href, icon: Icon }) => {
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={pathname === href ? "page" : undefined}
                    aria-label={compact ? label : undefined}
                    title={compact ? label : undefined}
                    className={itemClass}
                    onClick={mobile ? () => changeMobileOpen(false) : undefined}
                  >
                    <Icon aria-hidden="true" className="size-[18px] shrink-0" />
                    {!compact && label}
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="mt-3 space-y-0.5 border-t pt-2">
            <button type="button" aria-label={notificationLabel} title={compact ? notificationLabel : undefined} className={cn(itemClass, "relative")} {...triggerProps("notifications", mobile)}>
              <Bell size={18} aria-hidden="true" className="shrink-0" />
              {!compact && "Notifications"}
              {unreadCount > 0 && (
                <span aria-hidden="true" className={cn("rounded-md bg-accent px-1.5 text-[0.7rem] font-semibold tabular-nums text-accent-foreground", compact ? "absolute right-0 top-0" : "ml-auto")}>
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>
            <button type="button" aria-label="Toggle color theme" title={compact ? "Toggle color theme" : undefined} className={itemClass} onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}>
              <Moon size={18} aria-hidden="true" className="dark:hidden" />
              <Sun size={18} aria-hidden="true" className="hidden dark:block" />
              {!compact && <><span className="dark:hidden">Dark mode</span><span className="hidden dark:block">Light mode</span></>}
            </button>
            <button type="button" aria-label={`Language, ${selectedLanguage}`} title={compact ? "Language" : undefined} className={itemClass} {...triggerProps("language", mobile)}>
              <Globe2 size={18} aria-hidden="true" className="shrink-0" />
              {!compact && <>Language <span className="ml-auto truncate text-xs">{selectedLanguage}</span></>}
            </button>
          </div>
        </nav>
        <div className="shrink-0 space-y-1 border-t p-2">
          <div className={cn("flex min-w-0 items-center gap-2 px-2 py-2", compact && "justify-center px-0")} title={compact ? displayName : undefined}>
            <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full border bg-muted text-xs font-semibold">{initial}</span>
            {!compact && <p className="truncate text-sm font-medium">{displayName}</p>}
          </div>
          <SignOut collapsed={compact} />
        </div>
      </div>
    );
  }

  return (
    <div className="workspace-shell flex min-w-0 items-start">
      <aside className={cn("sticky top-0 z-20 hidden h-dvh shrink-0 border-r bg-card lg:block", collapsed ? "w-[4.25rem]" : "w-56")}>
        {rail(false)}
      </aside>
      <DialogPrimitive.Root open={Boolean(panel) && !mobileOpen} onOpenChange={(open) => { if (!open) closeDesktopPanel(); }}>
        <DialogPrimitive.Portal>
          <DialogOverlay className="bg-black/20" />
          <DialogPrimitive.Content id={`${id}-desktop`} aria-describedby={undefined}
            onKeyDownCapture={(event) => {
              if (event.key === "Escape") {
                event.preventDefault();
                closeDesktopPanel();
              }
            }}
            onCloseAutoFocus={(event) => { event.preventDefault(); desktopTrigger.current?.focus(); }}
            className={cn("workspace-sheet fixed inset-y-0 z-50 w-80 overflow-y-auto border-x bg-card shadow-xl",
              panel === "history" ? "right-0 w-[26rem]" : collapsed ? "left-[4.25rem]" : "left-56")}>
            {panel && <>
              <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b bg-card px-5">
                <DialogPrimitive.Title className="text-lg">{panelTitles[panel]}</DialogPrimitive.Title>
                <DialogPrimitive.Close asChild><Button ref={closePanel} variant="ghost" size="icon" aria-label="Close panel"><X /></Button></DialogPrimitive.Close>
              </header>
              <div className="p-4">{panelContent(panel, false)}</div>
            </>}
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
      <div className="workspace-content w-full min-w-0 flex-1">
        <div className="sticky top-0 z-20 flex min-h-14 items-center gap-3 border-b bg-card px-4 lg:hidden">
          <DialogPrimitive.Root open={mobileOpen} onOpenChange={changeMobileOpen}>
            <DialogPrimitive.Trigger asChild>
              <Button type="button" variant="outline" aria-label="Open navigation" className="size-10 p-0"><Menu /></Button>
            </DialogPrimitive.Trigger>
            <DialogPrimitive.Portal>
              <DialogOverlay className="lg:hidden" />
              <DialogPrimitive.Content onKeyDownCapture={(event) => {
                if (event.key === "Escape" && event.currentTarget.contains(event.target as Node)) {
                  event.preventDefault();
                  changeMobileOpen(false);
                }
              }} className="fixed inset-y-0 left-0 z-50 flex w-[min(20rem,calc(100%-2rem))] flex-col border-r bg-card shadow-xl lg:hidden">
                <header className="flex h-14 shrink-0 items-center gap-2 border-b px-3">
                  {panel && <Button ref={mobileBack} type="button" variant="ghost" className="size-10 p-0" aria-label={panel === "history" ? "Back to recent notifications" : "Back to navigation"} onClick={() => setPanel(panel === "history" ? "notifications" : null)}><ArrowLeft /></Button>}
                  <DialogPrimitive.Title className="mr-auto text-base">{panel ? panelTitles[panel] : "Navigation"}</DialogPrimitive.Title>
                  <DialogPrimitive.Description className="sr-only">Navigate your NearServe workspace.</DialogPrimitive.Description>
                  <DialogPrimitive.Close asChild><Button type="button" variant="ghost" className="size-10 p-0" aria-label="Close navigation"><X /></Button></DialogPrimitive.Close>
                </header>
                <div hidden={Boolean(panel)} className="min-h-0 flex-1">{rail(true)}</div>
                <div id={`${id}-mobile`} hidden={!panel} className="min-h-0 flex-1 overflow-y-auto p-3">
                  {panel && panelContent(panel, true)}
                </div>
              </DialogPrimitive.Content>
            </DialogPrimitive.Portal>
          </DialogPrimitive.Root>
          <span className="text-sm font-semibold">NearServe</span>
        </div>
        <div className="workspace-inner max-lg:pt-6!">{children}</div>
      </div>
    </div>
  );
}
