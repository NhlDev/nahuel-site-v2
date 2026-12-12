import { TestBed } from '@angular/core/testing';
import { DOCUMENT, LOCALE_ID, provideZonelessChangeDetection } from '@angular/core';

import { Seo } from './seo';

describe('Seo', () => {
  let seo: Seo;
  let doc: Document;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection(), { provide: LOCALE_ID, useValue: 'es-AR' }],
    });
    seo = TestBed.inject(Seo);
    doc = TestBed.inject(DOCUMENT);
  });

  const href = (selector: string) => doc.head.querySelector(selector)?.getAttribute('href');

  it('uses the language-redirecting root as x-default on the home page', () => {
    seo.set({ paths: { 'es-AR': '', 'en-US': '' }, title: 't', description: 'd' });

    expect(href('link[rel="canonical"]')).toBe('https://nahuel.app/es/');
    expect(href('link[rel="alternate"][hreflang="es"]')).toBe('https://nahuel.app/es/');
    expect(href('link[rel="alternate"][hreflang="en"]')).toBe('https://nahuel.app/en/');
    expect(href('link[rel="alternate"][hreflang="x-default"]')).toBe('https://nahuel.app/');
    expect(doc.head.querySelectorAll('link[rel="alternate"][hreflang="es-AR"]').length).toBe(0);
  });

  it('points inner pages to their translated paths and falls back to Spanish for x-default', () => {
    seo.set({
      paths: { 'es-AR': 'proyectos/comprobado', 'en-US': 'projects/comprobado' },
      title: 't',
      description: 'd',
    });

    expect(href('link[rel="canonical"]')).toBe('https://nahuel.app/es/proyectos/comprobado');
    expect(href('link[rel="alternate"][hreflang="en"]')).toBe('https://nahuel.app/en/projects/comprobado');
    expect(href('link[rel="alternate"][hreflang="x-default"]')).toBe('https://nahuel.app/es/proyectos/comprobado');
    expect(seo.alternatePath()).toBe('/en/projects/comprobado');
  });

  it('keeps a single JSON-LD graph with Person, WebSite and the extra nodes', () => {
    seo.set({ paths: { 'es-AR': '', 'en-US': '' }, title: 't', description: 'd' });
    seo.set({
      paths: { 'es-AR': '', 'en-US': '' },
      title: 't',
      description: 'd',
      jsonLd: [{ '@type': 'BreadcrumbList' }],
    });

    const scripts = doc.head.querySelectorAll('script[type="application/ld+json"]');
    expect(scripts.length).toBe(1);
    const types = JSON.parse(scripts[0].textContent!)['@graph'].map((n: { '@type': string }) => n['@type']);
    expect(types).toEqual(['Person', 'WebSite', 'BreadcrumbList']);
  });

  it('writes index, follow by default and noindex without canonical/hreflang when asked', () => {
    const robots = () => doc.head.querySelector('meta[name="robots"]')?.getAttribute('content');

    seo.set({ paths: { 'es-AR': '', 'en-US': '' }, title: 't', description: 'd' });
    expect(robots()).toBe('index, follow');
    expect(href('link[rel="canonical"]')).toBe('https://nahuel.app/es/');

    seo.set({ paths: { 'es-AR': '', 'en-US': '' }, title: 't', description: 'd', noindex: true });
    expect(robots()).toBe('noindex');
    expect(doc.head.querySelector('link[rel="canonical"]')).toBeNull();
    expect(doc.head.querySelectorAll('link[rel="alternate"][hreflang]').length).toBe(0);

    seo.set({ paths: { 'es-AR': '', 'en-US': '' }, title: 't', description: 'd' });
    expect(robots()).toBe('index, follow');
    expect(href('link[rel="canonical"]')).toBe('https://nahuel.app/es/');
  });

  it('declares hreflang only for the languages a page has (no link to a missing translation)', () => {
    seo.set({
      paths: { 'es-AR': 'blog/solo-es' },
      alternateFallback: 'blog',
      title: 't',
      description: 'd',
    });

    expect(href('link[rel="canonical"]')).toBe('https://nahuel.app/es/blog/solo-es');
    expect(href('link[rel="alternate"][hreflang="es"]')).toBe('https://nahuel.app/es/blog/solo-es');
    expect(doc.head.querySelector('link[rel="alternate"][hreflang="en"]')).toBeNull();
    expect(href('link[rel="alternate"][hreflang="x-default"]')).toBe('https://nahuel.app/es/blog/solo-es');
    expect(doc.head.querySelector('meta[property="og:locale:alternate"]')).toBeNull();
    // El selector de idioma no manda a una página inexistente
    expect(seo.alternatePath()).toBe('/en/blog');
  });

  it('adds and removes the RSS alternate link', () => {
    seo.set({ paths: { 'es-AR': 'blog', 'en-US': 'blog' }, title: 't', description: 'd', feed: { title: 'RSS', path: 'blog/feed.xml' } });
    expect(href('link[rel="alternate"][type="application/rss+xml"]')).toBe('https://nahuel.app/es/blog/feed.xml');

    seo.set({ paths: { 'es-AR': '', 'en-US': '' }, title: 't', description: 'd' });
    expect(doc.head.querySelector('link[type="application/rss+xml"]')).toBeNull();
  });
});
