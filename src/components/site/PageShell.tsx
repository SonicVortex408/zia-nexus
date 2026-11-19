import { Link } from "@tanstack/react-router";
import { Crosshair, ShoppingBag, User } from "lucide-react";
import type { ReactNode } from "react";
import { categoryNav } from "@/lib/catalog";
import { cartCount, useStore } from "@/lib/store";

export function PageShell({ children, eyebrow, title, intro }: { children: ReactNode; eyebrow?: string; title: string; intro?: string }) {
  const count = useStore(cartCount);
  return (
    <div className="min-h-screen bg-surface text-foreground">
      <header className="sticky top-0 z-40 border-b border-border bg-surface-elevated/95 backdrop-blur-md">
        <nav aria-label="Primary" className="mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link to="/shop" className="flex items-center gap-2" aria-label="NEXUS shop">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-ink font-display text-sm font-bold text-primary-foreground">N</span>
            <span className="font-display text-lg font-bold text-ink">NEXUS</span>
          </Link>
          <div className="hidden items-center gap-6 text-sm font-medium text-ink-muted lg:flex">
            {categoryNav.map((c) => (
              <Link key={c.slug} to="/category/$slug" params={{ slug: c.slug }} className="hover:text-ink" activeProps={{ className: "text-ink" }}>{c.label}</Link>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <Link to="/calibrate" aria-label="Calibrate gaze" className="inline-flex min-h-10 items-center gap-2 rounded-full px-3 text-sm text-ink-muted ring-1 ring-border hover:text-ink"><Crosshair className="h-4 w-4" /><span className="hidden sm:inline">Calibrate</span></Link>
            <Link to="/account" className="inline-flex min-h-10 items-center gap-2 rounded-full px-3 text-sm text-ink-muted hover:text-ink"><User className="h-4 w-4" /><span className="hidden sm:inline">Account</span></Link>
            <Link to="/cart" aria-label={`Cart with ${count} items`} className="relative inline-flex min-h-10 items-center gap-2 rounded-full bg-ink px-4 text-sm text-primary-foreground">
              <ShoppingBag className="h-4 w-4" /><span className="hidden sm:inline">Cart</span>
              <span className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-brand text-[10px] font-bold text-primary-foreground">{count}</span>
            </Link>
          </div>
        </nav>
        {/* phones: categories as a scrollable row (the inline links above are desktop-only) */}
        <div className="flex gap-2 overflow-x-auto border-t border-border px-4 py-2 no-scrollbar lg:hidden">
          {categoryNav.map((c) => (
            <Link key={c.slug} to="/category/$slug" params={{ slug: c.slug }} className="whitespace-nowrap rounded-full bg-muted px-3.5 py-1.5 text-xs font-semibold text-muted-foreground" activeProps={{ className: "!bg-ink !text-primary-foreground" }}>{c.label}</Link>
          ))}
        </div>
      </header>
      <main className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6 sm:py-12 lg:py-16">
        {eyebrow && <p className="text-xs font-semibold uppercase tracking-widest text-brand">{eyebrow}</p>}
        <h1 className="mt-2 font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl">{title}</h1>
        {intro && <p className="mt-4 max-w-2xl text-ink-muted">{intro}</p>}
        <div className="mt-6 sm:mt-10">{children}</div>
      </main>
      <footer className="border-t border-border bg-surface-elevated">
        <div className="mx-auto flex max-w-[1400px] flex-wrap gap-x-6 gap-y-2 px-6 py-8 text-sm text-muted-foreground">
          <Link to="/help" className="hover:text-ink">Help</Link>
          <Link to="/shipping" className="hover:text-ink">Shipping & Returns</Link>
          <Link to="/contact" className="hover:text-ink">Contact</Link>
          <Link to="/privacy" className="hover:text-ink">Privacy</Link>
          <Link to="/terms" className="hover:text-ink">Terms</Link>
          <span className="ml-auto">© 2026 Nexus Market</span>
        </div>
      </footer>
    </div>
  );
}

export const btn = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-ink px-6 text-sm font-semibold text-primary-foreground transition-colors hover:bg-ink/85 disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50";
export const btnOutline = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-border bg-surface-elevated px-6 text-sm font-semibold text-ink hover:bg-muted disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50";
export const card = "rounded-2xl bg-surface-elevated p-6 ring-1 ring-border";
export const input = "h-11 w-full rounded-xl bg-surface px-4 text-sm text-ink ring-1 ring-border focus:outline-none focus:ring-2 focus:ring-brand/40";
