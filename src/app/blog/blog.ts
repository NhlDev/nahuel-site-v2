import { ResolveFn } from '@angular/router';

import { Lang } from '../constant/profile';
import { PROJECT_SLUGS, ProjectSlug } from '../constant/projects';
import { BlogPostMeta } from './blog.types';
import { BLOG_INDEX } from './generated/index';
import { BLOG_LOADERS } from './generated/loaders';

export type { BlogPostMeta } from './blog.types';

/** Segmento de la ruta del blog; es el mismo en los dos idiomas (/es/blog, /en/blog). */
export const BLOG_SEGMENT = 'blog';

/**
 * Idioma del build en curso. Se traduce con `$localize` (el mensaje `blogLocale` vale es-AR en el original y en-US en inglés)
 * porque las rutas se arman al cargar el módulo, antes de que exista el LOCALE_ID inyectable.
 */
export const BLOG_LANG: Lang = $localize`:@@blogLocale:es-AR` === 'en-US' ? 'en-US' : 'es-AR';

/** Entradas publicadas en un idioma, de la más nueva a la más vieja. */
export const blogPosts = (lang: Lang): BlogPostMeta[] => BLOG_INDEX[lang];

export const blogPost = (lang: Lang, slug: string): BlogPostMeta | undefined =>
  BLOG_INDEX[lang].find((p) => p.slug === slug);

/** Idiomas en los que existe una entrada. */
export const blogLangs = (slug: string): Lang[] =>
  (['es-AR', 'en-US'] as Lang[]).filter((l) => blogPost(l, slug));

export interface BlogListItem {
  meta: BlogPostMeta;
  /** Idioma en el que está escrita (distinto del de la página si solo existe en el otro) */
  lang: Lang;
}

/** Lista del idioma actual + las entradas que existen solo en el otro, de la más nueva a la más vieja. */
export function blogList(lang: Lang): BlogListItem[] {
  const other: Lang = lang === 'es-AR' ? 'en-US' : 'es-AR';
  const own = BLOG_INDEX[lang].map((meta): BlogListItem => ({ meta, lang }));
  const onlyOther = BLOG_INDEX[other]
    .filter((p) => !blogPost(lang, p.slug))
    .map((meta): BlogListItem => ({ meta, lang: other }));
  return [...own, ...onlyOther].sort((a, b) => b.meta.date.localeCompare(a.meta.date) || a.meta.slug.localeCompare(b.meta.slug));
}

/** Productos cuyo caso se enlaza desde una entrada: la etiqueta (o el slug) coincide con el slug del producto. */
export function relatedProjects(meta: BlogPostMeta): ProjectSlug[] {
  return PROJECT_SLUGS.filter((s) => meta.tags.includes(s) || meta.slug === s);
}

export interface BlogPostData {
  meta: BlogPostMeta;
  /** HTML generado en el build desde nuestro propio Markdown */
  html: string;
}

/** Carga el HTML de la entrada (chunk aparte, fuera del bundle principal) antes de activar la ruta, así el prerender lo incluye. */
export const blogPostResolver: ResolveFn<BlogPostData> = async (route) => {
  const slug = route.data['slug'] as string;
  const meta = blogPost(BLOG_LANG, slug)!;
  const mod = await BLOG_LOADERS[`${BLOG_LANG}/${slug}`]();
  return { meta, html: mod.default };
};

/** Fecha larga en el idioma de la página (las fechas del frontmatter son UTC, sin hora). */
export const formatBlogDate = (date: string, lang: Lang): string =>
  new Intl.DateTimeFormat(lang, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`));

export const BLOG_LABELS: Record<Lang, {
  breadcrumbHome: string;
  breadcrumbBlog: string;
  eyebrow: string;
  title: string;
  intro: string;
  seoTitle: string;
  seoDescription: string;
  listLabel: string;
  empty: string;
  readMore: string;
  readingTime: (min: number) => string;
  updated: string;
  published: string;
  inOtherLang: Record<Lang, string>;
  back: string;
  tags: string;
  related: string;
  relatedText: (name: string) => string;
  contactTitle: string;
  contactText: string;
  contactCta: string;
  feed: string;
  feedTitle: string;
}> = {
  'es-AR': {
    breadcrumbHome: 'Inicio',
    breadcrumbBlog: 'Blog',
    eyebrow: 'Blog',
    title: 'Blog',
    intro: 'Notas técnicas sobre IA aplicada, MCP, RAG y facturación electrónica, a partir de lo que voy aprendiendo al construir mis productos.',
    seoTitle: 'Blog | Nahuel Alderete',
    seoDescription: 'Notas técnicas de Nahuel Alderete sobre IA aplicada, MCP, RAG, chatbots y facturación electrónica, a partir de los productos que construye.',
    listLabel: 'Entradas del blog',
    empty: 'Todavía no hay entradas publicadas. Pronto escribo la primera.',
    readMore: 'Leer entrada',
    readingTime: (min) => `${min} min de lectura`,
    updated: 'Actualizado el',
    published: 'Publicado el',
    inOtherLang: { 'es-AR': '(en español)', 'en-US': '(in English)' },
    back: 'Volver al blog',
    tags: 'Etiquetas',
    related: 'Casos relacionados',
    relatedText: (name) => `Caso de ${name}`,
    contactTitle: '¿Querés algo así para tu negocio?',
    contactText: 'Armo asistentes con IA, integraciones con LLMs y automatizaciones a medida.',
    contactCta: 'Hablemos',
    feed: 'Suscribirse por RSS',
    feedTitle: 'Blog de Nahuel Alderete (RSS)',
  },
  'en-US': {
    breadcrumbHome: 'Home',
    breadcrumbBlog: 'Blog',
    eyebrow: 'Blog',
    title: 'Blog',
    intro: 'Technical notes on applied AI, MCP, RAG and electronic invoicing, from what I learn building my own products.',
    seoTitle: 'Blog | Nahuel Alderete',
    seoDescription: 'Technical notes by Nahuel Alderete on applied AI, MCP, RAG, chatbots and electronic invoicing, drawn from the products he builds.',
    listLabel: 'Blog posts',
    empty: 'No posts published yet. The first one is coming soon.',
    readMore: 'Read post',
    readingTime: (min) => `${min} min read`,
    updated: 'Updated on',
    published: 'Published on',
    inOtherLang: { 'es-AR': '(en español)', 'en-US': '(in English)' },
    back: 'Back to the blog',
    tags: 'Tags',
    related: 'Related case studies',
    relatedText: (name) => `${name} case study`,
    contactTitle: 'Want something like this for your business?',
    contactText: 'I build AI assistants, LLM integrations and custom automations.',
    contactCta: 'Let’s talk',
    feed: 'Subscribe via RSS',
    feedTitle: 'Nahuel Alderete’s blog (RSS)',
  },
};
