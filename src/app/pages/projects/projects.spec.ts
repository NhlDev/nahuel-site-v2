import { TestBed } from '@angular/core/testing';
import { DOCUMENT, LOCALE_ID, provideZonelessChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { Title } from '@angular/platform-browser';

import { ProjectsPage } from './projects';
import { PROJECTS_PAGE } from '../../constant/projects';

describe('ProjectsPage', () => {
  function render() {
    TestBed.configureTestingModule({
      imports: [ProjectsPage],
      providers: [provideZonelessChangeDetection(), provideRouter([]), { provide: LOCALE_ID, useValue: 'es-AR' }],
    });
    const fixture = TestBed.createComponent(ProjectsPage);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('renders the h1 and the three products linking to their case pages', () => {
    const el = render();

    expect(el.querySelector('h1')?.textContent?.trim()).toBe('Proyectos');
    const hrefs = Array.from(el.querySelectorAll('a.card')).map((a) => a.getAttribute('href'));
    expect(hrefs).toEqual(['/proyectos/chatbot-up', '/proyectos/control-up', '/proyectos/comprobado']);
  });

  it('sets title, canonical and a CollectionPage + ItemList + BreadcrumbList graph', () => {
    render();
    const doc = TestBed.inject(DOCUMENT);

    expect(TestBed.inject(Title).getTitle()).toBe(PROJECTS_PAGE['es-AR'].seoTitle);
    expect(PROJECTS_PAGE['es-AR'].seoDescription.length).toBeLessThanOrEqual(160);
    expect(PROJECTS_PAGE['en-US'].seoDescription.length).toBeLessThanOrEqual(160);
    expect(doc.head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe('https://nahuel.app/es/proyectos');
    expect(doc.head.querySelector('link[rel="alternate"][hreflang="en"]')?.getAttribute('href')).toBe('https://nahuel.app/en/projects');

    const graph = JSON.parse(doc.getElementById('person-jsonld')!.textContent!)['@graph'];
    const byType = (t: string) => graph.find((n: { '@type': string }) => n['@type'] === t);
    expect(byType('CollectionPage')).toBeDefined();
    expect(byType('ItemList').itemListElement.map((i: { url: string }) => i.url)).toEqual([
      'https://nahuel.app/es/proyectos/chatbot-up',
      'https://nahuel.app/es/proyectos/control-up',
      'https://nahuel.app/es/proyectos/comprobado',
    ]);
    expect(byType('BreadcrumbList').itemListElement[1].item).toBe('https://nahuel.app/es/proyectos');
  });
});
