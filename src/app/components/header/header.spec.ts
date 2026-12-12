import { LOCALE_ID } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CommonModule } from '@angular/common';

import { Router, provideRouter } from '@angular/router';

import { Header } from './header';

describe('Header', () => {
  let component: Header;
  let fixture: ComponentFixture<Header>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CommonModule, Header],
      providers: [provideRouter([]), { provide: LOCALE_ID, useValue: 'es-AR' }]
    })
    .compileComponents();

    fixture = TestBed.createComponent(Header);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('links to the projects page from the desktop and mobile menus', () => {
    const links = fixture.nativeElement.querySelectorAll('a[href="/proyectos"]');
    expect(links.length).toBe(2);
  });

  it('navigates to the landing with the fragment when the section is not on the page', async () => {
    const router = TestBed.inject(Router);
    const navigate = spyOn(router, 'navigate').and.resolveTo(true);
    const event = new Event('click', { cancelable: true });

    component.scrollTo('no-existe-en-esta-pagina', event);

    expect(event.defaultPrevented).toBeTrue();
    expect(navigate).toHaveBeenCalledWith(['/'], { fragment: 'no-existe-en-esta-pagina' });
  });
});
