import { Button } from "@/components/ui/button";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Pricing | NearServe",
  description: "Customers pay the agreed job price. NearServe deducts a 10% fee from worker earnings.",
};

const rates = [
  {
    title: "Customers",
    fee: "0%",
    description: "You pay the agreed job charge.",
    features: ["Browse worker profiles and request bookings", "Track bookings and job progress", "Check out online after the work is done"],
  },
  {
    title: "Workers",
    fee: "10%",
    description: "NearServe deducts the fee from worker earnings.",
    features: ["List skills, rates, and examples of your work", "Receive job requests and update job status", "See your job history and earnings"],
  },
];

export default function PricingPage() {
  return (
    <div className="site-width price-page">
      <header className="market-section price-intro">
        <h1 className="display-title">Fees per completed job</h1>
        <p>There are no subscriptions or monthly fees.</p>
        <Button asChild><Link href="/sign-up">Create an account</Link></Button>
      </header>

      <div className="price-rates" aria-label="Platform fees by role">
        {rates.map(({ title, fee, description, features }) => (
          <section key={title}>
            <h2>{title}</h2>
            <p className="price-number">{fee}</p>
            <p>{description}</p>
            <details className="content-disclosure price-features">
              <summary>What’s included</summary>
              <ul className="disclosure-body">{features.map((feature) => <li key={feature}>{feature}</li>)}</ul>
            </details>
          </section>
        ))}
      </div>

      <section className="market-section price-example" aria-labelledby="price-example-title">
        <h2 id="price-example-title">A ₹1,000 job</h2>
        <dl>
          <div><dt>Customer pays</dt><dd>₹1,000</dd></div>
          <div><dt>NearServe fee (10%)</dt><dd>₹100</dd></div>
          <div><dt>Worker earnings</dt><dd>₹900</dd></div>
        </dl>
        <p>For more about fees and payouts, visit the <Link className="text-link" href="/help">help center</Link>.</p>
      </section>
    </div>
  );
}
