import { createFileRoute, Link } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useState } from "react";
import { ArrowRight, Eye, Brain, Sparkles, ShieldCheck, Activity, Layers, Crosshair } from "lucide-react";
import { Button } from "@/components/ui/button";

const GazeLaptop = lazy(() => import("@/components/landing/GazeLaptop").then((m) => ({ default: m.GazeLaptop })));

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Nexus — The marketplace that adapts to your gaze" },
      { name: "description", content: "Nexus reads where you look and gently adapts product cards in real time. Calibrate, browse, and shop with zero-interaction assistance." },
      { property: "og:title", content: "Nexus — The marketplace that adapts to your gaze" },
      { property: "og:description", content: "A gaze-aware storefront with transparent, interruptible adaptive UI." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const features = [
  { icon: Eye, title: "Webcam gaze tracking", body: "Calibrate once with a 9‑point field. No extra hardware." },
  { icon: Activity, title: "Smoothed in real time", body: "Jitter is filtered so the interface only reacts to real attention." },
  { icon: Brain, title: "Understands intent", body: "Tells focus from struggle and knows when you've moved on." },
  { icon: Layers, title: "Cards that morph", body: "Details expand where you look — and politely reverse when you glance away." },
  { icon: ShieldCheck, title: "Private by default", body: "Your gaze data stays in your browser. You see why anything changed." },
  { icon: Sparkles, title: "Accessible first", body: "Wider hit targets and text scaling, built to WCAG." },
];

function Landing() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <div className="min-h-screen bg-ink text-surface">
      <header className="fixed inset-x-0 top-0 z-50 border-b border-surface/10 bg-ink/80 backdrop-blur-xl">
        <nav className="mx-auto flex h-[72px] max-w-[1600px] items-center justify-between px-5 sm:px-8">
          <div className="flex min-w-0 items-center gap-4">
            <Link to="/" className="liquid-metal shrink-0 font-display text-xl font-bold tracking-[0.2em]">NEXUS</Link>
            <span className="hidden border-l border-surface/15 pl-4 font-mono text-[9px] uppercase tracking-[0.24em] text-surface/40 lg:block">
              Zero-Input AI · Ed. 2026
            </span>
          </div>
          <div className="hidden gap-7 text-xs font-mono uppercase tracking-[0.12em] text-surface/60 xl:flex">
            <a href="#how" className="hover:text-surface">How it works</a>
            <a href="#features" className="hover:text-surface">Features</a>
            <a href="#trust" className="hover:text-surface">Privacy</a>
          </div>
          <div className="flex items-center gap-1 sm:gap-2">
            <Button asChild variant="ghost" size="sm" className="hidden rounded-full text-surface/70 hover:bg-surface/10 hover:text-surface sm:inline-flex">
              <Link to="/auth">Sign in</Link>
            </Button>
            <Button asChild size="sm" className="rounded-full bg-surface px-4 text-ink shadow-none hover:bg-surface/85">
              <Link to="/auth">Join</Link>
            </Button>
            <Button asChild variant="outline" size="sm" className="rounded-full border-surface/20 bg-transparent px-3 text-surface shadow-none hover:bg-surface/10 hover:text-surface sm:px-4">
              <Link to="/calibrate"><Crosshair className="h-4 w-4" /><span className="hidden sm:inline">Calibrate</span></Link>
            </Button>
          </div>
        </nav>
      </header>

      <section className="relative overflow-hidden pt-28">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_60%_at_75%_30%,var(--amber-glow),transparent),radial-gradient(40%_40%_at_10%_80%,var(--obsidian-glow),transparent)]" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-6 pb-20 lg:grid-cols-2">
          <div className="fade-up">
            <span className="glass-dark pill inline-flex items-center gap-2 px-3 py-1 text-xs text-surface/80">
              <span className="liquid-metal font-semibold">ZIA</span> Zero‑Interaction Assistance
            </span>
            <h1 className="mt-6 text-5xl font-semibold leading-[0.95] tracking-tight sm:text-7xl">
              Shop with<br />a glance.
            </h1>
            <p className="mt-6 max-w-md text-lg text-surface/60">
              Nexus follows where you look and quietly reshapes the store around your intent — then tells you exactly why.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/auth" className="pill inline-flex items-center gap-2 bg-surface px-6 py-3 font-semibold text-ink hover:opacity-90">
                Get started <ArrowRight className="h-4 w-4" />
              </Link>
              <a href="#how" className="pill glass-dark px-6 py-3 font-semibold">See how it works</a>
            </div>
          </div>
          <div className="aspect-square w-full lg:aspect-[4/3.4]">
            {mounted && (
              <Suspense fallback={null}>
                <GazeLaptop />
              </Suspense>
            )}
          </div>
        </div>
      </section>

      <section id="how" className="mx-auto max-w-6xl px-6 py-20">
        <h2 className="text-3xl font-semibold tracking-tight sm:text-5xl">Three steps. No clicks required.</h2>
        <ol className="mt-10 grid gap-4 md:grid-cols-3">
          {["Allow your webcam", "Calibrate with 9 dots", "Browse — the store adapts"].map((s, i) => (
            <li key={s} className="glass-dark rounded-3xl p-6">
              <span className="font-mono text-sm text-surface/40">0{i + 1}</span>
              <p className="mt-3 text-xl font-semibold">{s}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="features" className="mx-auto max-w-6xl px-6 py-20">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, body }) => (
            <div key={title} className="glass-dark card-lift rounded-3xl p-6">
              <Icon className="h-6 w-6 text-surface/80" />
              <h3 className="mt-4 text-lg font-semibold">{title}</h3>
              <p className="mt-2 text-sm text-surface/60">{body}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="trust" className="mx-auto max-w-6xl px-6 pb-24">
        <div className="glass-dark flex flex-col items-start justify-between gap-6 rounded-3xl p-10 md:flex-row md:items-center">
          <div>
            <h2 className="text-3xl font-semibold tracking-tight">Ready to try it?</h2>
            <p className="mt-2 text-surface/60">Sign in with Google and start calibrating in under a minute.</p>
          </div>
          <Link to="/auth" className="pill bg-surface px-6 py-3 font-semibold text-ink hover:opacity-90">Create account</Link>
        </div>
      </section>

      <footer className="border-t border-surface/10 py-8 text-center text-xs text-surface/40">© 2026 Nexus · Adaptive commerce research prototype</footer>
    </div>
  );
}
