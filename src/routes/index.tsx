import { createFileRoute, Link } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { ArrowDownRight, ArrowRight, Crosshair, Eye, LockKeyhole, Radio } from "lucide-react";
import { Button } from "@/components/ui/button";

const GazeLaptop = lazy(() => import("@/components/landing/GazeLaptop").then((module) => ({ default: module.GazeLaptop })));

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "NEXUS powered by ZIA — Gaze-driven adaptive commerce" },
      { name: "description", content: "A privacy-first research prototype that maps gaze to semantic interface regions and adapts only when intent is clear." },
      { property: "og:title", content: "NEXUS powered by ZIA" },
      { property: "og:description", content: "The interface watches you think — a gaze-driven adaptive commerce research prototype." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const pipeline = [
  { index: "01", title: "Calibration", text: "Nine points establish a personal gaze map without external hardware." },
  { index: "02", title: "Semantic AOI", text: "Coordinates resolve against meaningful product and interface regions." },
  { index: "03", title: "Intent engine", text: "Smoothing, dwell, and search-pattern signals separate focus from noise." },
  { index: "04", title: "Explainable shift", text: "The layout adapts only after a safety check, and every change can be reversed." },
];

function Landing() {
  const root = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  const [webgl, setWebgl] = useState(false);

  useEffect(() => {
    setMounted(true);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let supported = false;
    try { const c = document.createElement("canvas"); supported = Boolean(c.getContext("webgl2") || c.getContext("webgl")); } catch { supported = false; }
    setWebgl(supported && !reduced);
    let cancelled = false;
    let cleanup: () => void = () => {};
    if (!reduced) {
      void Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(([gsapModule, triggerModule]) => {
        if (cancelled) return;
        const gsap = gsapModule.default;
        const ScrollTrigger = triggerModule.ScrollTrigger;
        gsap.registerPlugin(ScrollTrigger);
        const context = gsap.context(() => {
          gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((element) => {
            gsap.fromTo(element, { y: 32, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: element, start: "top 88%", once: true } });
          });
        }, root);
        cleanup = () => { context.revert(); ScrollTrigger.getAll().forEach((trigger) => trigger.kill()); };
      });
    }
    return () => { cancelled = true; cleanup(); };
  }, []);

  return (
    <div ref={root} className="nexus-landing min-h-screen overflow-x-hidden bg-ink text-surface">
      <header className="fixed inset-x-0 top-0 z-50 border-b border-surface/10 bg-ink/75 backdrop-blur-xl">
        <nav className="mx-auto flex h-16 max-w-[1800px] items-center justify-between px-5 sm:px-8">
          <Link to="/" className="flex items-baseline gap-3" aria-label="NEXUS home">
            <span className="liquid-metal font-display text-lg font-bold">NEXUS</span>
            <span className="hidden font-mono text-[9px] uppercase text-surface/40 sm:block">powered by ZIA</span>
          </Link>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <Button asChild variant="ghost" size="sm" className="hidden rounded-full text-surface/70 hover:bg-surface/10 hover:text-surface sm:inline-flex">
              <Link to="/auth">Sign in</Link>
            </Button>
            <Button asChild size="sm" className="rounded-full bg-surface px-4 text-ink hover:bg-surface/85">
              <Link to="/auth">Join</Link>
            </Button>
            <Button asChild variant="outline" size="sm" className="rounded-full border-surface/20 bg-transparent px-3 text-surface hover:bg-surface/10 hover:text-surface">
              <Link to="/calibrate"><Crosshair className="h-4 w-4" /><span className="hidden sm:inline">Calibrate</span></Link>
            </Button>
          </div>
        </nav>
      </header>

      <main>
        <section className="relative min-h-[92svh] border-b border-surface/10 pt-16">
          <div className="absolute inset-0 z-0 opacity-95">
            {mounted && (webgl ? <Suspense fallback={<div className="h-full w-full bg-ink" />}><GazeLaptop /></Suspense> : <StaticSculpture />)}
          </div>
          <div className="landing-grid pointer-events-none absolute inset-0 z-10" />
          <div className="relative z-20 mx-auto flex min-h-[calc(92svh-4rem)] max-w-[1800px] flex-col justify-end px-5 pb-7 sm:px-8 sm:pb-10 lg:justify-center">
            <div className="max-w-3xl" data-reveal>
              <p className="mb-5 flex items-center gap-2 font-mono text-[10px] text-surface/55">
                <span className="font-semibold text-surface">ZIA</span> Zone &amp; Intent Adaptive UI
              </p>
              <h1 className="max-w-3xl font-display text-5xl font-medium leading-[0.93] sm:text-7xl lg:text-[7.4rem]">
                The interface<br />watches you<br />think.
              </h1>
              <p className="mt-6 max-w-lg text-sm leading-6 text-surface/60 sm:text-base">
                A gaze-driven adaptive UI research prototype. Coordinates are filtered, mapped to semantic regions, and classified into intent before a single pixel moves.
              </p>
              <div className="pointer-events-auto mt-7 flex flex-wrap items-center gap-5">
                <Button asChild className="h-11 rounded-full bg-surface px-6 text-ink hover:bg-surface/85">
                  <Link to="/auth">Enter the study <ArrowRight className="h-4 w-4" /></Link>
                </Button>
                <a href="#pipeline" className="font-mono text-[10px] text-surface/50 transition-colors hover:text-surface">See the pipeline ↘</a>
              </div>
            </div>
            <div className="mt-10 flex max-w-xl items-center justify-between border-t border-surface/10 pt-4 font-mono text-[9px] uppercase text-surface/40 sm:mt-12">
              <span className="flex items-center gap-2"><Radio className="h-3 w-3 text-success" /> System online</span>
              <span>November 12 defense</span>
              <span className="hidden sm:inline">Prototype 01 / 04</span>
            </div>
          </div>
          <div className="absolute bottom-8 right-5 z-20 hidden [writing-mode:vertical-rl] gap-6 font-mono text-[9px] text-surface/35 lg:flex">
            <span>Calibration</span><span>Semantic AOI</span><span>Intent Engine</span><span>Explainability</span>
          </div>
        </section>

        <section id="pipeline" className="border-b border-surface/10 px-5 py-24 sm:px-8 lg:py-36">
          <div className="mx-auto max-w-[1600px]">
            <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr]" data-reveal>
              <div>
                <p className="font-mono text-[10px] uppercase text-surface/40">Processing pipeline / 2026</p>
                <h2 className="mt-4 max-w-xl text-4xl font-medium leading-tight sm:text-6xl">Attention becomes action, carefully.</h2>
              </div>
              <p className="max-w-xl self-end text-base leading-7 text-surface/55 lg:justify-self-end">ZIA is not a cursor replacement. It treats gaze as uncertain evidence, combines multiple signals, and keeps every adaptation interruptible.</p>
            </div>
            <div className="mt-16 grid border-l border-t border-surface/15 md:grid-cols-2 xl:grid-cols-4" data-reveal>
              {pipeline.map((step) => (
                <article key={step.index} className="min-h-56 border-b border-r border-surface/15 p-6 transition-colors hover:bg-surface/[0.04]">
                  <span className="font-mono text-[10px] text-surface/35">{step.index}</span>
                  <h3 className="mt-14 text-xl font-medium">{step.title}</h3>
                  <p className="mt-3 text-sm leading-6 text-surface/50">{step.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="border-b border-surface/10 px-5 py-24 sm:px-8 lg:py-32">
          <div className="mx-auto grid max-w-[1600px] gap-14 lg:grid-cols-2" data-reveal>
            <div>
              <p className="font-mono text-[10px] uppercase text-surface/40">Trust architecture</p>
              <h2 className="mt-4 text-4xl font-medium sm:text-6xl">Private by design.<br />Visible by default.</h2>
            </div>
            <div className="grid gap-px bg-surface/10 sm:grid-cols-2">
              {[
                { icon: LockKeyhole, title: "Local processing", text: "Webcam video and raw gaze coordinates stay in your browser." },
                { icon: Eye, title: "Explainable shifts", text: "Every adaptive change can state why it happened and be reversed." },
              ].map(({ icon: Icon, title, text }) => (
                <article key={title} className="bg-ink p-7">
                  <Icon className="h-5 w-5 text-surface/65" />
                  <h3 className="mt-12 text-lg font-medium">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-surface/50">{text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="px-5 py-24 sm:px-8 lg:py-32">
          <div className="mx-auto flex max-w-[1600px] flex-col items-start justify-between gap-10 lg:flex-row lg:items-end" data-reveal>
            <div>
              <p className="font-mono text-[10px] uppercase text-surface/40">Live prototype</p>
              <h2 className="mt-4 max-w-4xl text-5xl font-medium leading-[0.98] sm:text-7xl">Ready to test the interface?</h2>
            </div>
            <Button asChild className="h-14 rounded-full bg-surface px-7 text-base text-ink hover:bg-surface/85">
              <Link to="/auth">Begin calibration <ArrowDownRight className="h-5 w-5" /></Link>
            </Button>
          </div>
        </section>
      </main>

      <footer className="flex flex-col gap-3 border-t border-surface/10 px-5 py-6 font-mono text-[9px] uppercase text-surface/35 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <span>© 2026 NEXUS · ZIA research prototype</span>
        <span>Privacy-first · Human-controlled · WCAG aware</span>
      </footer>
    </div>
  );
}
/** No-WebGL / reduced-motion fallback: a static chrome orb. */
function StaticSculpture() {
  return (
    <div aria-hidden="true" className="grid h-full w-full place-items-center">
      <div className="h-56 w-80 rounded-[50%] bg-[radial-gradient(ellipse_at_35%_30%,var(--surface),var(--muted-foreground)_45%,var(--ink)_80%)] opacity-80 ring-1 ring-surface/20" />
    </div>
  );
}
