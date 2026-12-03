"use client";

import Image from "next/image";
import { Eye, EyeOff } from "lucide-react";
import { useState, type ComponentProps, type ReactNode } from "react";
import { FcGoogle } from "react-icons/fc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";

// Adapted from Blocks.so login-02 and login-05 (MIT).
export function AuthForm({ title, description, children, card = false }: {
  title: string;
  description: string;
  children: ReactNode;
  card?: boolean;
}) {
  return (
    <section className={card ? "mx-auto w-full max-w-md" : "mx-auto w-full max-w-sm"} aria-labelledby="auth-heading">
      <header className="mb-6 flex flex-col items-center gap-2 text-center">
        <Image src="/logo.svg" alt="" width={34} height={34} className="site-logo mb-2" />
        <h1 id="auth-heading" className="auth-title text-balance">{title}</h1>
        <p className="text-sm text-muted-foreground">{description}</p>
      </header>
      <div className={card ? "space-y-5 rounded-lg border bg-card p-5 shadow-xs sm:p-6" : "space-y-5"}>
        {children}
      </div>
    </section>
  );
}

export function AuthField({ label, id, ...props }: ComponentProps<typeof Input> & { label: string; id: string }) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} className="min-h-11" {...props} />
    </div>
  );
}

export function PasswordField({ label, id, trailing, ...props }: ComponentProps<typeof Input> & { label: string; id: string; trailing?: ReactNode }) {
  const [show, setShow] = useState(false);
  return (
    <div className="grid gap-1.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <Label htmlFor={id}>{label}</Label>{trailing}
      </div>
      <div className="relative">
        <Input id={id} {...props} type={show ? "text" : "password"} className="min-h-11 pr-12" />
        <Button
          type="button"
          variant="ghost"
          className="absolute inset-y-0 right-0 h-full w-11 p-0 text-muted-foreground"
          onClick={() => setShow(!show)}
          aria-label={show ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
        >
          {show ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
        </Button>
      </div>
    </div>
  );
}

export function GoogleAuthOption({ disabled, onClick }: { disabled: boolean; onClick: () => void }) {
  return (
    <>
      <div className="relative">
        <Separator className="absolute inset-x-0 top-1/2" />
        <div className="relative mx-auto w-fit bg-[var(--auth-surface,var(--background))] px-2 text-xs text-muted-foreground">or</div>
      </div>
      <Button type="button" variant="outline" className="min-h-11 w-full" onClick={onClick} disabled={disabled}>
        <FcGoogle aria-hidden="true" />Continue with Google
      </Button>
    </>
  );
}

export function AuthError({ message }: { message: string }) {
  return <p role="alert" className="rounded-md border border-destructive/25 bg-danger-surface px-3 py-2 text-sm text-destructive">{message}</p>;
}
