import { TestBed } from '@angular/core/testing';
import { DOCUMENT, LOCALE_ID, provideZonelessChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';

import { NotFoundPage } from './not-found';

describe('NotFoundPage', () => {
  function render(locale: string) {
    TestBed.configureTestingModule({
      imports: [NotFoundPage],
      providers: [provideZonelessChangeDetection(), provideRouter([]), { provide: LOCALE_ID, useValue: locale }],
    });
    const fixture = TestBed.createComponent(NotFoundPage);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('shows a localized h1 with links to home and projects, and asks not to be indexed', () => {
    const el = render('es-AR');
    const doc = TestBed.inject(DOCUMENT);

    expect(el.querySelector('h1')?.textContent?.trim()).toBe('No encontramos esta página');
    expect(Array.from(el.querySelectorAll('a')).map((a) => a.getAttribute('href'))).toEqual(['/', '/proyectos']);
    expect(doc.head.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe('noindex');
    expect(doc.head.querySelector('link[rel="canonical"]')).toBeNull();
  });

  it('is available in English', () => {
    const el = render('en-US');

    expect(el.querySelector('h1')?.textContent?.trim()).toBe('Page not found');
    expect(el.querySelectorAll('a')[1].getAttribute('href')).toBe('/projects');
  });
});
