"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function ResetPasswordPage() {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await resetPassword(email.trim());
      setSent(true);
    } catch {
      setError("We couldn't send a reset link. Check your email address and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="w-full border-none bg-white/90 shadow-xl dark:bg-black/90">
      <CardHeader>
        <CardTitle>Reset your password</CardTitle>
        <CardDescription>Enter your account email to request a password reset link.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {sent ? (
          <p role="status" className="text-sm">If an account uses this email, you'll receive a reset link. Check your inbox and spam folder.</p>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="reset-email">Email</Label>
              <Input id="reset-email" type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} disabled={loading} />
            </div>
            {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
            <Button type="submit" className="w-full" disabled={loading}>{loading ? "Sending…" : "Send reset link"}</Button>
          </form>
        )}
        <Link href="/sign-in" className="block text-center text-sm underline underline-offset-4">Back to sign in</Link>
      </CardContent>
    </Card>
  );
}
