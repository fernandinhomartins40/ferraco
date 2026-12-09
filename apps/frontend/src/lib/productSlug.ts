// Mesmas regras de apps/backend/src/routes/seo.routes.ts (sitemap, SEO e certificados usam o slug de lá).
export const productSlug = (name: unknown): string =>
  (typeof name === 'string' ? name : (name as { text?: string })?.text || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** `bebedouro.metalurgicaferraco.com.br` -> `bebedouro`; www, base e outros domínios -> null. */
export function productSlugFromHost(host: string = window.location.hostname): string | null {
  const m = host.toLowerCase().match(/^([a-z0-9-]+)\.metalurgicaferraco\.com\.br$/);
  return m && m[1] !== 'www' && m[1] !== 'base' ? m[1] : null;
}

export const SITE_URL = 'https://base.metalurgicaferraco.com.br';
