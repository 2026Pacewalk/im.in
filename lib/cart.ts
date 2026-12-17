// Self-hosted cart. The old WooCommerce Store API (on the retired WordPress)
// no longer answers, so the cart now lives in an httpOnly cookie holding only
// product ids + quantities. Names, images and PRICES always come from the
// server-side catalog, so the client can never change what it pays.
import "server-only";
import { cookies } from "next/headers";
import { SITE } from "./wp";
import { catalogProductById } from "./catalog";
import type { Cart, CartItem } from "./cart-types";

export const CART_COOKIE = "im_cart_v2";
const MAX_QTY = 20;
const MAX_LINES = 30;

type Line = { id: number; q: number };

async function readLines(): Promise<Line[]> {
  const raw = (await cookies()).get(CART_COOKIE)?.value;
  if (!raw) return [];
  try {
    const parsed = JSON.parse(decodeURIComponent(raw)) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((l) => ({ id: Number(l?.id), q: Math.floor(Number(l?.q)) }))
      .filter((l) => Number.isInteger(l.id) && l.id > 0 && l.q > 0)
      .map((l) => ({ id: l.id, q: Math.min(l.q, MAX_QTY) }))
      .slice(0, MAX_LINES);
  } catch {
    return [];
  }
}

async function writeLines(lines: Line[]) {
  (await cookies()).set(CART_COOKIE, encodeURIComponent(JSON.stringify(lines)), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

/** Build the Store-API-shaped cart the UI already understands. */
function build(lines: Line[]): Cart {
  const items: CartItem[] = [];
  let total = 0;
  let minor = 2;
  let symbol = "₹";
  let prefix = "₹";
  let suffix = "";
  for (const l of lines) {
    const p = catalogProductById(l.id);
    if (!p || !p.is_in_stock) continue;
    const price = Number(p.prices.price);
    if (!Number.isFinite(price) || price <= 0) continue;
    minor = p.prices.currency_minor_unit ?? minor;
    symbol = p.prices.currency_symbol || symbol;
    prefix = p.prices.currency_prefix ?? prefix;
    suffix = p.prices.currency_suffix ?? suffix;
    const cur = {
      currency_minor_unit: minor,
      currency_symbol: symbol,
      currency_prefix: prefix,
      currency_suffix: suffix,
    };
    const line = price * l.q;
    total += line;
    items.push({
      key: String(p.id),
      id: p.id,
      quantity: l.q,
      name: p.name,
      permalink: `${SITE}/product/${p.slug}`,
      images: (p.images || []).slice(0, 1).map((i) => ({
        id: i.id,
        src: i.src,
        thumbnail: i.thumbnail,
        alt: i.alt,
      })),
      prices: { ...cur, price: String(price), regular_price: String(p.prices.regular_price || price) },
      totals: { ...cur, line_total: String(line) },
    });
  }
  return {
    items_count: items.reduce((n, i) => n + i.quantity, 0),
    items,
    totals: {
      currency_minor_unit: minor,
      currency_symbol: symbol,
      currency_prefix: prefix,
      currency_suffix: suffix,
      total_items: String(total),
      total_price: String(total),
    },
    needs_payment: total > 0,
  };
}

/** Current cart (prices recomputed from the catalog on every read). */
export async function fetchCart(): Promise<{ cart: Cart; token: null; nonce: null }> {
  return { cart: build(await readLines()), token: null, nonce: null };
}

export async function addItem(id: number, quantity = 1): Promise<Cart> {
  const p = catalogProductById(id);
  if (!p) throw new Error("This design is no longer available.");
  if (!p.is_in_stock) throw new Error("This design is currently unavailable.");
  const lines = await readLines();
  const q = Math.max(1, Math.floor(quantity) || 1);
  const existing = lines.find((l) => l.id === id);
  if (existing) existing.q = Math.min(existing.q + q, MAX_QTY);
  else lines.push({ id, q: Math.min(q, MAX_QTY) });
  const next = lines.slice(0, MAX_LINES);
  await writeLines(next);
  return build(next);
}

export async function updateItem(key: string, quantity: number): Promise<Cart> {
  const id = Number(key);
  let lines = await readLines();
  const q = Math.floor(quantity);
  lines = q <= 0
    ? lines.filter((l) => l.id !== id)
    : lines.map((l) => (l.id === id ? { ...l, q: Math.min(q, MAX_QTY) } : l));
  await writeLines(lines);
  return build(lines);
}

export async function removeItem(key: string): Promise<Cart> {
  const id = Number(key);
  const lines = (await readLines()).filter((l) => l.id !== id);
  await writeLines(lines);
  return build(lines);
}

/** Empty the cart (after a successful payment). */
export async function clearCart(): Promise<void> {
  await writeLines([]);
}
