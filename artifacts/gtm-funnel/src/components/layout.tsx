import { Link, useLocation } from "wouter";
import {
  LayoutDashboard,
  Users,
  PenTool,
  Send,
  Megaphone,
  Share2,
  Settings,
  Zap,
  Activity,
} from "lucide-react";
import { ReactNode } from "react";

const NAV_ITEMS = [
  { name: "Dashboard",    href: "/",           icon: LayoutDashboard, hint: "Overview" },
  { name: "Leads",        href: "/leads",       icon: Users,           hint: "Pipeline" },
  { name: "Content",      href: "/content",     icon: PenTool,         hint: "LinkedIn posts" },
  { name: "Outreach",     href: "/outreach",    icon: Send,            hint: "DMs & emails" },
  { name: "Campaigns",    href: "/campaigns",   icon: Megaphone,       hint: "Email & ads" },
  { name: "Affiliates",   href: "/affiliates",  icon: Share2,          hint: "Rev share" },
];

export function Layout({ children }: { children: ReactNode }) {
  const [location] = useLocation();

  const isActive = (href: string) =>
    href === "/" ? location === "/" : location.startsWith(href);

  return (
    <div className="flex h-screen w-full bg-background overflow-hidden">
      {/* ── Sidebar ── */}
      <aside className="w-56 flex flex-col h-full border-r border-border bg-sidebar shrink-0">

        {/* Brand */}
        <div className="px-4 h-14 flex items-center gap-3 border-b border-border shrink-0">
          <div className="w-8 h-8 rounded-lg icon-gradient flex items-center justify-center shrink-0">
            <Zap className="w-4 h-4 text-white" strokeWidth={2.5} />
          </div>
          <div className="leading-none">
            <p className="text-xs font-bold text-foreground tracking-tight">GTM Funnel</p>
            <p className="text-[10px] text-muted-foreground mt-0.5">Command Center</p>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-2 py-3 space-y-0.5 overflow-y-auto">
          <p className="px-2 pb-1.5 text-[10px] uppercase tracking-widest text-muted-foreground font-semibold">
            Funnel Stages
          </p>
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`nav-item flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium transition-all duration-150 group relative ${
                  active
                    ? "nav-active bg-accent text-primary"
                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-foreground"
                }`}
              >
                <item.icon
                  className={`w-4 h-4 shrink-0 ${active ? "text-primary" : "text-muted-foreground group-hover:text-foreground"}`}
                  strokeWidth={active ? 2.5 : 2}
                />
                <span>{item.name}</span>
                {active && (
                  <span className="ml-auto w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Bottom */}
        <div className="px-2 py-3 border-t border-border space-y-0.5">
          {/* Live indicator */}
          <div className="flex items-center gap-2 px-2.5 py-1.5 mb-1">
            <Activity className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-[11px] text-muted-foreground">System live</span>
            <span className="ml-auto w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          </div>
          <Link
            href="/settings"
            className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium transition-all duration-150 group ${
              isActive("/settings")
                ? "nav-active bg-accent text-primary"
                : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-foreground"
            }`}
          >
            <Settings className="w-4 h-4 shrink-0 text-muted-foreground group-hover:text-foreground" strokeWidth={2} />
            <span>Settings</span>
          </Link>
        </div>
      </aside>

      {/* ── Main ── */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-6xl mx-auto px-6 py-6">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
