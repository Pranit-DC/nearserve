"use client";

import Link from "next/link";
import FaqSection from "@/components/ui/messaging-like-qna";
import { HelpCircle } from "lucide-react";

export default function HelpCenter({ audience }: { audience?: "customer" | "worker" }) {
  const questions = [
    { id: 1, question: "How do I get started?", answer: "Sign up, choose a customer or worker profile, and complete onboarding. Workers can add skills, rates, service areas and previous work. Customers can search workers and request a booking." },
    { id: 2, question: "Why isn't my location loading?", answer: "Allow location access in your browser and enable device location. Use HTTPS or localhost. If location lookup is unavailable, enter your address, city, state, country and postal code manually." },
    { id: 3, question: "How do bookings work?", answer: "Customers choose a worker and request a service at a scheduled time. The assigned worker accepts the booking and updates its progress. Both people can follow the status in their dashboard." },
    { id: 4, question: "What does a completed job cost?", answer: "The customer pays the agreed job charge through checkout. A 10% platform fee is deducted from that amount when calculating worker earnings. For a ₹1,000 job, the customer pays ₹1,000 and the worker earnings are ₹900. The earnings dashboard records earnings; it does not make automatic bank payouts." },
    { id: 5, question: "Do I need a subscription?", answer: "No. Subscription and usage-limit features are disabled. You can create a profile and use the booking flow without a monthly subscription." },
    { id: 6, question: "How do reviews and notifications work?", answer: "Customers can review their own completed jobs. Job updates appear in the notification center. Browser push notifications require permission and browser support; you can still check updates in your dashboard." },
    { id: 7, question: "I forgot my password. What should I do?", answer: "Use Forgot password on the sign-in page to request a reset link. Check your spam folder too. If you originally signed in with Google, continue with Google." },
  ];
  const title = audience ? `${audience === "worker" ? "Worker" : "Customer"} Help` : "Help Center";
  return (
    <main className="min-h-screen bg-white px-4 pb-16 pt-28 dark:bg-[#212121] sm:px-6">
      <div className="mx-auto max-w-3xl space-y-8">
        <header className="space-y-3 text-center">
          <HelpCircle className="mx-auto h-10 w-10 text-blue-600 dark:text-blue-400" aria-hidden="true" />
          <h1 className="text-3xl font-semibold">{title}</h1>
          <p className="text-muted-foreground">Answers about profiles, location, bookings and payments.</p>
        </header>
        <FaqSection data={questions} />
        <nav aria-label="Help links" className="flex flex-wrap justify-center gap-6 text-sm">
          <Link className="underline underline-offset-4" href="/pricing">View pricing</Link>
          <Link className="underline underline-offset-4" href="/reset-password">Reset password</Link>
          <a className="underline underline-offset-4" href="https://github.com/Pranit-DC/nearserve/issues" target="_blank" rel="noopener noreferrer">Report a technical issue</a>
        </nav>
        <p className="text-center text-sm text-muted-foreground">When reporting an issue, describe what happened and the page you were using. Keep passwords, identity numbers, payment details and private addresses out of public issue reports.</p>
      </div>
    </main>
  );
}
