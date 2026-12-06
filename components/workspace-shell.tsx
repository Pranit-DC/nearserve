"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { AnimatedSidebar, AnimatedSidebarHeader, AnimatedSidebarContent, AnimatedSidebarFooter, AnimatedSidebarGroup, AnimatedSidebarGroupLabel, AnimatedSidebarMenu, AnimatedSidebarMenuItem, AnimatedSidebarMenuSub, AnimatedSidebarMenuSubItem, AnimatedSidebarMenuSubButton, useAnimatedSidebar, AnimatedSidebarMenuButton, AnimatedSidebarProvider, AnimatedSidebarTrigger } from "@/components/motion/animated-sidebar";
import { NotificationBell } from "@/components/motion/notification-bell";
import { Check, Globe2, LogOut, PanelLeft, Moon, Sun, X } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { customerNavigation } from "@/components/customer/sidebar-nav";
import { workerNavigation } from "@/components/worker/sidebar-nav";
import { NotificationDrawer } from "@/components/notification-bell";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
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

type WorkspaceProps = { role: "customer" | "worker"; children: ReactNode };

export function WorkspaceShell(props: WorkspaceProps) {
  return <AnimatedSidebarProvider className="workspace-shell min-w-0 items-start">
    <WorkspaceNavigation {...props} />
  </AnimatedSidebarProvider>;
}

function WorkspaceNavigation({ role, children }: WorkspaceProps) {
  const { open, isMobile, setOpen, setOpenMobile } = useAnimatedSidebar();
  const compact = !isMobile && !open;
  const [languagesOpen, setLanguagesOpen] = useState(false);
  const { user } = useAuth();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const isDark = mounted && resolvedTheme === "dark";
  const { userProfile, loading: profileLoading } = useUserProfile();
  const notifications = useNotifications({ userId: userProfile?.id ?? null, maxNotifications: 100 });
  const pathname = usePathname();
  const [language, setLanguage] = useState("en");
  const links = role === "worker" ? workerNavigation : customerNavigation;
  const displayName = user?.displayName || userProfile?.name || user?.email?.split("@")[0] || "Your account";
  const initial = displayName.trim().charAt(0).toUpperCase() || "N";
  const selectedLanguage = languages.find(({ value }) => language === value)?.label;

  useEffect(() => {
    setMounted(true);
    const stored = localStorage.getItem("preferredLanguage");
    if (stored && languages.some(({ value }) => value === stored)) setLanguage(stored);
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

  return (
    <>
      <AnimatedSidebar ariaLabel={role === "worker" ? "Worker navigation" : "Customer navigation"} className="self-stretch">
        <AnimatedSidebarHeader className={cn("items-center justify-between", !compact && "flex-row")}>
          <Link href="/" aria-label="NearServe home" className="flex items-center gap-2 font-semibold">
            <Image src="/logo.svg" alt="" width={23} height={23} className="site-logo" />
            {!compact && "NearServe"}
          </Link>
          {isMobile && <Button size="icon" variant="ghost" aria-label="Close navigation" onClick={() => setOpenMobile(false)}><X /></Button>}
        </AnimatedSidebarHeader>
        <AnimatedSidebarContent>
          <nav aria-label={role === "worker" ? "Worker navigation" : "Customer navigation"}>
            <AnimatedSidebarGroup>
              <AnimatedSidebarGroupLabel>Workspace</AnimatedSidebarGroupLabel>
              <AnimatedSidebarMenu>
                {links.map(({ href, label, icon: Icon }) => (
                  <AnimatedSidebarMenuItem key={href}>
                    <AnimatedSidebarMenuButton href={href} icon={<Icon size={18} />} isActive={pathname === href}>{label}</AnimatedSidebarMenuButton>
                  </AnimatedSidebarMenuItem>
                ))}
              </AnimatedSidebarMenu>
            </AnimatedSidebarGroup>
            <AnimatedSidebarGroup>
              <AnimatedSidebarMenu>
                <AnimatedSidebarMenuItem>
                  <NotificationDrawer {...notifications} loading={profileLoading || notifications.loading} onNavigate={() => setOpenMobile(false)}>
                    <NotificationBell count={notifications.unreadCount} title={compact ? "Notifications" : undefined}
                      className="h-9 w-full justify-start gap-2.5 border-0 px-3 text-left text-sm font-medium text-muted-foreground hover:text-foreground [&>svg]:mx-px [&>svg]:size-[18px] [&>svg]:shrink-0">
                      {!compact && "Notifications"}
                    </NotificationBell>
                  </NotificationDrawer>
                </AnimatedSidebarMenuItem>
                <AnimatedSidebarMenuItem>
                  <AnimatedSidebarMenuButton closeOnSelect={false} icon={isDark ? <Sun size={18} /> : <Moon size={18} />}
                    onSelect={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}>
                    {isDark ? "Light mode" : "Dark mode"}
                  </AnimatedSidebarMenuButton>
                </AnimatedSidebarMenuItem>
                <AnimatedSidebarMenuItem>
                  <AnimatedSidebarMenuButton icon={<Globe2 size={18} />} ariaExpanded={!compact && languagesOpen} badge={selectedLanguage}
                    onSelect={() => { if (compact) setOpen(true); setLanguagesOpen(compact || !languagesOpen); }}>
                    Language
                  </AnimatedSidebarMenuButton>
                  <AnimatedSidebarMenuSub open={languagesOpen} aria-label="Available languages">
                    {languages.map(({ value, label }) => (
                      <AnimatedSidebarMenuSubItem key={value}>
                        <AnimatedSidebarMenuSubButton isActive={language === value} icon={language === value ? <Check size={14} /> : undefined}
                          onSelect={() => changeLanguage(value)}><span lang={value}>{label}</span></AnimatedSidebarMenuSubButton>
                      </AnimatedSidebarMenuSubItem>
                    ))}
                  </AnimatedSidebarMenuSub>
                </AnimatedSidebarMenuItem>
              </AnimatedSidebarMenu>
            </AnimatedSidebarGroup>
          </nav>
        </AnimatedSidebarContent>
        <AnimatedSidebarFooter>
          <div className="flex items-center gap-2" title={displayName}>
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-muted text-sm">{initial}</span>
            {!compact && <span className="truncate text-sm">{displayName}</span>}
          </div>
          <SignOut collapsed={compact} />
        </AnimatedSidebarFooter>
      </AnimatedSidebar>
      <div className="workspace-content w-full min-w-0 flex-1">
        <div className="sticky top-0 z-20 flex min-h-14 items-center gap-3 border-b bg-background px-4">
          <AnimatedSidebarTrigger aria-label={isMobile ? "Open navigation" : compact ? "Expand sidebar" : "Collapse sidebar"}
            title={isMobile ? "Open navigation" : compact ? "Expand sidebar" : "Collapse sidebar"}
            className="text-muted-foreground hover:bg-muted hover:text-foreground">
            <PanelLeft size={18} aria-hidden="true" />
          </AnimatedSidebarTrigger>
          <span aria-hidden="true" className="h-5 w-px bg-border" />
          <span className="text-sm font-semibold">{links.find(link => link.href === pathname)?.label ?? "NearServe"}</span>
        </div>
        <div className="workspace-inner max-lg:pt-6!">{children}</div>
      </div>
    </>
  );
}
