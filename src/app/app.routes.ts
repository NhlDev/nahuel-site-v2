import { Routes } from '@angular/router';

import { BLOG_LANG, BLOG_SEGMENT, blogPostResolver, blogPosts } from './blog/blog';
import { PROJECT_SLUGS } from './constant/projects';
import { Landing } from './pages/landing/landing';

// Se traduce en el build de cada idioma: /es/proyectos/… y /en/projects/… (ver PROJECTS_SEGMENT)
export const projectsSegment = $localize`:@@routeProjects:proyectos`;

// Rutas estáticas (sin parámetros) para que el prerender las descubra solas.
export const routes: Routes = [
  { path: '', component: Landing },
  {
    path: projectsSegment,
    loadComponent: () => import('./pages/projects/projects').then((m) => m.ProjectsPage),
  },
  ...PROJECT_SLUGS.map((slug) => ({
    path: `${projectsSegment}/${slug}`,
    loadComponent: () => import('./pages/project/project').then((m) => m.ProjectPage),
    data: { slug },
  })),
  // Blog: el índice y una ruta estática por entrada publicada en este idioma (las genera scripts/build-blog.mjs).
  // Un slug que no existe en este idioma cae en el comodín (404).
  {
    path: BLOG_SEGMENT,
    loadComponent: () => import('./pages/blog/blog').then((m) => m.BlogPage),
  },
  ...blogPosts(BLOG_LANG).map((post) => ({
    path: `${BLOG_SEGMENT}/${post.slug}`,
    loadComponent: () => import('./pages/blog-post/blog-post').then((m) => m.BlogPostPage),
    resolve: { post: blogPostResolver },
    data: { slug: post.slug },
  })),
  // Cualquier otra ruta: 404 (el servidor responde con status 404, ver app.routes.server.ts)
  {
    path: '**',
    loadComponent: () => import('./pages/not-found/not-found').then((m) => m.NotFoundPage),
  },
];
