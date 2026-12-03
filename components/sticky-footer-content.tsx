import Link from "next/link";

const platformLinks = [
  { href: "/onboarding", label: "Find workers" },
  { href: "/onboarding", label: "Post jobs" },
  { href: "/pricing", label: "Pricing" },
];

const supportLinks = [
  { href: "/help", label: "Help center" },
  { href: "/help", label: "Contact us" },
];

export default function StickyFooterContent() {
  return (
    <div className="site-width site-footer-inner">
      <div className="site-footer-main">
        <nav aria-label="Platform">
          <h2>Platform</h2>
          {platformLinks.map(({ href, label }) => <Link href={href} key={label}>{label}</Link>)}
        </nav>
        <nav aria-label="Support">
          <h2>Support</h2>
          {supportLinks.map(({ href, label }) => <Link href={href} key={label}>{label}</Link>)}
        </nav>
      </div>
      <Link className="site-footer-mast" href="/">NearServe</Link>
      <div className="site-footer-end">
        <a href="#main-content">Back to top</a>
        <p>© {new Date().getFullYear()} NearServe. All rights reserved.</p>
      </div>
    </div>
  );
}
