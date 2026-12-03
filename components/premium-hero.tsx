import Link from "next/link";
import { Github } from "lucide-react";
import { siteConfig } from "@/config/site";

const previews = [
  { name: "worker-dashboard", description: "Worker dashboard showing jobs and earnings" },
  { name: "customer-dashboard", description: "Customer dashboard in Hindi showing service categories" },
  { name: "worker-search", description: "Worker search showing trade filters and a map" },
];

export default function PremiumHero() {
  return (
    <section className="market-hero" aria-labelledby="market-title">
      <div className="market-hero-inner">
        <div className="market-hero-copy">
          <h1 className="display-title" id="market-title">Find skilled workers near you, instantly</h1>
          <p>The modern platform connecting blue‑collar workers with local opportunities. Built for reliability. Designed for growth.</p>
          <div className="market-actions">
            <Link className="site-button" href={siteConfig.getStartedUrl}>
              Get Started
            </Link>
            <Link className="site-button site-button-secondary" href="https://github.com/Pranit-DC/nearserve">
              <Github aria-hidden="true" size={18} />
              GitHub
            </Link>
          </div>
        </div>
        <div className="market-hero-visual">
          <figure className="market-hero-stack" tabIndex={0} aria-label="Three views of NearServe">
            <div className="market-hero-stage">
              {previews.map(({ name, description }) => (
                <div
                  key={name}
                  className={`market-hero-panel market-hero-panel-${name}`}
                  role="img"
                  aria-label={description}
                />
              ))}
            </div>
          </figure>
        </div>
      </div>
    </section>
  );
}
