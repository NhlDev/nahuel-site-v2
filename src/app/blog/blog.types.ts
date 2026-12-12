/** Metadata de una entrada del blog en un idioma (la genera scripts/build-blog.mjs desde el frontmatter). */
export interface BlogPostMeta {
  slug: string;
  title: string;
  description: string;
  /** YYYY-MM-DD */
  date: string;
  /** YYYY-MM-DD, si la entrada se actualizó */
  updated?: string;
  tags: string[];
  /** Ruta de la portada sin prefijo de idioma (1200×630), ej. `blog/<slug>/cover.png` */
  cover?: string;
  readingMinutes: number;
}
