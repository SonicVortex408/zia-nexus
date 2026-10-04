/** UI helpers over the single catalog source (src/data/catalog.ts). No product data lives here. */
import headphonesImg from "@/assets/product-headphones.jpg";
import watchImg from "@/assets/product-watch.jpg";
import speakerImg from "@/assets/product-speaker.jpg";
import earbudsImg from "@/assets/product-earbuds.jpg";
import laptopStandImg from "@/assets/product-laptopstand.jpg";
import chargerImg from "@/assets/product-charger.jpg";
import pouchImg from "@/assets/product-pouch.jpg";
import keyboardImg from "@/assets/product-keyboard.jpg";
import { catalog, getProduct } from "@/data/catalog";
import type { CategoryId, ImageKey, Product, StockStatus } from "@/data/catalog.types";

export type { Product };
export { catalog, getProduct };

export type BadgeTone = "brand" | "success" | "warning" | "neutral";

const images: Record<ImageKey, string> = {
  headphones: headphonesImg, watch: watchImg, speaker: speakerImg, earbuds: earbudsImg,
  laptopstand: laptopStandImg, charger: chargerImg, pouch: pouchImg, keyboard: keyboardImg,
};
export const productImage = (p: Product) => images[p.imageKey] ?? images.charger;

export const categoryLabels: Record<CategoryId, string> = { audio: "Audio", wearables: "Wearables", workspace: "Workspace", accessories: "Accessories" };
export const categories = ["All Products", "Audio", "Wearables", "Workspace", "Accessories", "New Arrivals"];
export const categoryNav = [
  { slug: "new-arrivals", label: "New Arrivals" },
  { slug: "audio", label: "Audio" },
  { slug: "wearables", label: "Wearables" },
  { slug: "workspace", label: "Workspace" },
  { slug: "accessories", label: "Accessories" },
];
export const priceRanges = ["Under $50", "$50 — $150", "$150 — $300", "$300+"];

const stockLabels: Record<StockStatus, string> = { in_stock: "In stock", low_stock: "Low stock", limited: "Limited", ships_free: "Ships free" };
export const stockLabel = (p: Product) => stockLabels[p.stockStatus];

const toneFor: Record<string, BadgeTone> = { "Top Rated": "brand", "Best Seller": "brand", "Gamer Pick": "brand", Pro: "brand", Premium: "brand", New: "success", Limited: "warning" };
export const primaryBadge = (p: Product) => p.badges[0];
export const badgeTone = (p: Product): BadgeTone => toneFor[p.badges[0] ?? ""] ?? "neutral";

export const badgeClasses: Record<BadgeTone, string> = {
  brand: "bg-brand/10 text-brand",
  success: "bg-success/10 text-success",
  warning: "bg-rating/10 text-rating",
  neutral: "bg-muted text-muted-foreground",
};

export function productsForCategory(slug: string) {
  if (slug === "new-arrivals") return catalog.filter((p) => p.isNewArrival);
  return catalog.filter((p) => p.category === slug);
}
