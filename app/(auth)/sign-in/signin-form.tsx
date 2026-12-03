"use client";

import { useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { AuthError, AuthField, AuthForm, GoogleAuthOption, PasswordField } from "../auth-form";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";

export function SignInForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState<"email" | "google">();
  const [error, setError] = useState<string>();
  const { signIn, signInWithGoogle } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedRedirect = searchParams?.get("redirect");
  const redirect = requestedRedirect?.startsWith("/") && !requestedRedirect.startsWith("//") && !requestedRedirect.includes("\\")
    ? requestedRedirect
    : "/auth-redirect";

  async function authenticate(provider: "email" | "google") {
    setPending(provider);
    setError(undefined);
    try {
      if (provider === "email") await signIn(email, password);
      else await signInWithGoogle();
      toast.success("Signed in successfully!");
      router.push(redirect);
    } catch (failure) {
      setError(failure instanceof Error && failure.message ? failure.message : "Failed to sign in. Try again.");
    } finally {
      setPending(undefined);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void authenticate("email");
  }

  return (
    <AuthForm title="Sign in" description="Sign in to your NearServe account.">
      <form onSubmit={submit} className="space-y-4">
        <AuthField id="email" label="Email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
        <PasswordField id="password" label="Password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required
          trailing={<Link href="/reset-password" className="text-xs font-medium text-primary underline-offset-4 hover:underline">Forgot password?</Link>} />
        <Button type="submit" className="min-h-11 w-full" disabled={Boolean(pending)}>{pending === "email" ? "Signing in…" : "Sign in"}</Button>
      </form>
      <GoogleAuthOption onClick={() => void authenticate("google")} disabled={Boolean(pending)} />
      {error && <AuthError message={error} />}
      <p className="text-center text-sm text-muted-foreground">
        New to NearServe? <Link href="/sign-up" className="font-medium text-primary underline underline-offset-4">Create an account</Link>
      </p>
    </AuthForm>
  );
}
