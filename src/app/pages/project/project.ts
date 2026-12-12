import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

import { products } from '../../constant/profile';
import {
  PROJECT_LABELS,
  PROJECT_SLUGS,
  PROJECTS_SEGMENT,
  ProjectSlug,
  PROJECT_MEDIA,
  projectDetails,
} from '../../constant/projects';
import { Assistant } from '../../services/assistant';
import { Seo, SITE_URL } from '../../services/seo';

/** Página de caso de un producto propio: qué hace, cómo está hecho y stack. */
@Component({
  selector: 'app-project',
  imports: [RouterLink, MatButtonModule, MatIconModule],
  templateUrl: './project.html',
  styleUrl: './project.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjectPage {
  private seo = inject(Seo);
  protected assistant = inject(Assistant);
  readonly lang = this.seo.locale;
  readonly labels = PROJECT_LABELS[this.lang];
  readonly segment = PROJECTS_SEGMENT[this.lang];
  readonly project = projectDetails[this.lang][inject(ActivatedRoute).snapshot.data['slug'] as ProjectSlug];
  private readonly product = products[this.lang].find((p) => p.slug === this.project.slug);
  readonly media = PROJECT_MEDIA[this.project.slug];
  readonly screenshotAlt = `${this.labels.screenshot} ${this.project.name}`;
  readonly icon = this.product?.icon ?? 'apps';
  readonly contact = this.product?.contact;
  readonly instagramHandle = this.contact?.instagram?.match(/instagram\.com\/([^/]+)/)?.[1]?.replace(/^/, '@');
  readonly whatsappUrl = this.contact?.whatsapp ? `https://wa.me/${this.contact.whatsapp}` : null;
  readonly others = PROJECT_SLUGS.filter((s) => s !== this.project.slug).map((s) => ({
    ...projectDetails[this.lang][s],
    tagline: products[this.lang].find((p) => p.slug === s)?.tagline ?? '',
  }));

  constructor() {
    // El widget puede haber cargado antes de entrar a esta página
    this.assistant.refresh();
    const p = this.project;
    const paths = {
      'es-AR': `${PROJECTS_SEGMENT['es-AR']}/${p.slug}`,
      'en-US': `${PROJECTS_SEGMENT['en-US']}/${p.slug}`,
    };
    const pageUrl = this.seo.url(this.lang, paths[this.lang]);

    this.seo.set({
      paths,
      title: p.seoTitle,
      description: p.seoDescription,
      image: this.media.og,
      imageAlt: this.screenshotAlt,
      ogType: 'article',
      jsonLd: [
        {
          '@type': 'SoftwareApplication',
          '@id': `${p.url}#app`,
          name: p.name,
          ...(p.formerName ? { alternateName: p.formerName } : {}),
          url: p.url,
          image: this.seo.url(this.lang, this.media.og),
          screenshot: this.seo.url(this.lang, this.media.og),
          logo: this.seo.url(this.lang, this.media.icon),
          description: p.lead,
          applicationCategory: 'BusinessApplication',
          operatingSystem: 'Web',
          inLanguage: 'es',
          creator: { '@id': `${SITE_URL}/#person` },
          ...(this.contact
            ? {
                provider: {
                  '@type': 'Organization',
                  name: p.name,
                  url: p.url,
                  founder: { '@id': `${SITE_URL}/#person` },
                  ...(this.contact.instagram ? { sameAs: [this.contact.instagram] } : {}),
                  contactPoint: {
                    '@type': 'ContactPoint',
                    contactType: 'customer support',
                    email: this.contact.email,
                    ...(this.contact.whatsapp ? { telephone: `+${this.contact.whatsapp}` } : {}),
                    areaServed: 'AR',
                    availableLanguage: ['es', 'en'],
                  },
                },
              }
            : {}),
        },
        {
          '@type': 'WebPage',
          '@id': `${pageUrl}#webpage`,
          url: pageUrl,
          name: p.seoTitle,
          description: p.seoDescription,
          inLanguage: this.lang,
          isPartOf: { '@id': `${SITE_URL}/#website` },
          about: { '@id': `${p.url}#app` },
          author: { '@id': `${SITE_URL}/#person` },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            {
              '@type': 'ListItem',
              position: 1,
              name: this.labels.breadcrumbHome,
              item: this.seo.url(this.lang, ''),
            },
            {
              '@type': 'ListItem',
              position: 2,
              name: this.labels.breadcrumbProjects,
              item: this.seo.url(this.lang, this.segment),
            },
            { '@type': 'ListItem', position: 3, name: p.name, item: pageUrl },
          ],
        },
      ],
    });
  }
}
