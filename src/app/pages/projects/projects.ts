import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

import { products } from '../../constant/profile';
import {
  PROJECT_LABELS,
  PROJECT_MEDIA,
  PROJECTS_PAGE,
  PROJECTS_SEGMENT,
  projectDetails,
} from '../../constant/projects';
import { Seo, SITE_URL } from '../../services/seo';

/** Índice de proyectos: los productos propios con enlace a la página de caso de cada uno. */
@Component({
  selector: 'app-projects',
  imports: [RouterLink, MatButtonModule, MatIconModule],
  templateUrl: './projects.html',
  styleUrl: './projects.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjectsPage {
  private seo = inject(Seo);
  readonly lang = this.seo.locale;
  readonly page = PROJECTS_PAGE[this.lang];
  readonly labels = PROJECT_LABELS[this.lang];
  readonly segment = PROJECTS_SEGMENT[this.lang];
  readonly items = products[this.lang].map((p) => ({
    slug: p.slug,
    name: p.name,
    tagline: p.tagline,
    icon: PROJECT_MEDIA[p.slug].icon,
    stack: projectDetails[this.lang][p.slug].stack.slice(0, 5),
    path: `${this.segment}/${p.slug}`,
  }));

  constructor() {
    const paths = { 'es-AR': PROJECTS_SEGMENT['es-AR'], 'en-US': PROJECTS_SEGMENT['en-US'] };
    const pageUrl = this.seo.url(this.lang, paths[this.lang]);

    this.seo.set({
      paths,
      title: this.page.seoTitle,
      description: this.page.seoDescription,
      jsonLd: [
        {
          '@type': 'CollectionPage',
          '@id': `${pageUrl}#webpage`,
          url: pageUrl,
          name: this.page.seoTitle,
          description: this.page.seoDescription,
          inLanguage: this.lang,
          isPartOf: { '@id': `${SITE_URL}/#website` },
          author: { '@id': `${SITE_URL}/#person` },
          mainEntity: { '@id': `${pageUrl}#list` },
        },
        {
          '@type': 'ItemList',
          '@id': `${pageUrl}#list`,
          name: this.page.listLabel,
          numberOfItems: this.items.length,
          itemListElement: this.items.map((item, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name: item.name,
            url: this.seo.url(this.lang, item.path),
          })),
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: this.labels.breadcrumbHome, item: this.seo.url(this.lang, '') },
            { '@type': 'ListItem', position: 2, name: this.labels.breadcrumbProjects, item: pageUrl },
          ],
        },
      ],
    });
  }
}
