import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

import { BLOG_LABELS, BLOG_SEGMENT, blogList, blogPosts, formatBlogDate } from '../../blog/blog';
import { URL_PREFIX } from '../../constant/projects';
import { Seo, SITE_URL } from '../../services/seo';

/** Índice del blog: entradas del idioma, de la más nueva a la más vieja (más las que solo existen en el otro idioma, marcadas). */
@Component({
  selector: 'app-blog',
  imports: [RouterLink, MatIconModule],
  templateUrl: './blog.html',
  styleUrl: './blog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BlogPage {
  private seo = inject(Seo);
  readonly lang = this.seo.locale;
  readonly labels = BLOG_LABELS[this.lang];
  readonly feedHref = `/${URL_PREFIX[this.lang]}/${BLOG_SEGMENT}/feed.xml`;
  readonly items = blogList(this.lang).map(({ meta, lang }) => {
    const foreign = lang !== this.lang;
    return {
      meta,
      foreign,
      dateLabel: formatBlogDate(meta.date, lang),
      readingTime: BLOG_LABELS[lang].readingTime(meta.readingMinutes),
      marker: foreign ? this.labels.inOtherLang[lang] : null,
      // Una entrada del otro idioma vive en otro build: se navega con href completo, no con el router de este
      href: `/${URL_PREFIX[lang]}/${BLOG_SEGMENT}/${meta.slug}`,
      lang,
    };
  });

  constructor() {
    const paths = { 'es-AR': BLOG_SEGMENT, 'en-US': BLOG_SEGMENT };
    const pageUrl = this.seo.url(this.lang, BLOG_SEGMENT);
    const own = blogPosts(this.lang);

    this.seo.set({
      paths,
      title: this.labels.seoTitle,
      description: this.labels.seoDescription,
      feed: { title: this.labels.feedTitle, path: `${BLOG_SEGMENT}/feed.xml` },
      jsonLd: [
        {
          '@type': 'CollectionPage',
          '@id': `${pageUrl}#webpage`,
          url: pageUrl,
          name: this.labels.seoTitle,
          description: this.labels.seoDescription,
          inLanguage: this.lang,
          isPartOf: { '@id': `${SITE_URL}/#website` },
          author: { '@id': `${SITE_URL}/#person` },
          mainEntity: { '@id': `${pageUrl}#blog` },
        },
        {
          '@type': 'Blog',
          '@id': `${pageUrl}#blog`,
          url: pageUrl,
          name: this.labels.title,
          description: this.labels.seoDescription,
          inLanguage: this.lang,
          author: { '@id': `${SITE_URL}/#person` },
          publisher: { '@id': `${SITE_URL}/#person` },
          blogPost: own.map((p) => ({
            '@type': 'BlogPosting',
            headline: p.title,
            url: this.seo.url(this.lang, `${BLOG_SEGMENT}/${p.slug}`),
            datePublished: p.date,
          })),
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: this.labels.breadcrumbHome, item: this.seo.url(this.lang, '') },
            { '@type': 'ListItem', position: 2, name: this.labels.breadcrumbBlog, item: pageUrl },
          ],
        },
      ],
    });
  }
}
