import { Link, useLocation } from "wouter";
import { ReactNode } from "react";

const NAV_ITEMS = [
  { name: "Overview", href: "/" },
  { name: "Leads", href: "/leads" },
  { name: "Outreach", href: "/outreach" },
  { name: "Content", href: "/content" },
  { name: "Campaigns", href: "/campaigns" },
  { name: "Partners", href: "/affiliates" },
];

export function Layout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const isActive = (href: string) => (href === "/" ? location === "/" : location.startsWith(href));

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b-2 border-foreground">
        <div className="max-w-6xl mx-auto px-6 flex flex-wrap items-end justify-between gap-x-8">
          <Link href="/" className="py-4 flex items-baseline gap-3">
            <span className="font-serif text-2xl tracking-tight">GTM Funnel</span>
            <span className="eyebrow hidden md:inline">Pipeline ledger</span>
          </Link>
          <nav className="flex gap-6 overflow-x-auto">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`py-4 text-sm whitespace-nowrap border-b-[3px] -mb-[2px] ${
                  isActive(item.href)
                    ? "border-primary text-foreground font-semibold"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                {item.name}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main className="max-w-6xl mx-auto px-6 py-10">{children}</main>
    </div>
  );
}
