"use client";

import { Button } from "@/components/ui/button";
import Image from "next/image";
import Link from "next/link";
import { Globe2, Menu, Moon, Sun, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { useAuth } from "@/contexts/AuthContext";
import { useUserProfile } from "@/hooks/use-user-profile";
import { clearGoogleTranslateCookie } from "@/lib/translation-preference";
import { FirebaseUserButton } from "./firebase-user-button";

export default function Header() {
  const { resolvedTheme, setTheme } = useTheme();
  const pathname = usePathname();
  const menu = useRef<HTMLDetailsElement>(null);
  const [compact, setCompact] = useState(false);
  const { userProfile } = useUserProfile();
  const { user } = useAuth();
  const needsProfile = user && userProfile &&
    (!userProfile.role || userProfile.role === "UNASSIGNED");

  function closeMenu() {
    if (menu.current) menu.current.open = false;
  }

  useEffect(closeMenu, [pathname]);

  useEffect(() => {
    const updateCompact = () => setCompact(window.scrollY > 100);
    updateCompact();
    window.addEventListener("scroll", updateCompact, { passive: true });
    return () => window.removeEventListener("scroll", updateCompact);
  }, []);

  const [currentLang, setCurrentLang] = useState('en');

  const languages = [
    { value: 'en', label: 'English' },
    { value: 'hi', label: 'हिन्दी' },
    { value: 'mr', label: 'मराठी' },
  ];

  const changeLanguage = (langCode: string) => {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;
    
    // If switching to English, clear cookies and reload to show original content
    if (langCode === 'en') {
      clearGoogleTranslateCookie();
      localStorage.setItem('preferredLanguage', 'en');
      setCurrentLang('en');
      // Reload to reset Google Translate completely
      window.location.reload();
      return;
    }
    
    const select = document.querySelector('.goog-te-combo') as HTMLSelectElement | null;
    if (select) {
      select.value = langCode;
      select.dispatchEvent(new Event('change'));
      setCurrentLang(langCode);
      localStorage.setItem('preferredLanguage', langCode);
    } else {
      // fallback store preference and set state; some pages will initialize translator later
      setCurrentLang(langCode);
      localStorage.setItem('preferredLanguage', langCode);
    }
  };

  // initialize from localStorage and attempt to sync with google translate if present
  useEffect(() => {
    try {
      const stored = localStorage.getItem('preferredLanguage');
      
      // If preference is English, clear any lingering Google Translate cookies
      if (!stored || stored === 'en') {
        clearGoogleTranslateCookie();
        setCurrentLang('en');
        return;
      }
      
      setCurrentLang(stored);

      // Wait for Google Translate to be ready, then apply saved language
      const applyLanguage = () => {
        const select = document.querySelector('.goog-te-combo') as HTMLSelectElement | null;
        if (select && stored && stored !== 'en') {
          select.value = stored;
          select.dispatchEvent(new Event('change'));
        }
      };
      
      // Try immediately and also after a delay for slower loads
      applyLanguage();
      setTimeout(applyLanguage, 1000);
      setTimeout(applyLanguage, 2000);
    } catch {
      // ignore in SSR or if API not present
    }
  }, []);

  // Dynamic navigation items based on user role
  const getNavItems = () => {
    const baseItems = [{ name: "Home", link: "/" }];

    // Add dashboard link only when user is logged in and has a role assigned
    if (userProfile) {
      if (userProfile.role === "WORKER") {
        baseItems.push({ name: "Dashboard", link: "/worker/dashboard" });
      } else if (userProfile.role === "CUSTOMER") {
        baseItems.push({ name: "Dashboard", link: "/customer/dashboard" });
      }
      // Don't add dashboard link for UNASSIGNED role - they should complete onboarding first
    }

    baseItems.push({ name: "Pricing", link: "/pricing" });

    // Contextual Help link: prefer role-specific help when available
    let helpLink = "/help";
    if (userProfile) {
      if (userProfile.role === "WORKER") helpLink = "/worker/help";
      else if (userProfile.role === "CUSTOMER") helpLink = "/customer/help";
    }

    baseItems.push({ name: "Help", link: helpLink });

    return baseItems;
  };

  const navItems = getNavItems();


  const language = (id: string) => (
    <label className="site-language" htmlFor={id}>
      <Globe2 size={17} aria-hidden="true" />
      <span className="sr-only">Language</span>
      <select id={id} value={currentLang} onChange={(event) => changeLanguage(event.target.value)}>
        {languages.map(({ value, label }) => <option value={value} key={value}>{label}</option>)}
      </select>
    </label>
  );

  const themeControl = (
    <Button variant="ghost"
      className="site-icon-button"
      type="button"
      aria-label="Toggle color theme"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
    >
      <Moon className="site-theme-icon dark:hidden" size={18} aria-hidden="true" />
      <Sun className="site-theme-icon hidden dark:block" size={18} aria-hidden="true" />
    </Button>
  );

  const navigation = navItems.map(({ name, link }) => (
    <Link key={link} href={link} aria-current={pathname === link ? "page" : undefined} onClick={closeMenu}>
      {name}
    </Link>
  ));

  const account = !user ? (
    <>
      <Link href="/sign-in" onClick={closeMenu}>Sign in</Link>
      <Button asChild><Link href="/sign-up" onClick={closeMenu}>Sign up</Link></Button>
    </>
  ) : needsProfile ? (
    <Link href="/onboarding" onClick={closeMenu}>Complete profile</Link>
  ) : null;

  return (
    <header className="site-header" data-compact={compact}>
      <div className="site-width site-header-inner">
        <Link className="site-brand" href="/" onClick={closeMenu}>
          <Image className="site-logo" src="/logo.svg" alt="" width={24} height={24} />
          NearServe
        </Link>
        <nav className="site-nav" aria-label="Main navigation">{navigation}</nav>
        <div className="site-header-tools">
          {themeControl}
          {language("header-language")}
          {account}
        </div>
        <details
          ref={menu}
          className="site-menu"
          onKeyDown={(event) => {
            if (event.key === "Escape" && event.currentTarget.open) {
              closeMenu();
              event.currentTarget.querySelector("summary")?.focus();
            }
          }}
        >
          <summary aria-label="Navigation menu">
            <Menu className="site-menu-open-icon" size={21} aria-hidden="true" />
            <X className="site-menu-close-icon" size={21} aria-hidden="true" />
          </summary>
          <div className="site-menu-content">
            <nav aria-label="Main navigation">{navigation}</nav>
            <div className="site-menu-preferences">{language("mobile-language")}{themeControl}</div>
            {account}
          </div>
        </details>
        {user && <div className="site-header-account"><FirebaseUserButton /></div>}
      </div>
    </header>
  );
}
