export type CartProduct = {
  id: string;
  slug: string;
  name: string;
  price: number;
  currency: string;
  image: string;
  stock?: number;
};

export type CartItem = CartProduct & {
  quantity: number;
};

const CART_KEY = "rosaya_cart";

export function readCart(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed = JSON.parse(window.localStorage.getItem(CART_KEY) || "[]") as CartItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeCart(items: CartItem[]) {
  window.localStorage.setItem(CART_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event("rosaya-cart-updated"));
}

export function addToCart(product: CartProduct, quantity = 1) {
  const items = readCart();
  const existing = items.find((item) => item.id === product.id);
  if (existing) {
    existing.quantity = Math.min((product.stock || 99), existing.quantity + quantity);
  } else {
    items.push({ ...product, quantity });
  }
  writeCart(items);
}

export function updateCartQuantity(productId: string, quantity: number) {
  const items = readCart();
  const next = items
    .map((item) => (item.id === productId ? { ...item, quantity: Math.max(0, Math.min(item.stock || 99, quantity)) } : item))
    .filter((item) => item.quantity > 0);
  writeCart(next);
}

export function clearCart() {
  writeCart([]);
}

export function cartSubtotal(items: CartItem[]) {
  return items.reduce((sum, item) => sum + item.price * item.quantity, 0);
}
