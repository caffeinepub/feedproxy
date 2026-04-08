import { cn } from "@/lib/utils";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  Activity,
  BarChart3,
  ChevronRight,
  LayoutDashboard,
  Menu,
  Rss,
  Shield,
  X,
} from "lucide-react";
import { useState } from "react";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/", icon: LayoutDashboard },
  { label: "Feeds", href: "/feeds", icon: Rss },
  { label: "Whitelist", href: "/whitelist", icon: Shield },
  { label: "Cache Stats", href: "/stats", icon: BarChart3 },
];

function Logo() {
  return (
    <div className="flex items-center gap-2.5 px-4 py-4 border-b border-border">
      <div className="w-7 h-7 rounded bg-primary/20 flex items-center justify-center shrink-0">
        <Activity className="w-4 h-4 text-primary" />
      </div>
      <div className="min-w-0">
        <span className="font-display font-semibold text-sm text-foreground tracking-tight">
          FeedProxy
        </span>
        <div className="text-[10px] text-muted-foreground font-mono leading-none mt-0.5">
          CORS · Cache · Aggregate
        </div>
      </div>
    </div>
  );
}

function NavLink({ item, collapsed }: { item: NavItem; collapsed: boolean }) {
  const router = useRouterState();
  const pathname = router.location.pathname;
  const isActive =
    item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
  const Icon = item.icon;

  return (
    <Link
      to={item.href}
      data-ocid={`nav-${item.label.toLowerCase().replace(/\s+/g, "-")}`}
      className={cn(
        "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition-smooth group relative",
        "hover:bg-muted/60 hover:text-foreground",
        isActive ? "nav-active font-medium" : "text-muted-foreground",
      )}
    >
      <Icon
        className={cn(
          "w-4 h-4 shrink-0 transition-colors",
          isActive
            ? "text-primary"
            : "text-muted-foreground group-hover:text-foreground",
        )}
      />
      {!collapsed && <span className="truncate">{item.label}</span>}
      {!collapsed && isActive && (
        <ChevronRight className="w-3 h-3 ml-auto text-primary/60" />
      )}
      {collapsed && (
        <div className="absolute left-full ml-2 px-2 py-1 bg-popover border border-border rounded text-xs text-foreground whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-smooth z-50 shadow-elevated">
          {item.label}
        </div>
      )}
    </Link>
  );
}

function Sidebar({
  collapsed,
  onClose,
  mobile = false,
}: {
  collapsed: boolean;
  onClose?: () => void;
  mobile?: boolean;
}) {
  return (
    <aside
      className={cn(
        "flex flex-col bg-sidebar border-r border-sidebar-border h-full shrink-0 transition-smooth overflow-hidden",
        collapsed ? "w-14" : "w-52",
      )}
    >
      {mobile ? (
        <div className="flex items-center justify-between px-4 py-4 border-b border-border">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded bg-primary/20 flex items-center justify-center">
              <Activity className="w-4 h-4 text-primary" />
            </div>
            <span className="font-display font-semibold text-sm text-foreground">
              FeedProxy
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded hover:bg-muted/60 text-muted-foreground hover:text-foreground transition-smooth"
            aria-label="Close menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <Logo />
      )}

      <nav className="flex-1 p-2 space-y-0.5 overflow-y-auto scrollbar-thin">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.href}
            item={item}
            collapsed={collapsed && !mobile}
          />
        ))}
      </nav>

      {!collapsed && !mobile && (
        <div className="px-4 py-3 border-t border-border">
          <div className="text-[10px] text-muted-foreground font-mono">
            © {new Date().getFullYear()}{" "}
            <a
              href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(typeof window !== "undefined" ? window.location.hostname : "")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-primary transition-colors"
            >
              caffeine.ai
            </a>
          </div>
        </div>
      )}
    </aside>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const router = useRouterState();
  const pathname = router.location.pathname;

  const activeNav = NAV_ITEMS.find((n) =>
    n.href === "/" ? pathname === "/" : pathname.startsWith(n.href),
  );
  const pageTitle = activeNav?.label ?? "FeedProxy";

  return (
    <div className="flex h-screen bg-background overflow-hidden dark">
      {/* Desktop Sidebar */}
      <div className="hidden md:flex">
        <Sidebar collapsed={collapsed} />
      </div>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div
            className="absolute inset-0 bg-background/80 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
            onKeyUp={(e) => e.key === "Escape" && setMobileOpen(false)}
            role="presentation"
          />
          <div className="relative w-52 h-full">
            <Sidebar
              mobile
              onClose={() => setMobileOpen(false)}
              collapsed={false}
            />
          </div>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Header */}
        <header className="h-12 bg-card border-b border-border flex items-center px-4 gap-3 shrink-0">
          <button
            type="button"
            className="md:hidden p-1.5 rounded hover:bg-muted/60 text-muted-foreground hover:text-foreground transition-smooth"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
            data-ocid="header-mobile-menu"
          >
            <Menu className="w-4 h-4" />
          </button>

          <button
            type="button"
            className="hidden md:flex p-1.5 rounded hover:bg-muted/60 text-muted-foreground hover:text-foreground transition-smooth"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            data-ocid="header-collapse-sidebar"
          >
            <Menu className="w-4 h-4" />
          </button>

          <div className="h-4 w-px bg-border mx-1 hidden md:block" />

          <h1 className="font-display font-semibold text-sm text-foreground tracking-tight">
            {pageTitle}
          </h1>

          <div className="flex-1" />

          <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-mono">
            <span
              className="w-1.5 h-1.5 rounded-full bg-success animate-status-pulse"
              aria-label="System live"
            />
            <span className="hidden sm:block">live</span>
          </div>
        </header>

        {/* Scrollable page content */}
        <main
          className="flex-1 overflow-y-auto scrollbar-thin bg-background p-4 md:p-6"
          data-ocid="main-content"
        >
          <div className="animate-fade-in-up">{children}</div>
        </main>
      </div>
    </div>
  );
}
