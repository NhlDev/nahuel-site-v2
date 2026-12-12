import { LOCALE_ID } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { provideRouter } from '@angular/router';

import { Footer } from './footer';
import { contact } from '../../constant/profile';

describe('Footer', () => {
  let component: Footer;
  let fixture: ComponentFixture<Footer>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Footer],
      providers: [provideRouter([]), { provide: LOCALE_ID, useValue: 'es-AR' }]
    })
    .compileComponents();

    fixture = TestBed.createComponent(Footer);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('reads the social links from the shared contact data', () => {
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('a[aria-label="GitHub"]')?.getAttribute('href')).toBe(contact.github);
    expect(el.querySelector('a[aria-label="LinkedIn"]')?.getAttribute('href')).toBe(contact.linkedin);
    expect(el.querySelector('a[aria-label="Email"]')?.getAttribute('href')).toBe(`mailto:${contact.email}`);
  });

  it('links the products to their internal case pages', () => {
    const el: HTMLElement = fixture.nativeElement;
    const links = Array.from(el.querySelectorAll('nav.products a'));
    expect(links.map((a) => a.textContent?.trim())).toEqual(['Control Up', 'Chatbot Up', 'Comprobado']);
    expect(links.map((a) => a.getAttribute('href'))).toEqual([
      '/proyectos/control-up',
      '/proyectos/chatbot-up',
      '/proyectos/comprobado',
    ]);
  });
});
