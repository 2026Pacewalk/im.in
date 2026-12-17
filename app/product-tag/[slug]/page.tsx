import type { Metadata } from "next";
import { permanentRedirect } from "next/navigation";
import { getProducts, getTermBySlug, getYoast, decode } from "@/lib/wp";
import { yoastToMetadata } from "@/lib/seo";
import ProductGrid from "@/components/ProductGrid";

export const revalidate = 3600;

/** Old WordPress tags with no products left: 301 to a shop search for the same words. */
function tagFallback(slug: string): string {
  let s = slug;
  try {
    s = decodeURIComponent(slug);
  } catch {}
  return `/shop?q=${encodeURIComponent(s.replace(/-/g, " ").trim())}`;
}

export async function generateMetadata(
  props: PageProps<"/product-tag/[slug]">
): Promise<Metadata> {
  const { slug } = await props.params;
  const [yoast, term] = await Promise.all([
    getYoast("product_tag", slug),
    getTermBySlug("product_tag", slug),
  ]);
  if (!term) permanentRedirect(tagFallback(slug));
  const meta = yoastToMetadata(yoast, {
    title: `${decode(term.name)} Invitations | InviteMart`,
    description: `Browse ${term.count} ${decode(term.name).toLowerCase()} designs — digital invitation cards and videos, delivered on WhatsApp.`,
  });
  // Thousands of near-duplicate tag pages: keep them crawlable (links pass
  // value to products) but out of the index so they don't dilute categories.
  return { ...meta, robots: { index: false, follow: true } };
}

export default async function TagPage(props: PageProps<"/product-tag/[slug]">) {
  const { slug } = await props.params;
  const sp = await props.searchParams;
  const page = Number(typeof sp.page === "string" ? sp.page : 1) || 1;

  const term = await getTermBySlug("product_tag", slug);
  if (!term) permanentRedirect(tagFallback(slug));

  const { items, total, totalPages } = await getProducts({
    tag: slug,
    page,
    perPage: 24,
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <p className="text-sm text-gray-500">Tag</p>
      <h1 className="font-display text-3xl font-bold md:text-4xl">{decode(term.name)}</h1>
      <p className="mt-1 text-sm text-gray-500">{total} products</p>

      <div className="mt-6">
        <ProductGrid
          products={items}
          page={page}
          totalPages={totalPages}
          basePath={`/product-tag/${slug}`}
        />
      </div>
    </div>
  );
}
