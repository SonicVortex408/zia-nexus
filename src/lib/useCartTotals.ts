import { getProduct } from "@/lib/catalog";
import { useStore } from "@/lib/store";

export function useCartTotals() {
  const cart = useStore((s) => s.cart);
  const lines = cart.map((l) => ({ ...l, product: getProduct(l.id)! })).filter((l) => l.product);
  const subtotal = lines.reduce((n, l) => n + l.product.price * l.qty, 0);
  const shipping = subtotal === 0 || subtotal >= 75 ? 0 : 6;
  return { lines, subtotal, shipping, total: subtotal + shipping };
}

