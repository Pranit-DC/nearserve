import Link from "next/link";
import FaqSection from "@/components/ui/messaging-like-qna";
import { helpTopics } from "@/lib/help-topics";

const topics = [
  {
    ...helpTopics.account,
    questions: [
      {
        id: 1,
        question: "How do I get started?",
        answer: "Sign up and choose a role. Customers can search for workers and request bookings. Workers can list skills, rates, service areas, and past work.",
      },
      {
        id: 7,
        question: "How do I reset my password?",
        answer: "Choose Forgot password on the sign-in page and check your inbox and spam folder. If you originally signed in with Google, continue with Google.",
      },
      {
        id: 2,
        question: "Why isn’t my location loading?",
        answer: "Allow location access in your browser and device settings. Location requires HTTPS or localhost. You can also enter your address, city, state, country, and postal code manually.",
      },
    ],
  },
  {
    ...helpTopics.bookings,
    questions: [
      {
        id: 3,
        question: "How do bookings work?",
        answer: "The customer picks a worker and requests a time. Once the worker accepts, both can follow job progress in their dashboards.",
      },
      {
        id: 4,
        question: "What does a completed job cost?",
        answer: "The customer pays the agreed job charge. NearServe deducts 10% when calculating worker earnings. On a ₹1,000 job, the customer pays ₹1,000 and the worker earns ₹900. The dashboard records those earnings. It does not make automatic bank payouts.",
      },
      {
        id: 5,
        question: "Do I need a subscription?",
        answer: "Profile setup and bookings are available without a monthly subscription.",
      },
      {
        id: 6,
        question: "Where are reviews and job updates?",
        answer: "Customers can review their own completed jobs. Check your dashboard or notification center for job updates. Browser push requires permission and a supported browser.",
      },
    ],
  },
];

export default function HelpCenter({ audience }: { audience?: "customer" | "worker" }) {
  const title = audience ? `${audience === "worker" ? "Worker" : "Customer"} Help` : "Help Center";
  return (
    <div className={audience && "workspace-help"}>
      <section className="site-width market-section help-page">
        <header>
          <h1 className="display-title">{title}</h1>
          <p>Find answers by topic.</p>
          <nav aria-label="Help links" className="help-links">
            <Link className="text-link" href="/pricing">View pricing</Link>
            <Link className="text-link" href="/reset-password">Reset password</Link>
          </nav>
        </header>
        <div>
          <FaqSection topics={topics} />
          <details id={helpTopics.report.id} className="content-disclosure help-report">
            <summary>{helpTopics.report.title}</summary>
            <div className="disclosure-body">
              <p>When reporting an issue, describe what happened and the page you were using. Keep passwords, identity numbers, payment details and private addresses out of public issue reports.</p>
              <a className="text-link" href="https://github.com/Pranit-DC/nearserve/issues" target="_blank" rel="noopener noreferrer">Open GitHub issues</a>
            </div>
          </details>
        </div>
      </section>
    </div>
  );
}
