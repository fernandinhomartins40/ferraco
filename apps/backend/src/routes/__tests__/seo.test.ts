jest.mock('../../config/database', () => ({ prisma: {} }));

import { productSlug, productSlugFromHost, injectSeo } from '../seo.routes';

describe('seo', () => {
  it('gera slug sem acento nem espaço', () => {
    expect(productSlug('Contenção')).toBe('contencao');
    expect(productSlug('Free Stall')).toBe('free-stall');
    expect(productSlug(' Sistema de Contenção! ')).toBe('sistema-de-contencao');
  });

  it('reconhece só subdomínios de produto', () => {
    expect(productSlugFromHost('bebedouro.metalurgicaferraco.com.br')).toBe('bebedouro');
    expect(productSlugFromHost('Free-Stall.metalurgicaferraco.com.br:443')).toBe('free-stall');
    expect(productSlugFromHost('www.metalurgicaferraco.com.br')).toBeNull();
    expect(productSlugFromHost('base.metalurgicaferraco.com.br')).toBeNull();
    expect(productSlugFromHost('metalurgicaferraco.com.br')).toBeNull();
    expect(productSlugFromHost('bebedouro.outrosite.com')).toBeNull();
  });

  it('troca título e metas, escapa HTML e acrescenta canonical', () => {
    const html = '<html><head><title>Old</title>\n<meta name="description" content="old" />\n<meta property="og:title" content="old" />\n</head></html>';
    const out = injectSeo(html, { title: 'A <b>', description: 'D "x"', url: 'https://x/p', image: 'https://x/i.jpg' });
    expect(out).toContain('<title>A &lt;b&gt;</title>');
    expect(out).toContain('<meta name="description" content="D &quot;x&quot;" />');
    expect(out).toContain('<meta property="og:title" content="A &lt;b&gt;" />');
    expect(out).toContain('<meta property="og:image" content="https://x/i.jpg" />');
    expect(out).toContain('<link rel="canonical" href="https://x/p" />');
    expect(out.match(/name="description"/g)).toHaveLength(1);
  });
});
