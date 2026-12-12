import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

import {
  BLOG_LABELS,
  BLOG_SEGMENT,
  BlogPostData,
  blogLangs,
  formatBlogDate,
  relatedProjects,
} from '../../blog/blog';
import { products } from '../../constant/profile';
import { PROJECTS_SEGMENT, URL_PREFIX } from '../../constant/projects';
import { Seo, SITE_URL } from '../../services/seo';

/** Entrada del blog: el HTML lo resuelve la ruta (ver blogPostResolver) y se genera en el build desde content/blog. */
@Component({
  selector: 'app-blog-post',
  imports: [RouterLink, MatButtonModule, MatIconModule],
  templateUrl: './blog-post.html',
  styleUrl: './blog-post.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BlogPostPage {
  private seo = inject(Seo);
  readonly lang = this.seo.locale;
  readonly labels = BLOG_LABELS[this.lang];
  private readonly data = inject(ActivatedRoute).snapshot.data['post'] as BlogPostData;
  readonly post = this.data.meta;
  readonly dateLabel = formatBlogDate(this.post.date, this.lang);
  readonly updatedLabel = this.post.updated && this.post.updated !== this.post.date ? formatBlogDate(this.post.updated, this.lang) : null;
  readonly readingTime = this.labels.readingTime(this.post.readingMinutes);
  readonly cover = this.post.cover ? `/${URL_PREFIX[this.lang]}/${this.post.cover}` : null;
  readonly related = relatedProjects(this.post).map((slug) => ({
    slug,
    name: products[this.lang].find((p) => p.slug === slug)?.name ?? slug,
    segment: PROJECTS_SEGMENT[this.lang],
  }));
  /**
   * HTML confiable: lo genera scripts/build-blog.mjs en el build a partir de Markdown que escribe el dueño del sitio
   * (content/blog, versionado en git); no hay contenido de visitantes ni de terceros en este flujo.
   * Se saltea el sanitizer a propósito porque descartaría `id` de los títulos, `target`/`rel` de los enlaces
   * y `loading` de las imágenes, que el build agrega.
   */
  readonly body: SafeHtml = inject(DomSanitizer).bypassSecurityTrustHtml(this.data.html);

  constructor() {
    const p = this.post;
    const langs = blogLangs(p.slug);
    const paths: Partial<Record<'es-AR' | 'en-US', string>> = {};
    for (const l of langs) paths[l] = `${BLOG_SEGMENT}/${p.slug}`;
    const pageUrl = this.seo.url(this.lang, `${BLOG_SEGMENT}/${p.slug}`);
    const blogUrl = this.seo.url(this.lang, BLOG_SEGMENT);
    const image = this.seo.url(this.lang, p.cover ?? '').replace(/\/$/, '');

    this.seo.set({
      paths,
      alternateFallback: BLOG_SEGMENT,
      title: `${p.title} | Nahuel Alderete`,
      description: p.description,
      image: p.cover,
      imageAlt: p.title,
      ogType: 'article',
      feed: { title: this.labels.feedTitle, path: `${BLOG_SEGMENT}/feed.xml` },
      jsonLd: [
        {
          '@type': 'BlogPosting',
          '@id': `${pageUrl}#article`,
          headline: p.title,
          description: p.description,
          datePublished: p.date,
          dateModified: p.updated ?? p.date,
          inLanguage: this.lang,
          url: pageUrl,
          author: { '@id': `${SITE_URL}/#person` },
          publisher: { '@id': `${SITE_URL}/#person` },
          mainEntityOfPage: { '@type': 'WebPage', '@id': pageUrl },
          isPartOf: { '@type': 'Blog', '@id': `${blogUrl}#blog` },
          image: p.cover ? image : `${SITE_URL}/og-image.png`,
          ...(p.tags.length ? { keywords: p.tags.join(', ') } : {}),
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: this.labels.breadcrumbHome, item: this.seo.url(this.lang, '') },
            { '@type': 'ListItem', position: 2, name: this.labels.breadcrumbBlog, item: blogUrl },
            { '@type': 'ListItem', position: 3, name: p.title, item: pageUrl },
          ],
        },
      ],
    });
  }
}
