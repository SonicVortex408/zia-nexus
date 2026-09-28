export type CategoryId = "audio" | "wearables" | "workspace" | "accessories";
export type StockStatus = "in_stock" | "low_stock" | "limited" | "ships_free";
export type ImageKey = "headphones" | "watch" | "speaker" | "earbuds" | "laptopstand" | "charger" | "pouch" | "keyboard";

export interface Product {
  id: string;
  name: string;
  brand: string;
  category: CategoryId;
  subcategory: string;
  price: number;
  currency: "USD";
  colorway: string;
  rating: number;
  reviewCount: number;
  stockStatus: StockStatus;
  badges: string[];
  tags: string[];
  keywords: string[];
  shortDescription: string;
  specs: Record<string, string>;
  imageKey: ImageKey;
  isNewArrival: boolean;
  createdOrder: number;
  isSampleData: true;
}

export interface StudyTaskTarget {
  title: string;
  hint: string;
  /** Product ids that satisfy the task. */
  answers: string[];
}
