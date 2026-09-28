import headphonesAsset from "@/assets/product-headphones.jpg.asset.json";
import watchAsset from "@/assets/product-watch.jpg.asset.json";
import speakerAsset from "@/assets/product-speaker.jpg.asset.json";
import earbudsAsset from "@/assets/product-earbuds.jpg.asset.json";
import laptopStandAsset from "@/assets/product-laptopstand.jpg.asset.json";
import chargerAsset from "@/assets/product-charger.jpg.asset.json";
import pouchAsset from "@/assets/product-pouch.jpg.asset.json";
import keyboardAsset from "@/assets/product-keyboard.jpg.asset.json";

export type BadgeTone = "brand" | "success" | "warning" | "neutral";

export interface Product {
  id: number;
  name: string;
  variant: string;
  price: number;
  rating: number;
  reviews: number;
  badge: string;
  badgeTone: BadgeTone;
  category: string;
  stock: string;
  image: string;
  isNew?: boolean;
  description: string;
  specs: [string, string][];
}

export const categories = ["All Products", "Audio", "Wearables", "Workspace", "Accessories", "New Arrivals"];

export const categoryNav = [
  { slug: "new-arrivals", label: "New Arrivals" },
  { slug: "audio", label: "Audio" },
  { slug: "wearables", label: "Wearables" },
  { slug: "workspace", label: "Workspace" },
  { slug: "accessories", label: "Accessories" },
];

export const priceRanges = ["Under $50", "$50 — $150", "$150 — $300", "$300+"];

export const products: Product[] = [
  { id: 1, name: "Aero ANC Headphones", variant: "Midnight Black", price: 249, rating: 4.9, reviews: 124, badge: "Top Rated", badgeTone: "brand", category: "Audio", stock: "In stock", image: headphonesAsset.url, description: "Adaptive noise cancelling over-ears with 40-hour battery and spatial audio.", specs: [["Battery", "40 h"], ["Driver", "40 mm"], ["Weight", "254 g"], ["Connectivity", "Bluetooth 5.3"]] },
  { id: 2, name: "Chrono One Smartwatch", variant: "Obsidian Titanium", price: 399, rating: 4.8, reviews: 89, badge: "New", badgeTone: "success", category: "Wearables", stock: "Low stock", image: watchAsset.url, isNew: true, description: "Titanium smartwatch with always-on display, ECG, and seven-day battery.", specs: [["Case", "44 mm titanium"], ["Battery", "7 days"], ["Water", "10 ATM"], ["Sensors", "ECG, SpO2"]] },
  { id: 3, name: "Pulse Portable Speaker", variant: "Graphite", price: 129, rating: 4.7, reviews: 215, badge: "Best Seller", badgeTone: "brand", category: "Audio", stock: "In stock", image: speakerAsset.url, description: "360° sound in a rugged, waterproof body built for anywhere.", specs: [["Battery", "18 h"], ["Rating", "IP67"], ["Output", "20 W"], ["Weight", "540 g"]] },
  { id: 4, name: "Nova True Wireless Earbuds", variant: "Stealth Black", price: 179, rating: 4.6, reviews: 156, badge: "Limited", badgeTone: "warning", category: "Audio", stock: "12 left", image: earbudsAsset.url, isNew: true, description: "Compact earbuds with hybrid ANC and a wireless charging case.", specs: [["Battery", "8 h + 24 h case"], ["ANC", "Hybrid"], ["Rating", "IPX4"], ["Codec", "AAC, LDAC"]] },
  { id: 5, name: "Elevate Laptop Stand", variant: "Matte Aluminum", price: 89, rating: 4.8, reviews: 342, badge: "Ergonomic", badgeTone: "neutral", category: "Workspace", stock: "In stock", image: laptopStandAsset.url, description: "Height-adjustable aluminium stand that lifts your screen to eye level.", specs: [["Material", "Aluminium"], ["Fits", "11–17 in"], ["Heights", "6 levels"], ["Weight", "1.1 kg"]] },
  { id: 6, name: "Orbit Wireless Charger", variant: "LED Ring", price: 49, rating: 4.5, reviews: 98, badge: "Under $50", badgeTone: "neutral", category: "Accessories", stock: "In stock", image: chargerAsset.url, description: "15 W fast wireless pad with a soft ambient LED ring.", specs: [["Output", "15 W"], ["Input", "USB-C"], ["Diameter", "95 mm"], ["Standard", "Qi2"]] },
  { id: 7, name: "Transit Tech Pouch", variant: "Geometric Leather", price: 65, rating: 4.7, reviews: 76, badge: "Essentials", badgeTone: "neutral", category: "Accessories", stock: "Ships free", image: pouchAsset.url, description: "Structured leather organiser for cables, chargers, and small gear.", specs: [["Material", "Full-grain leather"], ["Pockets", "8"], ["Size", "24 × 16 cm"], ["Closure", "YKK zip"]] },
  { id: 8, name: "Flux Mechanical Keyboard", variant: "Compact 75%", price: 199, rating: 4.9, reviews: 201, badge: "Gamer Pick", badgeTone: "brand", category: "Workspace", stock: "In stock", image: keyboardAsset.url, isNew: true, description: "Hot-swappable 75% keyboard with gasket mount and tri-mode wireless.", specs: [["Layout", "75%"], ["Switches", "Hot-swap linear"], ["Battery", "4000 mAh"], ["Modes", "USB-C, 2.4G, BT"]] },
];

export const badgeClasses: Record<BadgeTone, string> = {
  brand: "bg-brand/10 text-brand",
  success: "bg-success/10 text-success",
  warning: "bg-rating/10 text-rating",
  neutral: "bg-muted text-muted-foreground",
};

export function getProduct(id: string | number) {
  return products.find((p) => p.id === Number(id));
}

export function productsForCategory(slug: string) {
  if (slug === "new-arrivals") return products.filter((p) => p.isNew);
  const label = categoryNav.find((c) => c.slug === slug)?.label;
  return products.filter((p) => p.category === label);
}

export function searchProducts(q: string) {
  const n = q.trim().toLowerCase();
  if (!n) return products;
  return products.filter((p) => `${p.name} ${p.variant} ${p.category}`.toLowerCase().includes(n));
}
