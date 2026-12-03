"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { AuthError, AuthField, AuthForm, GoogleAuthOption, PasswordField } from "../auth-form";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";

export default function SignUpPage() {
  const [pending, setPending] = useState<"email" | "google">();
  const [error, setError] = useState<string>();
  const { signUp, signInWithGoogle } = useAuth();
  const router = useRouter();

  async function authenticate(provider: "email" | "google", form?: FormData) {
    setError(undefined);
    if (form && form.get("password") !== form.get("confirmPassword")) {
      setError("Passwords don't match.");
      return;
    }
    setPending(provider);
    try {
      if (form) await signUp(String(form.get("email")), String(form.get("password")), String(form.get("name")));
      else await signInWithGoogle();
      toast.success(provider === "google" ? "Signed up with Google successfully!" : "Account created successfully!");
      router.push("/onboarding");
    } catch (failure) {
      setError(failure instanceof Error && failure.message ? failure.message : "Failed to create account. Try again.");
    } finally {
      setPending(undefined);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void authenticate("email", new FormData(event.currentTarget));
  }

  return (
    <AuthForm title="Create an account" description="Get started as a customer or a worker." card>
      <form onSubmit={submit} className="space-y-4">
        <AuthField id="name" name="name" label="Full name" autoComplete="name" required />
        <AuthField id="email" name="email" label="Email" type="email" autoComplete="email" required />
        <AuthField id="phone" name="phone" label="Phone number" type="tel" autoComplete="tel" required />
        <PasswordField id="password" name="password" label="Password" autoComplete="new-password" required minLength={6} />
        <PasswordField id="confirmPassword" name="confirmPassword" label="Confirm password" autoComplete="new-password" required />
        <Button type="submit" className="min-h-11 w-full" disabled={Boolean(pending)}>{pending === "email" ? "Creating account…" : "Create account"}</Button>
      </form>
      <div className="space-y-3 [--auth-surface:var(--card)]">
        <GoogleAuthOption onClick={() => void authenticate("google")} disabled={Boolean(pending)} />
      </div>
      {error && <AuthError message={error} />}
      <p className="text-center text-sm text-muted-foreground">
        Already have an account? <Link href="/sign-in" className="font-medium text-primary underline underline-offset-4">Sign in</Link>
      </p>
      <p className="text-center text-xs text-muted-foreground">
        By creating an account, you agree to our{" "}
        <Link href="/terms" className="underline">Terms of Service</Link>{" "}and{" "}
        <Link href="/privacy" className="underline">Privacy Policy</Link>.
      </p>
    </AuthForm>
  );
}
