"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { AuthError, AuthField, AuthForm } from "../auth-form";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";

export default function ResetPasswordPage() {
  const { resetPassword } = useAuth();
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email")).trim();
    setLoading(true);
    setError(false);
    try {
      await resetPassword(email);
      setSent(true);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthForm title="Reset your password" description="Enter your account email to request a reset link.">
      {sent ? (
        <p role="status" className="rounded-md border bg-card p-4 text-sm">If an account uses this email, you&apos;ll receive a reset link. Check your inbox and spam folder.</p>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <AuthField id="reset-email" name="email" label="Email" type="email" autoComplete="email" required disabled={loading} />
          {error && <AuthError message="We couldn’t send a reset link. Check your email address and try again." />}
          <Button type="submit" className="min-h-11 w-full" disabled={loading}>{loading ? "Sending…" : "Send reset link"}</Button>
        </form>
      )}
      <Link href="/sign-in" className="block text-center text-sm text-primary underline underline-offset-4">Back to sign in</Link>
    </AuthForm>
  );
}
