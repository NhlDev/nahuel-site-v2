import { TestBed } from '@angular/core/testing';
import { DOCUMENT, LOCALE_ID, provideZonelessChangeDetection } from '@angular/core';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { Title } from '@angular/platform-browser';

import { BlogPostPage } from './blog-post';
import { BLOG_INDEX } from '../../blog/generated/index';
import { BlogPostMeta } from '../../blog/blog.types';

const post: BlogPostMeta = {
  slug: 'facturar-de-prueba',
  title: 'Facturar de prueba',
  description: 'Una descripción corta para la meta description.',
  date: '2026-12-01',
  updated: '2026-12-05',
  tags: ['comprobado', 'mcp'],
  readingMinutes: 6,
};

describe('BlogPostPage', () => {
  const saved = { es: [...BLOG_INDEX['es-AR']], en: [...BLOG_INDEX['en-US']] };

  afterEach(() => {
    BLOG_INDEX['es-AR'].splice(0, Infinity, ...saved.es);
    BLOG_INDEX['en-US'].splice(0, Infinity, ...saved.en);
  });

  function render() {
    // La entrada existe solo en español
    BLOG_INDEX['es-AR'].splice(0, Infinity, post);
    BLOG_INDEX['en-US'].splice(0);
    TestBed.configureTestingModule({
      imports: [BlogPostPage],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        { provide: LOCALE_ID, useValue: 'es-AR' },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { data: { post: { meta: post, html: '<h2 id="uno">Uno</h2><p>Hola <a href="https://x.dev" target="_blank" rel="noopener">x</a></p>' } } } },
        },
      ],
    });
    const fixture = TestBed.createComponent(BlogPostPage);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('renders the h1, meta, the trusted body (ids and target kept) and the related case', () => {
    const el = render();

    expect(el.querySelector('h1')?.textContent?.trim()).toBe('Facturar de prueba');
    expect(el.querySelector('.prose h2#uno')).not.toBeNull();
    expect(el.querySelector('.prose a')?.getAttribute('target')).toBe('_blank');
    expect(el.querySelector('a.related-card')?.getAttribute('href')).toBe('/proyectos/comprobado');
    expect(el.querySelector('a.back')?.getAttribute('href')).toBe('/blog');
    expect(el.textContent).toContain('6 min de lectura');
    expect(el.textContent).toContain('Actualizado el');
  });

  it('sets title, article og:type, BlogPosting + BreadcrumbList and a single-language hreflang', () => {
    render();
    const doc = TestBed.inject(DOCUMENT);

    expect(TestBed.inject(Title).getTitle()).toBe('Facturar de prueba | Nahuel Alderete');
    expect(doc.head.querySelector('meta[property="og:type"]')?.getAttribute('content')).toBe('article');
    expect(doc.head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe('https://nahuel.app/es/blog/facturar-de-prueba');
    expect(doc.head.querySelector('link[rel="alternate"][hreflang="es"]')).not.toBeNull();
    expect(doc.head.querySelector('link[rel="alternate"][hreflang="en"]')).toBeNull();
    expect(doc.head.querySelector('link[rel="alternate"][hreflang="x-default"]')?.getAttribute('href')).toBe('https://nahuel.app/es/blog/facturar-de-prueba');
    expect(doc.head.querySelector('meta[property="og:image"]')?.getAttribute('content')).toBe('https://nahuel.app/og-image.png');

    const graph = JSON.parse(doc.getElementById('person-jsonld')!.textContent!)['@graph'];
    const article = graph.find((n: { '@type': string }) => n['@type'] === 'BlogPosting');
    expect(article.headline).toBe('Facturar de prueba');
    expect(article.datePublished).toBe('2026-12-01');
    expect(article.dateModified).toBe('2026-12-05');
    expect(article.inLanguage).toBe('es-AR');
    expect(article.author).toEqual({ '@id': 'https://nahuel.app/#person' });
    expect(article.keywords).toBe('comprobado, mcp');
    const crumbs = graph.find((n: { '@type': string }) => n['@type'] === 'BreadcrumbList').itemListElement;
    expect(crumbs.map((c: { name: string }) => c.name)).toEqual(['Inicio', 'Blog', 'Facturar de prueba']);
  });
});
