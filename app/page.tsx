import { Button } from "@/components/ui/button";
import { GetStartedLink } from "@/components/get-started-link";
import Link from "next/link";
import PremiumHero from "@/components/premium-hero";
import { siteConfig } from "@/config/site";

const workflows = [
  {
    title: "For customers",
    items: [
      "Search for workers by trade and location.",
      "Compare experience, portfolios, and customer reviews.",
      "Book a worker, track the job, and pay after completion.",
    ],
  },
  {
    title: "For workers",
    items: [
      "List your skills, rates, and service areas.",
      "Accept bookings and share progress and photos of your work.",
      "Track earnings and collect reviews after each job.",
    ],
  },
];

const steps = [
  ["Set up a profile", "Choose a role. Workers add their skills and service details."],
  ["Request a booking", "Customers pick a time. Workers accept and update the booking."],
  ["Finish the job", "Workers submit photos. Customers check out and can leave a review."],
];

export default function Home() {
  return (
    <>
      <PremiumHero />

      <section id="feature-section" className="market-section site-width market-directory" aria-labelledby="directory-title">
        <h2 id="directory-title">From search to checkout</h2>
        <div className="market-directory-roles">
          {workflows.map(({ title, items }) => (
            <div key={title}>
              <h3>{title}</h3>
              <ul>
                {items.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="market-section market-demo" aria-labelledby="demo-title">
        <div className="site-width market-demo-grid">
          <div>
            <h2 id="demo-title">See a booking in action</h2>
            <p>Watch how a customer finds a worker and requests a service.</p>
          </div>
          {/* Video extensions can add attributes before React hydrates this element. */}
          <video
            aria-label="NearServe booking walkthrough"
            suppressHydrationWarning
            controls
            playsInline
            preload="none"
            poster="/hero/worker-search.webp"
            width={1756}
            height={1080}
          >
            <source src="/Recording_10_25_2026_4_55_27_PM_Nearserve.mp4" type="video/mp4" />
            <a href="/Recording_10_25_2026_4_55_27_PM_Nearserve.mp4">Open the booking walkthrough</a>
          </video>
        </div>
      </section>

      <section className="market-section site-width market-process" aria-labelledby="process-title">
        <h2 id="process-title">Three steps to book a job</h2>
        <ol>
          {steps.map(([title, description]) => (
            <li key={title}>
              <h3>{title}</h3>
              <p>{description}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="market-start" aria-labelledby="start-title">
        <div className="site-width market-start-inner">
          <h2 id="start-title">Hire or offer a service</h2>
          <div className="market-actions">
            <GetStartedLink>Get started</GetStartedLink>
            <Button asChild variant="outline"><a href={siteConfig.learnMoreUrl}>Explore both roles</a></Button>
          </div>
        </div>
      </section>
    </>
  );
}
