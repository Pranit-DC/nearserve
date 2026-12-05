"use client";

import { Button } from "@/components/ui/button";
import { useState, useRef, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogFooter, DialogTitle, DialogClose } from "@/components/ui/dialog";
import { useAuth } from "@/contexts/AuthContext";
import { FiUser, FiLogOut, FiSettings } from "react-icons/fi";
import Link from "next/link";
import { useUserProfile } from "@/hooks/use-user-profile";

export function FirebaseUserButton() {
  const { user, signOut } = useAuth();
  const { userProfile } = useUserProfile();
  const [isOpen, setIsOpen] = useState(false);
  const [showSignOutConfirm, setShowSignOutConfirm] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [openUp, setOpenUp] = useState(false);

  useEffect(() => {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;
    
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);

      // decide whether to open upward if there's not enough space below
      requestAnimationFrame(() => {
        const btn = buttonRef.current;
        const menu = dropdownRef.current?.querySelector('[data-menu]') as HTMLElement | null;
        if (!btn || !menu) return;
        const btnRect = btn.getBoundingClientRect();
        const menuHeight = menu.offsetHeight;
        const spaceBelow = window.innerHeight - btnRect.bottom;
        setOpenUp(spaceBelow < menuHeight + 8); // 8px buffer
      });
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  if (!user) return null;

  const displayName = user.displayName || userProfile?.name || user.email?.split('@')[0] || "User";
  const photoURL = user.photoURL || userProfile?.workerProfile?.profilePic;
  const initials = displayName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  return (
    <div className="relative px-3" ref={dropdownRef}>
      <Button variant="ghost"
        type="button"
        aria-label="Account menu"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
        onKeyDown={(event) => {
          if (event.key === "Escape") setIsOpen(false);
        }}
        ref={buttonRef}
        className="flex items-center gap-2 rounded-full hover:opacity-80 transition-opacity"
      >
        <div className="w-9 h-9 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-medium ring-1 ring-gray-200 dark:ring-gray-700 hover:ring-gray-300 dark:hover:ring-gray-600 duration-200">
          {photoURL ? (
            <img src={photoURL} alt={displayName} className="w-full h-full rounded-full object-cover" />
          ) : (
            <span className="text-sm">{initials}</span>
          )}
        </div>
      </Button>

      {/* Inline logout for quick access on small screens */}
      <Button variant="ghost"
        onClick={() => setShowSignOutConfirm(true)}
        className="ml-2 md:hidden flex items-center gap-2 text-sm text-red-600 hover:opacity-80"
        aria-label="Sign out"
      >
        <FiLogOut className="w-5 h-5" />
        <span className="ml-1">Sign Out</span>
      </Button>

      {isOpen && (
        <div
          data-menu
          ref={menu => {
            if (menu) {
              const rect = menu.getBoundingClientRect();
              if (rect.right > window.innerWidth) {
                menu.style.left = 'auto';
                menu.style.right = '0px';
                if (rect.width > window.innerWidth) {
                  menu.style.left = '0px';
                  menu.style.right = 'auto';
                  menu.style.width = 'calc(100% - 1rem)';
                  menu.style.maxWidth = 'none';
                }
              } else if (rect.left < 0) {
                menu.style.left = '0px';
                menu.style.right = 'auto';
              }
            }
          }}
          className={`absolute w-64 max-w-[90vw] bg-card rounded-xl  border border-border z-50 ${openUp ? 'bottom-full mb-2' : 'mt-2 top-full'} right-0`}
        >
          <div className="p-4 border-b border-border">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-medium">
                {photoURL ? (
                  <img src={photoURL} alt={displayName} className="w-full h-full rounded-full object-cover" />
                ) : (
                  <span>{initials}</span>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">
                  {displayName}
                </p>
                <p className="text-xs text-muted-foreground truncate">
                  {user.email}
                </p>
              </div>
            </div>
          </div>

          <div className="py-2">
            <Button variant="ghost"
              onClick={() => setShowSignOutConfirm(true)}
              className="w-full flex items-center gap-3 px-4 py-2 text-sm text-destructive hover:bg-muted transition-colors"
            >
              <FiLogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </Button>
          </div>
        </div>
      )}

      {/* Sign Out Confirmation Dialog is now outside the popup menu for robust async handling */}
      <Dialog open={showSignOutConfirm} onOpenChange={setShowSignOutConfirm}>
        <DialogContent className="bg-card rounded-2xl border border-border">
          <DialogHeader>
            <DialogTitle className="text-primary font-semibold">Sign Out</DialogTitle>
          </DialogHeader>
          <div className="py-4 text-foreground text-base">Are you sure you want to sign out?</div>
          <div className="flex gap-4 pt-6 border-t border-border">
            <Button variant="ghost"
              className="flex-1 px-4 py-3 rounded-xl bg-secondary text-secondary-foreground hover:bg-muted transition-colors text-lg font-medium"
              onClick={() => setShowSignOutConfirm(false)}
            >
              Cancel
            </Button>
            <Button variant="ghost"
              className="flex-1 px-4 py-3 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-semibold transition-colors text-lg"
              onClick={async () => {
                await signOut();
                setShowSignOutConfirm(false);
              }}
            >
              Sign Out
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
