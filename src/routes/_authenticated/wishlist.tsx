import { createFileRoute } from "@tanstack/react-router";
import { PageShell } from "@/components/site/PageShell";
import { ProductGrid } from "@/components/site/ProductTile";
import { products } from "@/lib/catalog";
import { simpleMeta } from "@/lib/pages";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/_authenticated/wishlist")({
  head: () => simpleMeta("Wishlist", "Products you saved at NEXUS."),
  component: () => {
    const ids = useStore((s) => s.wishlist);
    return <PageShell eyebrow="Account" title="Wishlist"><ProductGrid items={products.filter((p) => ids.includes(p.id))} empty="Nothing saved yet. Tap “Save to wishlist” on any product." /></PageShell>;
  },
});
