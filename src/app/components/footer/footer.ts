import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { BLOG_SEGMENT } from '../../blog/blog';
import { contact, products } from '../../constant/profile';
import { PROJECTS_SEGMENT } from '../../constant/projects';
import { Seo } from '../../services/seo';

@Component({
  selector: 'app-footer',
  imports: [RouterLink],
  templateUrl: './footer.html',
  styleUrl: './footer.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class Footer {
  currentYear = new Date().getFullYear();
  readonly contact = contact;

  private readonly lang = inject(Seo).locale;
  readonly segment = PROJECTS_SEGMENT[this.lang];
  readonly blogSegment = BLOG_SEGMENT;
  /** Productos propios en el orden del footer; cada uno lleva a su página de caso, que ya enlaza al sitio del producto. */
  readonly products = (['control-up', 'chatbot-up', 'comprobado'] as const).map(
    (slug) => products[this.lang].find((p) => p.slug === slug)!,
  );
}
