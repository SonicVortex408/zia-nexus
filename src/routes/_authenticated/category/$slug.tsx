import { createFileRoute, notFound } from "@tanstack/react-router";
import { a11yPrefs } from "@/lib/a11yPrefs";
import { PageShell } from "@/components/site/PageShell";
import { ProductGrid } from "@/components/site/ProductTile";
import { categoryNav, productsForCategory } from "@/lib/catalog";
import { simpleMeta } from "@/lib/pages";
import { useEffect, useState } from "react";
import { orderByInterest, startInterestTracking } from "@/lib/interest";
import { readStoredStudyMode } from "@/components/seams/StudyMode";
import { track } from "@/zia/lib/telemetry.js";

export const Route = createFileRoute("/_authenticated/category/$slug")({
  loader: ({ params }) => {
    const cat = categoryNav.find((c) => c.slug === params.slug);
    if (!cat) throw notFound();
    return { label: cat.label };
  },
  head: ({ loaderData }) => simpleMeta(loaderData?.label ?? "Category", `Shop ${loaderData?.label ?? "products"} at NEXUS.`),
  component: CategoryPage,
});

function CategoryPage() {
  const { slug } = Route.useParams();
  const { label } = Route.useLoaderData();
  const base = productsForCategory(slug);
  // Between-page personalisation, decided once on entering the page (adaptive arm only)
  const [personal] = useState(() => { startInterestTracking(); return orderByInterest(base); });
  const adaptive = readStoredStudyMode() !== "static" && !a11yPrefs.get().adaptiveOff;
  const reorder = personal.personalised && adaptive;
  useEffect(() => {
    if (personal.personalised) track("assist", { kind: "reorder", reason: "page_entry", applied: adaptive, scope: `category:${slug}`, detail: `Products like the ${personal.topic}s you looked at come first.` });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const items = reorder ? personal.items : base;
  return (
    <PageShell eyebrow="Category" title={label} intro={`${items.length} products${reorder ? ` · ${personal.topic}s first, from what you looked at` : ""}`}>
      <ProductGrid items={items} />
    </PageShell>
  );
}
