/**
 * HTML inicial com SEO para a home, /produtos/:slug e subdomínios de produto
 * (<slug>.metalurgicaferraco.com.br), mais o sitemap.xml.
 *
 * O frontend é uma SPA: sem isto, Google, Facebook e WhatsApp veriam o mesmo
 * título e descrição em toda página. O nginx do container encaminha só estas
 * rotas para cá; o resto continua estático.
 */
import { Router, Request, Response } from 'express';
import * as fs from 'fs';
import * as path from 'path';
import { prisma } from '../config/database';
import { logger } from '../utils/logger';

const router = Router();

export const SITE_URL = (process.env.PUBLIC_SITE_URL || 'https://base.metalurgicaferraco.com.br').replace(/\/$/, '');
const ROOT_DOMAIN = 'metalurgicaferraco.com.br';
const RESERVED_SUBDOMAINS = new Set(['www', 'base']);
const INDEX_HTML = process.env.FRONTEND_INDEX_HTML || '/app/frontend/dist/index.html';

export interface PublicProduct {
  slug: string;
  name: string;
  description: string;
  image?: string;
}

export const productSlug = (name: string): string =>
  name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const textOf = (v: any): string => (typeof v === 'string' ? v : v?.text || '');

/** Subdomínio de produto a partir do Host, ou null (www, base, raiz, outros domínios). */
export function productSlugFromHost(host: string | undefined): string | null {
  const m = (host || '').toLowerCase().split(':')[0].match(/^([a-z0-9-]+)\.metalurgicaferraco\.com\.br$/);
  return m && !RESERVED_SUBDOMAINS.has(m[1]) ? m[1] : null;
}

export async function listPublicProducts(): Promise<PublicProduct[]> {
  const config = await prisma.landingPageConfig.findFirst({ orderBy: { updatedAt: 'desc' }, select: { products: true } });
  if (!config) return [];
  const section = JSON.parse(config.products);
  if (section?.enabled === false) return [];
  return (section?.products || [])
    .map((p: any) => ({
      slug: productSlug(textOf(p.name)),
      name: textOf(p.name),
      description: textOf(p.description) || textOf(p.shortDescription),
      image: p.image?.url,
    }))
    .filter((p: PublicProduct) => p.slug);
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const absolute = (url?: string) => (!url ? undefined : /^https?:\/\//.test(url) ? url : `${SITE_URL}${url.startsWith('/') ? '' : '/'}${url}`);

/** Troca título/descrição/og e acrescenta canonical, og:url e og:image no index.html. */
export function injectSeo(html: string, seo: { title: string; description: string; url: string; image?: string }): string {
  const t = escapeHtml(seo.title);
  const d = escapeHtml(seo.description);
  const setMeta = (doc: string, attr: string, key: string, value: string) => {
    const re = new RegExp(`<meta\\s+${attr}="${key}"\\s+content="[^"]*"\\s*/?>`);
    const tag = `<meta ${attr}="${key}" content="${value}" />`;
    return re.test(doc) ? doc.replace(re, tag) : doc.replace('</head>', `    ${tag}\n  </head>`);
  };
  let out = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${t}</title>`);
  out = setMeta(out, 'name', 'description', d);
  out = setMeta(out, 'property', 'og:title', t);
  out = setMeta(out, 'property', 'og:description', d);
  out = setMeta(out, 'property', 'og:url', escapeHtml(seo.url));
  if (seo.image) out = setMeta(out, 'property', 'og:image', escapeHtml(seo.image));
  return out.replace('</head>', `    <link rel="canonical" href="${escapeHtml(seo.url)}" />\n  </head>`);
}

let indexCache: string | null = null;
const readIndex = () => (indexCache ??= fs.readFileSync(path.resolve(INDEX_HTML), 'utf8'));

async function renderShell(req: Request, res: Response, slug: string | null) {
  try {
    const html = readIndex();
    res.set('Cache-Control', 'no-cache');
    if (!slug) {
      return res.type('html').send(injectSeo(html, {
        title: 'Metalúrgica FerrAço - Equipamentos em Aço para Pecuária',
        description: 'Canzil, bezerreiro, free stall, sistemas de contenção e bebedouros em aço galvanizado. Peça seu orçamento.',
        url: `${SITE_URL}/`,
      }));
    }
    const product = (await listPublicProducts()).find((p) => p.slug === slug);
    if (!product) {
      // Subdomínio ou caminho de produto inexistente: volta para a home oficial
      return res.redirect(301, `${SITE_URL}/`);
    }
    return res.type('html').send(injectSeo(html, {
      title: `${product.name} | Metalúrgica FerrAço`,
      description: product.description.slice(0, 160),
      url: `${SITE_URL}/produtos/${product.slug}`,
      image: absolute(product.image),
    }));
  } catch (error) {
    logger.error('Erro ao montar HTML com SEO:', error);
    return res.status(500).send('Erro ao carregar a página');
  }
}

router.get('/', (req, res) => renderShell(req, res, productSlugFromHost(req.get('host'))));
router.get('/produtos/:slug', (req, res) => renderShell(req, res, req.params.slug.toLowerCase()));

router.get('/sitemap.xml', async (_req, res) => {
  try {
    const urls = [`${SITE_URL}/`, ...(await listPublicProducts()).map((p) => `${SITE_URL}/produtos/${p.slug}`)];
    res.type('application/xml').send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
        urls.map((u) => `  <url><loc>${escapeHtml(u)}</loc></url>`).join('\n') +
        `\n</urlset>\n`
    );
  } catch (error) {
    logger.error('Erro ao gerar sitemap:', error);
    res.status(500).send('Erro ao gerar sitemap');
  }
});

/** Lista usada pelo agendador de certificados da VPS e pelo sitemap. */
router.get('/api/public/product-slugs', async (_req, res) => {
  try {
    res.json({ domain: ROOT_DOMAIN, slugs: (await listPublicProducts()).map((p) => p.slug) });
  } catch (error) {
    logger.error('Erro ao listar slugs de produtos:', error);
    res.status(500).json({ error: 'Erro ao listar produtos' });
  }
});

export default router;
