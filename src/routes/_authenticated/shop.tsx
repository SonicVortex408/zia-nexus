import { createFileRoute, Link } from "@tanstack/react-router";
import { Search, ShoppingBag, Star, User, Menu, X, Filter, Crosshair } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import heroAsset from "@/assets/hero-marketplace.jpg.asset.json";
import { badgeClasses, categories, categoryNav, priceRanges, products } from "@/lib/catalog";
import { cartCount as selectCartCount, store, useStore } from "@/lib/store";
import { useAdaptiveState } from "@/hooks/useAdaptiveState";
import { AccountBar } from "@/components/AccountBar";
import { Button } from "@/components/ui/button";


export const Route = createFileRoute("/_authenticated/shop")({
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
  const [activeCategory, setActiveCategory] = useState("All Products");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [priceFilters, setPriceFilters] = useState<string[]>([]);
  const [ratingFilter, setRatingFilter] = useState(0);
  const [sort, setSort] = useState("Featured");
  const cartCount = useStore(selectCartCount);

  const visibleProducts = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    const matchesPrice = (price: number) =>
      priceFilters.length === 0 || priceFilters.some((range) => {
        if (range === "Under $50") return price < 50;
        if (range === "$50 — $150") return price >= 50 && price <= 150;
        if (range === "$150 — $300") return price > 150 && price <= 300;
        return price > 300;
      });
    const filtered = products.filter((product) =>
      (activeCategory === "All Products" || activeCategory === "New Arrivals" || product.category === activeCategory) &&
      (!normalized || `${product.name} ${product.variant} ${product.category}`.toLowerCase().includes(normalized)) &&
      matchesPrice(product.price) && product.rating >= ratingFilter,
    );
    return [...filtered].sort((a, b) => {
      if (sort === "Price: Low to High") return a.price - b.price;
      if (sort === "Price: High to Low") return b.price - a.price;
      if (sort === "Top Rated") return b.rating - a.rating;
      if (sort === "Newest") return b.id - a.id;
      return a.id - b.id;
    });
  }, [activeCategory, priceFilters, query, ratingFilter, sort]);

  const togglePrice = (range: string) => {
    setPriceFilters((current) => current.includes(range) ? current.filter((item) => item !== range) : [...current, range]);
  };

  return (
    <div className="min-h-screen bg-surface text-foreground">
      {/* Utility bar */}
      <div className="hidden sm:block border-b border-border bg-surface-elevated">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between px-6 py-2 text-[11px] font-medium tracking-wide text-muted-foreground">
          <div className="flex items-center gap-6">
            <Link to="/stores" className="hover:text-foreground transition-colors">Store locator</Link>
            <Link to="/help" className="hover:text-foreground transition-colors">Help</Link>
            <Link to="/track-order" className="hover:text-foreground transition-colors">Track order</Link>
            <Link to="/consent" className="hover:text-foreground transition-colors">Join the study</Link>
          </div>
          <div className="flex items-center gap-2">
            <AccountBar />
            <Button asChild variant="outline" size="sm" className="h-7 rounded-full px-3 text-[11px] shadow-none">
              <Link to="/auth">Join</Link>
            </Button>
            <Button asChild size="sm" className="h-7 rounded-full px-3 text-[11px] shadow-none">
              <Link to="/calibrate"><Crosshair className="h-3.5 w-3.5" />Calibrate</Link>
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
              <div className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-ink-muted">
                <Search className="h-4 w-4" />
              </div>
              <input
                type="text"
                placeholder="Search products..."
                aria-label="Search products"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="h-10 w-full rounded-full bg-surface pl-10 pr-4 text-sm text-ink ring-1 ring-border placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-brand/40 transition-all"
              />
            </div>
            <Button asChild variant="ghost" size="sm" className="hidden rounded-full text-ink-muted shadow-none hover:text-ink sm:flex">
              <Link to="/account" aria-label="Account"><User className="h-5 w-5" />
              <span className="hidden xl:inline">Account</span></Link>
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
            <div className="mt-4 sm:hidden">
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-ink-muted">
                  <Search className="h-4 w-4" />
                </div>
                <input
                  type="text"
                  placeholder="Search products..."
                  aria-label="Search products"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  className="h-10 w-full rounded-full bg-surface pl-10 pr-4 text-sm text-ink ring-1 ring-border placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-brand/40"
                />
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
                onClick={() => setActiveCategory(category)}
                aria-pressed={activeCategory === category}
                className={`min-h-11 whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                  activeCategory === category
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
                  src={heroAsset.url}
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
            <aside className="hidden lg:block w-60 shrink-0">
              <div className="sticky top-28 space-y-8">
                <div>
                  <h3 className="mb-4 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                    Categories
                  </h3>
                  <nav className="flex flex-col gap-1">
                    {categories.map((category) => (
                      <button
                        key={category}
                        onClick={() => setActiveCategory(category)}
                        aria-pressed={activeCategory === category}
                        className={`rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors ${
                          activeCategory === category
                            ? "bg-ink text-primary-foreground"
                            : "text-ink-muted hover:bg-muted hover:text-ink"
                        }`}
                      >
                        {category}
                      </button>
                    ))}
                  </nav>
                </div>

                <div>
                  <h3 className="mb-4 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                    Price Range
                  </h3>
                  <div className="flex flex-col gap-3">
                    {priceRanges.map((range) => (
                      <label
                        key={range}
                        className="flex cursor-pointer items-center gap-3 text-sm text-ink-muted hover:text-ink"
                      >
                        <input
                          type="checkbox"
                          checked={priceFilters.includes(range)}
                          onChange={() => togglePrice(range)}
                          className="h-4 w-4 rounded border-border text-brand focus:ring-brand/40"
                        />
                        {range}
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="mb-4 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                    Rating
                  </h3>
                  <div className="flex flex-col gap-3">
                    {[4, 3, 2].map((rating) => (
                      <label
                        key={rating}
                        className="flex cursor-pointer items-center gap-2 text-sm text-ink-muted hover:text-ink"
                      >
                        <input
                          type="radio"
                          name="rating"
                          checked={ratingFilter === rating}
                          onChange={() => setRatingFilter(rating)}
                          className="h-4 w-4 border-border text-brand focus:ring-brand/40"
                        />
                        <span className="flex items-center gap-1">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              className={`h-3.5 w-3.5 ${
                                i < rating ? "fill-rating text-rating" : "text-border"
                              }`}
                            />
                          ))}
                          <span className="ml-1">& Up</span>
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </aside>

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
                <div className="flex flex-col gap-3">
                  {priceRanges.map((range) => (
                    <label
                      key={range}
                      className="flex cursor-pointer items-center gap-3 text-sm text-ink-muted"
                    >
                      <input
                        type="checkbox"
                        checked={priceFilters.includes(range)}
                        onChange={() => togglePrice(range)}
                        className="h-4 w-4 rounded border-border text-brand focus:ring-brand/40"
                      />
                      {range}
                    </label>
                  ))}
                </div>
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
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">Sort by:</span>
                  <select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort products" className="rounded-lg border border-border bg-surface-elevated px-3 py-2 text-sm font-medium text-ink focus:outline-none focus:ring-2 focus:ring-brand/40">
                    <option>Featured</option>
                    <option>Newest</option>
                    <option>Price: Low to High</option>
                    <option>Price: High to Low</option>
                    <option>Top Rated</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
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

function ProductCard({ product, index }: { product: (typeof products)[number]; index: number }) {
  const adaptive = useAdaptiveState(product.id);
  const expanded = adaptive === "expanded";
  const detailsId = `product-details-${product.id}`;
  return (
    <article
      data-aoi-type="product-card"
      data-aoi-id={product.id}
      data-adaptive-state={adaptive}
      className="group relative flex flex-col rounded-2xl bg-surface-elevated p-3 ring-1 ring-border card-lift fade-up focus-within:ring-2 focus-within:ring-brand"
      style={{ animationDelay: `${index * 60}ms` }}
    >
      <div className="relative mb-4 aspect-square overflow-hidden rounded-xl bg-muted">
        <img src={product.image} alt={product.name} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" loading="lazy" width={600} height={600} />
        <span className={`absolute left-3 top-3 rounded-md px-2 py-1 text-[10px] font-bold uppercase tracking-wider ${badgeClasses[product.badgeTone]}`}>{product.badge}</span>
        {/* Adaptive details: overlaid inside the fixed image box so expanding never shifts layout. */}
        <div
          id={detailsId}
          role="region"
          aria-label={`${product.name} details`}
          aria-hidden={!expanded}
          data-state={expanded ? "open" : "closed"}
          className={`absolute inset-x-3 top-12 rounded-xl bg-surface-elevated/95 p-3 text-xs text-ink-muted ring-1 ring-border backdrop-blur transition-opacity duration-300 ${expanded ? "opacity-100" : "pointer-events-none opacity-0"}`}
        >
          <p>{product.description}</p>
          <dl className="mt-2 grid grid-cols-2 gap-1">{product.specs.slice(0, 2).map(([k, v]) => <div key={k}><dt className="font-semibold text-ink">{k}</dt><dd>{v}</dd></div>)}</dl>
        </div>
        <Button
          onClick={() => { store.add(product.id); toast.success(`${product.name} added to cart`); }}
          aria-label={`Quick add ${product.name} to cart`}
          className="absolute bottom-3 left-3 right-3 h-10 translate-y-3 rounded-full bg-ink text-xs text-primary-foreground opacity-0 transition-all duration-300 focus:translate-y-0 focus:opacity-100 group-hover:translate-y-0 group-hover:opacity-100"
        >
          Quick Add
        </Button>
      </div>

      <div className="flex flex-1 flex-col justify-between px-1">
        <div>
          <div className="flex items-start justify-between gap-3">
            <h3 className="font-display text-[15px] font-semibold leading-snug text-ink">
              <Link to="/product/$id" params={{ id: String(product.id) }} className="hover:underline focus:outline-none" aria-describedby={expanded ? detailsId : undefined}>{product.name}</Link>
            </h3>
            <span className="shrink-0 text-sm font-semibold text-ink">${product.price}</span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">{product.variant}</p>
        </div>
        <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
          <div className="flex items-center gap-1">
            <Star className="h-3.5 w-3.5 fill-rating text-rating" />
            <span className="text-xs font-semibold text-ink">{product.rating}</span>
            <span className="text-xs text-muted-foreground">({product.reviews})</span>
          </div>
          <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">{product.stock}</span>
        </div>
      </div>
    </article>
  );
}
