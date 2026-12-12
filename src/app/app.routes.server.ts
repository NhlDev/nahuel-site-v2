import { RenderMode, ServerRoute } from '@angular/ssr';

import { BLOG_LANG, BLOG_SEGMENT, blogPosts } from './blog/blog';
import { PROJECT_SLUGS } from './constant/projects';
import { projectsSegment } from './app.routes';

// Las rutas reales se prerenderizan; el resto cae en el comodín, que se renderiza por pedido con status 404.
// El segmento de proyectos cambia por idioma (proyectos/projects): sale del mismo $localize que app.routes.ts.
export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Prerender },
  { path: projectsSegment, renderMode: RenderMode.Prerender },
  ...PROJECT_SLUGS.map((slug): ServerRoute => ({
    path: `${projectsSegment}/${slug}`,
    renderMode: RenderMode.Prerender,
  })),
  { path: BLOG_SEGMENT, renderMode: RenderMode.Prerender },
  ...blogPosts(BLOG_LANG).map((post): ServerRoute => ({
    path: `${BLOG_SEGMENT}/${post.slug}`,
    renderMode: RenderMode.Prerender,
  })),
  { path: '**', renderMode: RenderMode.Server, status: 404 },
];
