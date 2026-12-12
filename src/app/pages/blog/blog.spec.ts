import { TestBed } from '@angular/core/testing';
import { DOCUMENT, LOCALE_ID, provideZonelessChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';

import { BlogPage } from './blog';
import { BLOG_INDEX } from '../../blog/generated/index';
import { BlogPostMeta } from '../../blog/blog.types';

const meta = (slug: string, date: string): BlogPostMeta => ({
  slug,
  title: `Título ${slug}`,
  description: `Descripción ${slug}`,
  date,
  tags: ['rag'],
  readingMinutes: 5,
});

describe('BlogPage', () => {
  const saved = { es: [...BLOG_INDEX['es-AR']], en: [...BLOG_INDEX['en-US']] };

  afterEach(() => {
    BLOG_INDEX['es-AR'].splice(0, Infinity, ...saved.es);
    BLOG_INDEX['en-US'].splice(0, Infinity, ...saved.en);
  });

  function render() {
    TestBed.configureTestingModule({
      imports: [BlogPage],
      providers: [provideZonelessChangeDetection(), provideRouter([]), { provide: LOCALE_ID, useValue: 'es-AR' }],
    });
    const fixture = TestBed.createComponent(BlogPage);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('shows the empty state when there are no posts', () => {
    BLOG_INDEX['es-AR'].splice(0);
    BLOG_INDEX['en-US'].splice(0);
    const el = render();

    expect(el.querySelector('h1')?.textContent?.trim()).toBe('Blog');
    expect(el.querySelector('.empty')).not.toBeNull();
    expect(el.querySelectorAll('li.post').length).toBe(0);
  });

  it('lists posts newest first and marks the ones that exist only in the other language', () => {
    BLOG_INDEX['es-AR'].splice(0, Infinity, meta('viejo', '2026-01-10'), meta('nuevo', '2026-03-01'));
    BLOG_INDEX['en-US'].splice(0, Infinity, meta('solo-en', '2026-02-01'));
    const el = render();

    const titles = Array.from(el.querySelectorAll('.post__title a')).map((a) => a.textContent?.trim());
    expect(titles).toEqual(['Título nuevo', 'Título solo-en', 'Título viejo']);
    const markers = Array.from(el.querySelectorAll('.post__marker')).map((m) => m.textContent?.trim());
    expect(markers).toEqual(['(in English)']);
    expect(el.querySelectorAll('.post__title a')[1].getAttribute('href')).toBe('/en/blog/solo-en');
  });

  it('sets canonical, the RSS link and a Blog + BreadcrumbList graph', () => {
    BLOG_INDEX['es-AR'].splice(0, Infinity, meta('uno', '2026-03-01'));
    render();
    const doc = TestBed.inject(DOCUMENT);

    expect(doc.head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe('https://nahuel.app/es/blog');
    expect(doc.head.querySelector('link[rel="alternate"][hreflang="en"]')?.getAttribute('href')).toBe('https://nahuel.app/en/blog');
    expect(doc.head.querySelector('link[type="application/rss+xml"]')?.getAttribute('href')).toBe('https://nahuel.app/es/blog/feed.xml');
    const graph = JSON.parse(doc.getElementById('person-jsonld')!.textContent!)['@graph'];
    const types = graph.map((n: { '@type': string }) => n['@type']);
    expect(types).toEqual(jasmine.arrayContaining(['CollectionPage', 'Blog', 'BreadcrumbList']));
  });
});
