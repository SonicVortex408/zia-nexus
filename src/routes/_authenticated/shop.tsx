import { createFileRoute, Link } from "@tanstack/react-router";
import { a11yPrefs } from "@/lib/a11yPrefs";
import { ShoppingBag, User, Menu, X, Filter, Crosshair } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { fallback, zodValidator } from "@tanstack/zod-adapter";
import { z } from "zod";
import heroImg from "@/assets/hero-marketplace.jpg";
import { catalog, categories } from "@/lib/catalog";
import { applyFilters, defaultFilters, type CatalogFilterState } from "@/lib/catalogFilters";
import { searchCatalog } from "@/lib/search";
import { cartCount as selectCartCount, useStore } from "@/lib/store";
import { ProductCard } from "@/components/commerce/ProductCard";
import { FilterSidebar, PriceChecks, SortSelect } from "@/components/commerce/CatalogFilters";
import { SearchBox } from "@/components/commerce/SearchBox";
import { AccountBar } from "@/components/AccountBar";
import { Button } from "@/components/ui/button";
import { hasCurrentConsent, readStudy } from "@/lib/study";
import { registerFilterTarget } from "@/lib/filterSuggest";
import { orderByInterest, startInterestTracking } from "@/lib/interest";
import { readStoredStudyMode } from "@/components/seams/StudyMode";
import { track } from "@/zia/lib/telemetry.js";


export const Route = createFileRoute("/_authenticated/shop")({
  validateSearch: zodValidator(z.object({ q: fallback(z.string(), "").default("") })),
  head: () => ({
    meta: [
      { title: "Nexus Market — Premium Tech & Lifestyle Gear" },
      { name: "description", content: "Browse a curated marketplace of futuristic tech, accessories, and lifestyle gear. Clean, fast, and responsive." },
      { property: "og:title", content: "Nexus Market — Premium Tech & Lifestyle Gear" },
      { property: "og:description", content: "Browse a curated marketplace of futuristic tech, accessories, and lifestyle gear." },
      { property: "og:type", content: "website" },
    ],
  }),
  component: MarketplaceHome,
});


function MarketplaceHome() {
  const { q } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [filters, setFilters] = useState<CatalogFilterState>(defaultFilters);
  const [hasConsent, setHasConsent] = useState(false);
  useEffect(() => setHasConsent(hasCurrentConsent(readStudy())), []);
  const cartCount = useStore(selectCartCount);
  const setQuery = (next: string) => void navigate({ to: ".", search: { q: next }, replace: true });

  // one-tap filter suggestions (gaze micro-assist) apply through this page's own state
  const filtersRef = useRef(filters);
  filtersRef.current = filters;
  useEffect(() => { registerFilterTarget({ get: () => filtersRef.current, set: setFilters }); return () => registerFilterTarget(null); }, []);
  // Between-page personalisation: decided ONCE on entering the page (never reshuffles what is on screen).
  const [personal] = useState(() => { startInterestTracking(); return orderByInterest(catalog); });
  const [useDefaultOrder, setUseDefaultOrder] = useState(false);
  const adaptive = readStoredStudyMode() !== "static" && !a11yPrefs.get().adaptiveOff;
  const reorder = personal.personalised && adaptive && !useDefaultOrder;
  useEffect(() => {
    if (personal.personalised) track("assist", { kind: "reorder", reason: "page_entry", applied: adaptive, scope: "shop", detail: `Products like the ${personal.topic}s you looked at come first.` });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const visibleProducts = useMemo(
    () => (q.trim() ? applyFilters(searchCatalog(q), filters, true) : reorder && filters.sort === "Featured" ? applyFilters(personal.items, filters, true) : applyFilters(catalog, filters)),
    [filters, q, reorder, personal],
  );

  return (
    <div className="min-h-screen bg-surface text-foreground">
      {/* Utility bar */}
      {/* Utility bar: on phones only the account/study controls, scrollable sideways (links move to the menu) */}
      <div className="border-b border-border bg-surface-elevated">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4 overflow-x-auto px-4 py-2 text-[11px] font-medium tracking-wide text-muted-foreground no-scrollbar sm:px-6">
          <div className="hidden items-center gap-6 md:flex">
            <Link to="/stores" className="hover:text-foreground transition-colors">Store locator</Link>
            <Link to="/help" className="hover:text-foreground transition-colors">Help</Link>
            <Link to="/track-order" className="hover:text-foreground transition-colors">Track order</Link>
            <Link to="/consent" className="hover:text-foreground transition-colors">Join the study</Link>
          </div>
          <div className="flex shrink-0 items-center gap-2 md:ml-auto">
            <AccountBar />
            <Button asChild variant="outline" size="sm" className="hidden h-7 rounded-full px-3 text-[11px] shadow-none sm:inline-flex">
              <Link to="/auth">Join</Link>
            </Button>
            <Button asChild size="sm" className="h-7 rounded-full px-3 text-[11px] shadow-none">
              <Link to={hasConsent ? "/calibrate" : "/consent"}><Crosshair className="h-3.5 w-3.5" />Calibrate</Link>
            </Button>
          </div>
        </div>
      </div>

      {/* Primary nav */}
      <nav className="sticky top-0 z-50 border-b border-border bg-surface-elevated/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-6 px-4 py-3 sm:px-6">
          <Link to="/shop" aria-label="NEXUS shop home" className="flex items-center gap-2 flex-none">
            <div className="grid h-8 w-8 place-items-center rounded-lg bg-ink text-primary-foreground">
              <span className="font-display text-sm font-bold">N</span>
            </div>
            <span className="font-display text-xl font-bold tracking-tight text-ink">NEXUS</span>
          </Link>

          <div className="hidden lg:flex items-center gap-8 text-sm font-medium text-ink-muted">
            <Link to="/category/$slug" params={{ slug: "new-arrivals" }} className="hover:text-ink transition-colors">New Arrivals</Link>
            <Link to="/category/$slug" params={{ slug: "audio" }} className="hover:text-ink transition-colors">Audio</Link>
            <Link to="/category/$slug" params={{ slug: "wearables" }} className="hover:text-ink transition-colors">Wearables</Link>
            <Link to="/category/$slug" params={{ slug: "workspace" }} className="hover:text-ink transition-colors">Workspace</Link>
            <Link to="/category/$slug" params={{ slug: "accessories" }} className="hover:text-ink transition-colors">Accessories</Link>
          </div>

          <div className="flex flex-1 items-center justify-end gap-4">
            <div className="relative hidden sm:block w-full max-w-md">
              <SearchBox value={q} onValueChange={setQuery} inputClassName="h-10 w-full rounded-full bg-surface pl-10 pr-4 text-sm text-ink ring-1 ring-border placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-brand/40 transition-all" />
            </div>
            <Button asChild variant="ghost" size="sm" className="hidden rounded-full text-ink-muted shadow-none hover:text-ink sm:flex">
              <Link to="/account" aria-label="Account"><User className="h-5 w-5" />
              <span className="hidden xl:inline">Account</span></Link>
            </Button>
            <Button asChild variant="outline" size="icon" className="rounded-full shadow-none sm:hidden">
              <Link to={hasConsent ? "/calibrate" : "/consent"} aria-label="Calibrate gaze"><Crosshair className="h-4 w-4" /></Link>
            </Button>
            <Button asChild className="relative flex rounded-full bg-ink px-4 text-primary-foreground hover:bg-ink/85">
              <Link to="/cart" aria-label={`Cart with ${cartCount} items`}>
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">Cart</span>
              <span className="absolute -top-1.5 -right-1.5 grid h-5 w-5 place-items-center rounded-full bg-brand text-[10px] font-bold text-white ring-2 ring-surface-elevated">
                {cartCount}
              </span>
              </Link>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="text-ink-muted hover:text-ink lg:hidden"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle menu" aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </Button>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-border bg-surface-elevated px-4 py-4">
            <div className="flex flex-col gap-2 text-sm font-medium text-ink-muted">
              <Link to="/category/$slug" params={{ slug: "new-arrivals" }} className="rounded-lg px-3 py-2 hover:bg-muted hover:text-ink">New Arrivals</Link>
              <Link to="/category/$slug" params={{ slug: "audio" }} className="rounded-lg px-3 py-2 hover:bg-muted hover:text-ink">Audio</Link>
              <Link to="/category/$slug" params={{ slug: "wearables" }} className="rounded-lg px-3 py-2 hover:bg-muted hover:text-ink">Wearables</Link>
              <Link to="/category/$slug" params={{ slug: "workspace" }} className="rounded-lg px-3 py-2 hover:bg-muted hover:text-ink">Workspace</Link>
              <Link to="/category/$slug" params={{ slug: "accessories" }} className="rounded-lg px-3 py-2 hover:bg-muted hover:text-ink">Accessories</Link>
            </div>
            <div className="mt-4 flex flex-col gap-2 border-t border-border pt-4 text-sm font-medium text-ink-muted md:hidden">
              <Link to="/account" className="rounded-lg px-3 py-2 hover:bg-muted hover:text-ink">Account</Link>
              <Link to={hasConsent ? "/calibrate" : "/consent"} className="rounded-lg px-3 py-2 hover:bg-muted hover:text-ink">Calibrate gaze</Link>
              <Link to="/consent" className="rounded-lg px-3 py-2 hover:bg-muted hover:text-ink">Join the study</Link>
              <Link to="/track-order" className="rounded-lg px-3 py-2 hover:bg-muted hover:text-ink">Track order</Link>
              <Link to="/stores" className="rounded-lg px-3 py-2 hover:bg-muted hover:text-ink">Store locator</Link>
              <Link to="/help" className="rounded-lg px-3 py-2 hover:bg-muted hover:text-ink">Help</Link>
            </div>
            <div className="mt-4 sm:hidden">
              <div className="relative">
                <SearchBox value={q} onValueChange={setQuery} inputClassName="h-10 w-full rounded-full bg-surface pl-10 pr-4 text-sm text-ink ring-1 ring-border placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-brand/40" />
              </div>
            </div>
          </div>
        )}

        {/* Mobile category chips */}
        <div className="lg:hidden border-t border-border bg-surface-elevated px-4 py-3">
          <div className="flex gap-2 overflow-x-auto no-scrollbar">
            {categories.map((category) => (
              <button
                key={category}
                onClick={() => setFilters({ ...filters, category })}
                aria-pressed={filters.category === category}
                className={`min-h-11 whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                  filters.category === category
                    ? "bg-ink text-primary-foreground"
                    : "bg-muted text-muted-foreground hover:bg-ink/10 hover:text-ink"
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>
      </nav>

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden bg-surface-elevated">
          <div className="mx-auto grid max-w-[1600px] grid-cols-1 lg:grid-cols-2 items-center gap-8 px-6 py-12 lg:py-20">
            <div className="order-2 lg:order-1 max-w-2xl fade-up">
              <span className="inline-block rounded-full bg-brand/10 px-3 py-1 text-xs font-semibold tracking-wider text-brand uppercase mb-4">
                New Season
              </span>
              <h1 className="font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl lg:text-6xl text-balance leading-[1.05]">
                GEAR UP FOR WHAT'S NEXT
              </h1>
              <p className="mt-5 max-w-md text-base text-ink-muted text-pretty leading-relaxed">
                A fluid marketplace of premium tech, workspace tools, and everyday essentials engineered for modern life.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <a href="#catalog" className="rounded-full bg-ink px-7 py-3 text-sm font-semibold text-primary-foreground transition-transform hover:scale-[0.98]">
                  Shop Now
                </a>
                <Link to="/category/$slug" params={{ slug: "new-arrivals" }} className="rounded-full border border-border bg-surface-elevated px-7 py-3 text-sm font-semibold text-ink transition-colors hover:bg-muted">
                  Explore Collections
                </Link>
              </div>
            </div>
            <div className="order-1 lg:order-2 fade-up [animation-delay:100ms]">
              <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-muted ring-1 ring-border">
                <img
                  src={heroImg}
                  alt="Futuristic marketplace hero with premium tech products"
                  className="h-full w-full object-cover"
                  width={1200}
                  height={608}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Catalog section */}
        <section id="catalog" className="mx-auto max-w-[1600px] scroll-mt-28 px-4 py-12 sm:px-6 lg:py-16">
          <div className="flex flex-col gap-10 lg:flex-row">
            {/* Desktop sidebar */}
            <FilterSidebar value={filters} onChange={setFilters} />

            {/* Mobile filter toggle */}
            <div className="lg:hidden flex items-center justify-between">
              <div>
                <h2 className="font-display text-2xl font-semibold text-ink">Latest Drops</h2>
                 <p className="text-sm text-muted-foreground">{visibleProducts.length} products</p>
              </div>
              <button
                onClick={() => setMobileFiltersOpen(!mobileFiltersOpen)}
                aria-expanded={mobileFiltersOpen}
                className="flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-semibold text-ink"
              >
                <Filter className="h-4 w-4" />
                Filters
              </button>
            </div>

            {mobileFiltersOpen && (
              <div className="lg:hidden rounded-2xl border border-border bg-surface-elevated p-5">
                <h3 className="mb-4 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                  Price Range
                </h3>
                <PriceChecks value={filters} onChange={setFilters} />
              </div>
            )}

            {/* Product grid */}
            <div className="flex-1">
              <div className="hidden lg:flex items-end justify-between pb-8">
                <div>
                  <h2 className="font-display text-3xl font-semibold tracking-tight text-ink">
                    Latest Drops
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                     {visibleProducts.length} curated products
                     {reorder && filters.sort === "Featured" && !q.trim() && (
                       <> · <span className="text-brand">{personal.topic}s first, from what you looked at</span> · <button type="button" onClick={() => setUseDefaultOrder(true)} className="underline underline-offset-2 hover:text-ink">default order</button></>
                     )}
                  </p>
                </div>
                <SortSelect value={filters} onChange={setFilters} />
              </div>

              <div className="grid grid-cols-2 gap-3 sm:gap-6 xl:grid-cols-3 2xl:grid-cols-4">
                {visibleProducts.map((product, index) => (
                  <ProductCard key={product.id} product={product} index={index} />
                ))}
              </div>

              <div className="mt-12 flex justify-center">
                <Link to="/search" search={{ q: "" }} className="rounded-full border border-border bg-surface-elevated px-8 py-3 text-sm font-semibold text-ink transition-colors hover:bg-muted">
                  Browse All Products
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Trust bar */}
        <section className="border-t border-border bg-surface-elevated">
          <div className="mx-auto grid max-w-[1600px] grid-cols-1 gap-6 px-6 py-12 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Free Shipping", value: "On orders over $75" },
              { label: "Fast Delivery", value: "2-day express available" },
              { label: "Secure Checkout", value: "Encrypted payments" },
              { label: "2-Year Warranty", value: "Hassle-free returns" },
            ].map((item) => (
              <div key={item.label} className="space-y-1">
                <h4 className="text-xs font-semibold uppercase tracking-widest text-ink">
                  {item.label}
                </h4>
                <p className="text-sm text-muted-foreground">{item.value}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-surface-elevated">
        <div className="mx-auto max-w-[1600px] px-6 py-12">
          <div className="grid grid-cols-2 gap-10 md:grid-cols-4 lg:grid-cols-5">
            <div className="col-span-2 md:col-span-4 lg:col-span-1">
              <div className="flex items-center gap-2">
                <div className="grid h-8 w-8 place-items-center rounded-lg bg-ink text-primary-foreground">
                  <span className="font-display text-sm font-bold">N</span>
                </div>
                <span className="font-display text-lg font-bold tracking-tight text-ink">NEXUS</span>
              </div>
              <p className="mt-4 max-w-xs text-sm text-muted-foreground text-pretty">
                A futuristic marketplace for premium tech and lifestyle essentials.
              </p>
            </div>
            <div className="flex flex-col gap-3">
              <h4 className="text-xs font-semibold uppercase tracking-widest text-ink">Shop</h4>
              <Link to="/category/$slug" params={{ slug: "new-arrivals" }} className="text-sm text-muted-foreground hover:text-ink transition-colors">New Arrivals</Link>
              <Link to="/category/$slug" params={{ slug: "audio" }} className="text-sm text-muted-foreground hover:text-ink transition-colors">Audio</Link>
              <Link to="/category/$slug" params={{ slug: "workspace" }} className="text-sm text-muted-foreground hover:text-ink transition-colors">Workspace</Link>
              <Link to="/category/$slug" params={{ slug: "accessories" }} className="text-sm text-muted-foreground hover:text-ink transition-colors">Accessories</Link>
            </div>
            <div className="flex flex-col gap-3">
              <h4 className="text-xs font-semibold uppercase tracking-widest text-ink">Support</h4>
              <Link to="/shipping" className="text-sm text-muted-foreground hover:text-ink transition-colors">Shipping</Link>
              <Link to="/shipping" className="text-sm text-muted-foreground hover:text-ink transition-colors">Returns</Link>
              <Link to="/help" className="text-sm text-muted-foreground hover:text-ink transition-colors">FAQ</Link>
              <Link to="/contact" className="text-sm text-muted-foreground hover:text-ink transition-colors">Contact</Link>
            </div>
            <div className="flex flex-col gap-3">
              <h4 className="text-xs font-semibold uppercase tracking-widest text-ink">Company</h4>
              <Link to="/about" className="text-sm text-muted-foreground hover:text-ink transition-colors">About</Link>
              <Link to="/careers" className="text-sm text-muted-foreground hover:text-ink transition-colors">Careers</Link>
              <Link to="/journal" className="text-sm text-muted-foreground hover:text-ink transition-colors">Journal</Link>
              <Link to="/press" className="text-sm text-muted-foreground hover:text-ink transition-colors">Press</Link>
            </div>
            <div className="flex flex-col gap-3">
              <h4 className="text-xs font-semibold uppercase tracking-widest text-ink">Legal</h4>
              <Link to="/privacy" className="text-sm text-muted-foreground hover:text-ink transition-colors">Privacy</Link>
              <Link to="/terms" className="text-sm text-muted-foreground hover:text-ink transition-colors">Terms</Link>
              <Link to="/cookies" className="text-sm text-muted-foreground hover:text-ink transition-colors">Cookies</Link>
            </div>
          </div>
          <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-border pt-8 sm:flex-row">
            <p className="text-xs text-muted-foreground">
              © 2026 Nexus Market. All rights reserved.
            </p>
            <div className="flex gap-4">
              {[["Twitter", "https://twitter.com"], ["Instagram", "https://instagram.com"], ["YouTube", "https://youtube.com"]].map(([social, href]) => (
                <a
                  key={social}
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-semibold text-muted-foreground hover:text-ink transition-colors"
                >
                  {social}
                </a>
              ))}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
