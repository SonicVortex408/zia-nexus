import { createFileRoute, Link } from "@tanstack/react-router";
import { Search, ShoppingBag, Star, User, Menu, X, Filter, Crosshair } from "lucide-react";
import { useMemo, useState } from "react";
import { AccountBar } from "@/components/AccountBar";
import { Button } from "@/components/ui/button";

import heroAsset from "@/assets/hero-marketplace.jpg.asset.json";
import headphonesAsset from "@/assets/product-headphones.jpg.asset.json";
import watchAsset from "@/assets/product-watch.jpg.asset.json";
import speakerAsset from "@/assets/product-speaker.jpg.asset.json";
import earbudsAsset from "@/assets/product-earbuds.jpg.asset.json";
import laptopStandAsset from "@/assets/product-laptopstand.jpg.asset.json";
import chargerAsset from "@/assets/product-charger.jpg.asset.json";
import pouchAsset from "@/assets/product-pouch.jpg.asset.json";
import keyboardAsset from "@/assets/product-keyboard.jpg.asset.json";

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

const categories = [
  "All Products",
  "Audio",
  "Wearables",
  "Workspace",
  "Accessories",
  "New Arrivals",
];

const priceRanges = ["Under $50", "$50 — $150", "$150 — $300", "$300+"];

const products = [
  {
    id: 1,
    name: "Aero ANC Headphones",
    variant: "Midnight Black",
    price: 249,
    rating: 4.9,
    reviews: 124,
    badge: "Top Rated",
    badgeTone: "brand" as const,
    category: "Audio",
    stock: "In stock",
    image: headphonesAsset.url,
  },
  {
    id: 2,
    name: "Chrono One Smartwatch",
    variant: "Obsidian Titanium",
    price: 399,
    rating: 4.8,
    reviews: 89,
    badge: "New",
    badgeTone: "success" as const,
    category: "Wearables",
    stock: "Low stock",
    image: watchAsset.url,
  },
  {
    id: 3,
    name: "Pulse Portable Speaker",
    variant: "Graphite",
    price: 129,
    rating: 4.7,
    reviews: 215,
    badge: "Best Seller",
    badgeTone: "brand" as const,
    category: "Audio",
    stock: "In stock",
    image: speakerAsset.url,
  },
  {
    id: 4,
    name: "Nova True Wireless Earbuds",
    variant: "Stealth Black",
    price: 179,
    rating: 4.6,
    reviews: 156,
    badge: "Limited",
    badgeTone: "warning" as const,
    category: "Audio",
    stock: "12 left",
    image: earbudsAsset.url,
  },
  {
    id: 5,
    name: "Elevate Laptop Stand",
    variant: "Matte Aluminum",
    price: 89,
    rating: 4.8,
    reviews: 342,
    badge: "Ergonomic",
    badgeTone: "neutral" as const,
    category: "Workspace",
    stock: "In stock",
    image: laptopStandAsset.url,
  },
  {
    id: 6,
    name: "Orbit Wireless Charger",
    variant: "LED Ring",
    price: 49,
    rating: 4.5,
    reviews: 98,
    badge: "Under $50",
    badgeTone: "neutral" as const,
    category: "Accessories",
    stock: "In stock",
    image: chargerAsset.url,
  },
  {
    id: 7,
    name: "Transit Tech Pouch",
    variant: "Geometric Leather",
    price: 65,
    rating: 4.7,
    reviews: 76,
    badge: "Essentials",
    badgeTone: "neutral" as const,
    category: "Accessories",
    stock: "Ships free",
    image: pouchAsset.url,
  },
  {
    id: 8,
    name: "Flux Mechanical Keyboard",
    variant: "Compact 75%",
    price: 199,
    rating: 4.9,
    reviews: 201,
    badge: "Gamer Pick",
    badgeTone: "brand" as const,
    category: "Workspace",
    stock: "In stock",
    image: keyboardAsset.url,
  },
];

const badgeClasses = {
  brand: "bg-brand/10 text-brand",
  success: "bg-success/10 text-success",
  warning: "bg-rating/10 text-rating",
  neutral: "bg-muted text-muted-foreground",
};

function MarketplaceHome() {
  const [activeCategory, setActiveCategory] = useState("All Products");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [priceFilters, setPriceFilters] = useState<string[]>([]);
  const [ratingFilter, setRatingFilter] = useState(0);
  const [sort, setSort] = useState("Featured");
  const [cartCount, setCartCount] = useState(0);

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
            <span className="hover:text-foreground cursor-pointer transition-colors">Store locator</span>
            <span className="hover:text-foreground cursor-pointer transition-colors">Help</span>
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
          <div className="flex items-center gap-2 flex-none">
            <div className="grid h-8 w-8 place-items-center rounded-lg bg-ink text-primary-foreground">
              <span className="font-display text-sm font-bold">N</span>
            </div>
            <span className="font-display text-xl font-bold tracking-tight text-ink">NEXUS</span>
          </div>

          <div className="hidden lg:flex items-center gap-8 text-sm font-medium text-ink-muted">
            <a href="#" className="hover:text-ink transition-colors">New Arrivals</a>
            <a href="#" className="hover:text-ink transition-colors">Audio</a>
            <a href="#" className="hover:text-ink transition-colors">Wearables</a>
            <a href="#" className="hover:text-ink transition-colors">Workspace</a>
            <a href="#" className="hover:text-ink transition-colors">Accessories</a>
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
            <Button variant="ghost" size="sm" className="hidden rounded-full text-ink-muted shadow-none hover:text-ink sm:flex">
              <User className="h-5 w-5" />
              <span className="hidden xl:inline">Account</span>
            </Button>
            <Button className="relative flex rounded-full bg-ink px-4 text-primary-foreground hover:bg-ink/85" aria-label={`Cart with ${cartCount} items`}>
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">Cart</span>
              <span className="absolute -top-1.5 -right-1.5 grid h-5 w-5 place-items-center rounded-full bg-brand text-[10px] font-bold text-white ring-2 ring-surface-elevated">
                {cartCount}
              </span>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="text-ink-muted hover:text-ink lg:hidden"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </Button>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-border bg-surface-elevated px-4 py-4">
            <div className="flex flex-col gap-2 text-sm font-medium text-ink-muted">
              <a href="#" className="rounded-lg px-3 py-2 hover:bg-muted hover:text-ink">New Arrivals</a>
              <a href="#" className="rounded-lg px-3 py-2 hover:bg-muted hover:text-ink">Audio</a>
              <a href="#" className="rounded-lg px-3 py-2 hover:bg-muted hover:text-ink">Wearables</a>
              <a href="#" className="rounded-lg px-3 py-2 hover:bg-muted hover:text-ink">Workspace</a>
              <a href="#" className="rounded-lg px-3 py-2 hover:bg-muted hover:text-ink">Accessories</a>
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
                <button className="rounded-full bg-ink px-7 py-3 text-sm font-semibold text-primary-foreground transition-transform hover:scale-[0.98]">
                  Shop Now
                </button>
                <button className="rounded-full border border-border bg-surface-elevated px-7 py-3 text-sm font-semibold text-ink transition-colors hover:bg-muted">
                  Explore Collections
                </button>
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
        <section className="mx-auto max-w-[1600px] px-4 py-12 sm:px-6 lg:py-16">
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
                  <article
                    key={product.id}
                    data-aoi-type="product-card"
                    data-aoi-id={product.id}
                    className="group relative flex flex-col rounded-2xl bg-surface-elevated p-3 ring-1 ring-border card-lift fade-up focus-within:ring-2 focus-within:ring-brand"
                    style={{ animationDelay: `${index * 60}ms` }}
                  >
                    <div className="relative mb-4 aspect-square overflow-hidden rounded-xl bg-muted">
                      <img
                        src={product.image}
                        alt={product.name}
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                        loading="lazy"
                        width={600}
                        height={600}
                      />
                      <span
                        className={`absolute left-3 top-3 rounded-md px-2 py-1 text-[10px] font-bold uppercase tracking-wider ${
                          badgeClasses[product.badgeTone]
                        }`}
                      >
                        {product.badge}
                      </span>
                      <Button onClick={() => setCartCount((count) => count + 1)} className="absolute bottom-3 left-3 right-3 h-10 translate-y-3 rounded-full bg-ink text-xs text-primary-foreground opacity-0 transition-all duration-300 focus:translate-y-0 focus:opacity-100 group-hover:translate-y-0 group-hover:opacity-100">
                        Quick Add
                      </Button>
                    </div>

                    <div className="flex flex-1 flex-col justify-between px-1">
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <h3 className="font-display text-[15px] font-semibold leading-snug text-ink">
                            {product.name}
                          </h3>
                          <span className="shrink-0 text-sm font-semibold text-ink">
                            ${product.price}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">{product.variant}</p>
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                        <div className="flex items-center gap-1">
                          <Star className="h-3.5 w-3.5 fill-rating text-rating" />
                          <span className="text-xs font-semibold text-ink">{product.rating}</span>
                          <span className="text-xs text-muted-foreground">({product.reviews})</span>
                        </div>
                        <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                          {product.stock}
                        </span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              <div className="mt-12 flex justify-center">
                <button className="rounded-full border border-border bg-surface-elevated px-8 py-3 text-sm font-semibold text-ink transition-colors hover:bg-muted">
                  Load More Products
                </button>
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
              <a href="#" className="text-sm text-muted-foreground hover:text-ink transition-colors">New Arrivals</a>
              <a href="#" className="text-sm text-muted-foreground hover:text-ink transition-colors">Audio</a>
              <a href="#" className="text-sm text-muted-foreground hover:text-ink transition-colors">Workspace</a>
              <a href="#" className="text-sm text-muted-foreground hover:text-ink transition-colors">Accessories</a>
            </div>
            <div className="flex flex-col gap-3">
              <h4 className="text-xs font-semibold uppercase tracking-widest text-ink">Support</h4>
              <a href="#" className="text-sm text-muted-foreground hover:text-ink transition-colors">Shipping</a>
              <a href="#" className="text-sm text-muted-foreground hover:text-ink transition-colors">Returns</a>
              <a href="#" className="text-sm text-muted-foreground hover:text-ink transition-colors">FAQ</a>
              <a href="#" className="text-sm text-muted-foreground hover:text-ink transition-colors">Contact</a>
            </div>
            <div className="flex flex-col gap-3">
              <h4 className="text-xs font-semibold uppercase tracking-widest text-ink">Company</h4>
              <a href="#" className="text-sm text-muted-foreground hover:text-ink transition-colors">About</a>
              <a href="#" className="text-sm text-muted-foreground hover:text-ink transition-colors">Careers</a>
              <a href="#" className="text-sm text-muted-foreground hover:text-ink transition-colors">Journal</a>
              <a href="#" className="text-sm text-muted-foreground hover:text-ink transition-colors">Press</a>
            </div>
            <div className="flex flex-col gap-3">
              <h4 className="text-xs font-semibold uppercase tracking-widest text-ink">Legal</h4>
              <a href="#" className="text-sm text-muted-foreground hover:text-ink transition-colors">Privacy</a>
              <a href="#" className="text-sm text-muted-foreground hover:text-ink transition-colors">Terms</a>
              <a href="#" className="text-sm text-muted-foreground hover:text-ink transition-colors">Cookies</a>
            </div>
          </div>
          <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-border pt-8 sm:flex-row">
            <p className="text-xs text-muted-foreground">
              © 2026 Nexus Market. All rights reserved.
            </p>
            <div className="flex gap-4">
              {["Twitter", "Instagram", "YouTube"].map((social) => (
                <a
                  key={social}
                  href="#"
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
