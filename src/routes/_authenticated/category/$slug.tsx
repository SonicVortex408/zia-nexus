import { createFileRoute, notFound } from "@tanstack/react-router";
import { PageShell } from "@/components/site/PageShell";
import { ProductGrid } from "@/components/site/ProductTile";
import { categoryNav, productsForCategory } from "@/lib/catalog";
import { simpleMeta } from "@/lib/pages";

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
  const items = productsForCategory(slug);
  return (
    <PageShell eyebrow="Category" title={label} intro={`${items.length} products`}>
      <ProductGrid items={items} />
    </PageShell>
  );
}
