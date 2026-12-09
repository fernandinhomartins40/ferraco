import { useEffect } from "react";
import { Check, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ProductItem } from "@/types/landingPage";
import { productSlug, productSlugFromHost, SITE_URL } from "@/lib/productSlug";

interface ProductDetailProps {
  product?: ProductItem;
  onLeadModalOpen: (productName?: string, productId?: string) => void;
}

const textOf = (v: unknown) => (typeof v === "string" ? v : (v as { text?: string })?.text || "");

const ProductDetail = ({ product, onLeadModalOpen }: ProductDetailProps) => {
  // No subdomínio do produto o "/" é a própria página; a lista fica no site principal
  const homeHref = productSlugFromHost() ? `${SITE_URL}/#products` : "/#products";
  const name = textOf(product?.name);

  useEffect(() => {
    if (!product) return;
    document.title = `${name} | Metalúrgica FerrAço`;
    // Evento para GTM: GA4 `view_item` e, pela tag da agência, Pixel `ViewContent`
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({
      event: "view_item",
      product_id: product.id,
      product_name: name,
      product_slug: productSlug(name),
      ecommerce: { items: [{ item_id: productSlug(name), item_name: name }] },
    });
  }, [product, name]);

  if (!product) {
    return (
      <section className="min-h-[60vh] flex items-center justify-center px-4 pt-24">
        <div className="text-center">
          <h1 className="text-3xl font-bold mb-4">Produto não encontrado</h1>
          <a href={homeHref} className="text-primary underline">Ver todos os produtos</a>
        </div>
      </section>
    );
  }

  return (
    <section className="pt-28 pb-16 px-4 bg-slate-50">
      <div className="container mx-auto max-w-6xl">
        <a href={homeHref} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary mb-6">
          <ArrowLeft className="w-4 h-4" /> Todos os produtos
        </a>
        <div className="grid gap-10 md:grid-cols-2 items-start">
          {product.image?.url && (
            <img
              src={product.image.url}
              alt={product.image.alt || name}
              className="w-full rounded-xl shadow-lg object-cover aspect-[4/3]"
            />
          )}
          <div>
            {product.badge?.text && (
              <span className="inline-block mb-3 rounded-full bg-primary/10 text-primary text-xs font-semibold px-3 py-1">
                {product.badge.text}
              </span>
            )}
            <h1 className="text-4xl font-bold text-slate-900 mb-4">{name}</h1>
            <p className="text-lg text-slate-600 mb-6">{textOf(product.description)}</p>
            {product.benefits?.length > 0 && (
              <ul className="space-y-3 mb-8">
                {product.benefits.map((b, i) => (
                  <li key={b.id || i} className="flex items-start gap-3">
                    <Check className="w-5 h-5 text-primary mt-0.5 shrink-0" />
                    <span>{textOf(b.text)}</span>
                  </li>
                ))}
              </ul>
            )}
            <Button size="lg" className="w-full md:w-auto" onClick={() => onLeadModalOpen(name, product.id)}>
              Solicitar orçamento
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ProductDetail;
